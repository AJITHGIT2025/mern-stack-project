const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { verifyToken } = require('../utils/jwt');

const onlineUsersMap = new Map(); // userId -> Set<socketId>

function initSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id).select(
        '_id name username profilePicture isBlocked role'
      );
      if (!user || user.isBlocked) {
        return next(new Error('User unauthorized or blocked'));
      }
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.user._id);

    socket.join(`user:${userId}`);

    if (!onlineUsersMap.has(userId)) {
      onlineUsersMap.set(userId, new Set());
    }
    const userSockets = onlineUsersMap.get(userId);
    const wasOffline = userSockets.size === 0;
    userSockets.add(socket.id);

    if (wasOffline) {
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastSeen: new Date(),
      }).catch(() => {});

      io.emit('user:status', { userId, isOnline: true });

      // Mark pending messages in user's conversations as delivered
      const convIds = await Conversation.find({ participants: userId }).distinct('_id');
      if (convIds.length > 0) {
        await Message.updateMany(
          {
            conversationId: { $in: convIds },
            sender: { $ne: userId },
            deliveredTo: { $ne: userId },
          },
          { $addToSet: { deliveredTo: userId } }
        ).catch(() => {});

        convIds.forEach((cid) => {
          io.to(`conv:${String(cid)}`).emit('messages:delivered', {
            conversationId: String(cid),
            userId,
          });
        });
      }
    }

    socket.emit('users:online', Array.from(onlineUsersMap.keys()));

    socket.on('conversation:join', ({ conversationId }) => {
      if (conversationId) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('conversation:leave', ({ conversationId }) => {
      if (conversationId) {
        socket.leave(`conv:${conversationId}`);
      }
    });

    socket.on('typing:start', ({ conversationId }) => {
      if (!conversationId) return;
      socket.to(`conv:${conversationId}`).emit('typing:start', {
        conversationId,
        userId,
        name: socket.user.name,
      });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      if (!conversationId) return;
      socket.to(`conv:${conversationId}`).emit('typing:stop', {
        conversationId,
        userId,
      });
    });

    socket.on('message:read', async ({ conversationId }) => {
      if (!conversationId) return;
      await Message.updateMany(
        {
          conversationId,
          sender: { $ne: userId },
          readBy: { $ne: userId },
        },
        { $addToSet: { readBy: userId, deliveredTo: userId } }
      ).catch(() => {});

      socket.to(`conv:${conversationId}`).emit('messages:read', {
        conversationId,
        userId,
      });
    });

    // Call signaling events
    socket.on('call:initiate', ({ toUserId, conversationId, callType }) => {
      if (!toUserId) return;
      io.to(`user:${toUserId}`).emit('call:incoming', {
        fromUser: {
          _id: userId,
          name: socket.user.name,
          username: socket.user.username,
          profilePicture: socket.user.profilePicture,
        },
        conversationId,
        callType: callType || 'voice',
      });
    });

    socket.on('call:accept', ({ toUserId, conversationId }) => {
      if (!toUserId) return;
      io.to(`user:${toUserId}`).emit('call:accepted', {
        fromUserId: userId,
        conversationId,
      });
    });

    socket.on('call:reject', ({ toUserId, conversationId }) => {
      if (!toUserId) return;
      io.to(`user:${toUserId}`).emit('call:rejected', {
        fromUserId: userId,
        conversationId,
      });
    });

    socket.on('call:end', ({ toUserId, conversationId }) => {
      if (!toUserId) return;
      io.to(`user:${toUserId}`).emit('call:ended', {
        fromUserId: userId,
        conversationId,
      });
    });

    socket.on('disconnect', async () => {
      const sockets = onlineUsersMap.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsersMap.delete(userId);
          await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen: new Date(),
          }).catch(() => {});
          io.emit('user:status', { userId, isOnline: false });
        }
      }
    });
  });
}

module.exports = initSocket;
