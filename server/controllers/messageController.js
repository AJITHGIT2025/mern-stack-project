const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

const populateMessage = (query) =>
  query
    .populate('sender', 'name username profilePicture')
    .populate({
      path: 'replyTo',
      select: 'content messageType isDeleted sender attachments',
      populate: { path: 'sender', select: 'name username' },
    });

exports.getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const search = (req.query.search || '').trim();

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const filter = {
      conversationId,
      deletedFor: { $ne: req.user._id },
    };

    if (search) {
      filter.content = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }

    const total = await Message.countDocuments(filter);
    const skip = (page - 1) * limit;

    const docs = await populateMessage(
      Message.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
    );

    const messages = docs.reverse();
    res.json({
      messages,
      page,
      total,
      hasMore: skip + docs.length < total,
    });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { conversationId, content = '', replyTo = null } = req.body;
    const files = req.files || [];

    if (!conversationId) {
      return res.status(400).json({ message: 'conversationId is required' });
    }
    if (!content.trim() && files.length === 0) {
      return res
        .status(400)
        .json({ message: 'Message text or attachment is required' });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    // Check blocking in 1-to-1 conversations
    if (!conversation.isGroupChat) {
      const partnerId = conversation.participants.find(
        (id) => String(id) !== String(req.user._id)
      );
      if (partnerId) {
        const [senderDoc, partnerDoc] = await Promise.all([
          User.findById(req.user._id).select('blockedUsers'),
          User.findById(partnerId).select('blockedUsers isOnline'),
        ]);
        const senderBlockedPartner = senderDoc?.blockedUsers?.some(
          (id) => String(id) === String(partnerId)
        );
        const partnerBlockedSender = partnerDoc?.blockedUsers?.some(
          (id) => String(id) === String(req.user._id)
        );
        if (senderBlockedPartner || partnerBlockedSender) {
          return res.status(403).json({
            message: 'Messaging is unavailable because one user has blocked the other',
          });
        }
      }
    }

    const attachments = files.map((file) => ({
      url: `/uploads/${file.filename}`,
      name: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    }));

    let messageType = 'text';
    if (attachments.length > 0) {
      const hasOnlyImages = attachments.every((a) => a.mimeType.startsWith('image/'));
      messageType = hasOnlyImages ? 'image' : 'file';
    }

    const onlineRecipientIds = await User.find({
      _id: { $in: conversation.participants, $ne: req.user._id },
      isOnline: true,
    }).distinct('_id');

    const created = await Message.create({
      conversationId,
      sender: req.user._id,
      content: content.trim(),
      messageType,
      attachments,
      replyTo: replyTo || null,
      readBy: [req.user._id],
      deliveredTo: [req.user._id, ...onlineRecipientIds],
    });

    conversation.lastMessage = created._id;
    conversation.deletedFor = [];
    await conversation.save();

    const populated = await populateMessage(Message.findById(created._id));

    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${conversationId}`).emit('message:new', { message: populated });
      conversation.participants.forEach((pid) => {
        io.to(`user:${String(pid)}`).emit('message:new', { message: populated });
      });
    }

    res.status(201).json({ message: populated });
  } catch (err) {
    next(err);
  }
};

exports.editMessage = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty' });
    }

    const message = await Message.findById(req.params.id);
    if (!message || message.isDeleted) {
      return res.status(404).json({ message: 'Message not found' });
    }
    if (String(message.sender) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit your own messages' });
    }

    message.content = content.trim();
    message.editedAt = new Date();
    await message.save();

    const populated = await populateMessage(Message.findById(message._id));
    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${message.conversationId}`).emit('message:updated', {
        message: populated,
      });
    }

    res.json({ message: populated });
  } catch (err) {
    next(err);
  }
};

exports.deleteMessage = async (req, res, next) => {
  try {
    const mode = req.query.mode === 'me' ? 'me' : 'everyone';
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (mode === 'me') {
      if (!message.deletedFor.some((id) => String(id) === String(req.user._id))) {
        message.deletedFor.push(req.user._id);
        await message.save();
      }
      return res.json({ message: 'Message deleted for you' });
    }

    if (String(message.sender) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: 'You can only delete your own messages for everyone' });
    }

    message.isDeleted = true;
    message.content = '';
    message.attachments = [];
    await message.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${message.conversationId}`).emit('message:deleted', {
        messageId: String(message._id),
        conversationId: String(message.conversationId),
        mode: 'everyone',
        userId: String(req.user._id),
      });
    }

    res.json({ message: 'Message deleted for everyone' });
  } catch (err) {
    next(err);
  }
};

exports.reactMessage = async (req, res, next) => {
  try {
    const { emoji } = req.body;
    if (!emoji) {
      return res.status(400).json({ message: 'Emoji is required' });
    }

    const message = await Message.findById(req.params.id);
    if (!message || message.isDeleted) {
      return res.status(404).json({ message: 'Message not found' });
    }

    const existingIdx = message.reactions.findIndex(
      (r) => String(r.user) === String(req.user._id) && r.emoji === emoji
    );

    if (existingIdx > -1) {
      message.reactions.splice(existingIdx, 1);
    } else {
      message.reactions = message.reactions.filter(
        (r) => String(r.user) !== String(req.user._id)
      );
      message.reactions.push({ user: req.user._id, emoji });
    }

    await message.save();
    const populated = await populateMessage(Message.findById(message._id));

    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${message.conversationId}`).emit('message:updated', {
        message: populated,
      });
    }

    res.json({ message: populated });
  } catch (err) {
    next(err);
  }
};

exports.markConversationRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    await Message.updateMany(
      {
        conversationId,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      },
      {
        $addToSet: {
          readBy: req.user._id,
          deliveredTo: req.user._id,
        },
      }
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${conversationId}`).emit('messages:read', {
        conversationId,
        userId: String(req.user._id),
      });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
