const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

exports.getDashboard = async (_req, res, next) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      newUsersLast7Days,
      totalConversations,
      groupChats,
      totalMessages,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isOnline: true }),
      User.countDocuments({ isBlocked: true }),
      User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      Conversation.countDocuments(),
      Conversation.countDocuments({ isGroupChat: true }),
      Message.countDocuments(),
    ]);

    res.json({
      stats: {
        totalUsers,
        activeUsers,
        blockedUsers,
        newUsersLast7Days,
        totalConversations,
        groupChats,
        totalMessages,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const filter = {};

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { username: regex }, { email: regex }];
    }

    if (status === 'blocked') filter.isBlocked = true;
    else if (status === 'active') filter.isBlocked = false;
    else if (status === 'online') filter.isOnline = true;

    const users = await User.find(filter)
      .select('-password -resetPasswordCode -resetPasswordExpires')
      .sort({ createdAt: -1 });

    res.json({ users });
  } catch (err) {
    next(err);
  }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const { isBlocked } = req.body;
    const target = await User.findById(req.params.id);

    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (target.role === 'admin') {
      return res.status(400).json({ message: 'Cannot block an administrator account' });
    }

    target.isBlocked = Boolean(isBlocked);
    if (target.isBlocked) {
      target.isOnline = false;
    }
    await target.save({ validateBeforeSave: false });

    const io = req.app.get('io');
    if (io && target.isBlocked) {
      io.to(`user:${target._id}`).emit('account:blocked', {
        message: 'Your account has been suspended by an administrator.',
      });
    }

    res.json({
      message: target.isBlocked ? 'User blocked' : 'User unblocked',
      user: target.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (target.role === 'admin') {
      return res.status(400).json({ message: 'Cannot delete an administrator account' });
    }

    await User.findByIdAndDelete(target._id);
    res.json({ message: 'User account deleted successfully' });
  } catch (err) {
    next(err);
  }
};
