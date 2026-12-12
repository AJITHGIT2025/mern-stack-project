const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

const PARTICIPANT_FIELDS = 'name username email profilePicture bio isOnline lastSeen';

const populateConversation = (query) =>
  query
    .populate('participants', PARTICIPANT_FIELDS)
    .populate('groupAdmin', 'name username profilePicture')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name username profilePicture' },
    });

const emitToParticipants = (io, conversation, event, payload) => {
  if (!io || !conversation?.participants) return;
  conversation.participants.forEach((p) => {
    const pid = String(p._id || p);
    io.to(`user:${pid}`).emit(event, payload);
  });
};

exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const conversations = await populateConversation(
      Conversation.find({
        participants: userId,
        deletedFor: { $ne: userId },
      }).sort({ updatedAt: -1 })
    );

    const convIds = conversations.map((c) => c._id);
    const unreadAgg = await Message.aggregate([
      {
        $match: {
          conversationId: { $in: convIds },
          sender: { $ne: userId },
          readBy: { $ne: userId },
          deletedFor: { $ne: userId },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: '$conversationId',
          count: { $sum: 1 },
        },
      },
    ]);

    const unreadMap = new Map(unreadAgg.map((row) => [String(row._id), row.count]));

    const enriched = conversations.map((c) => ({
      ...c.toObject(),
      unreadCount: unreadMap.get(String(c._id)) || 0,
    }));

    res.json({ conversations: enriched });
  } catch (err) {
    next(err);
  }
};

exports.createOrGetDirect = async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ message: 'Target userId is required' });
    }
    if (String(userId) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot create a chat with yourself' });
    }

    const target = await User.findById(userId);
    if (!target) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    let conversation = await populateConversation(
      Conversation.findOne({
        isGroupChat: false,
        participants: { $all: [req.user._id, userId], $size: 2 },
      })
    );

    if (conversation) {
      if (conversation.deletedFor.some((id) => String(id) === String(req.user._id))) {
        conversation.deletedFor = conversation.deletedFor.filter(
          (id) => String(id) !== String(req.user._id)
        );
        await conversation.save();
      }
      return res.json({ conversation });
    }

    const created = await Conversation.create({
      isGroupChat: false,
      participants: [req.user._id, userId],
    });

    conversation = await populateConversation(Conversation.findById(created._id));
    emitToParticipants(req.app.get('io'), conversation, 'conversation:updated', {
      conversation,
    });

    res.status(201).json({ conversation });
  } catch (err) {
    next(err);
  }
};

exports.createGroup = async (req, res, next) => {
  try {
    const { groupName } = req.body;
    let participants = req.body.participants;

    if (typeof participants === 'string') {
      try {
        participants = JSON.parse(participants);
      } catch {
        participants = participants.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }

    if (!groupName || !groupName.trim()) {
      return res.status(400).json({ message: 'Group name is required' });
    }
    if (!Array.isArray(participants) || participants.length < 1) {
      return res
        .status(400)
        .json({ message: 'Select at least 1 other participant for the group' });
    }

    const uniqueParticipants = Array.from(
      new Set([String(req.user._id), ...participants.map(String)])
    );

    const groupPicture = req.file ? `/uploads/${req.file.filename}` : '';

    const created = await Conversation.create({
      isGroupChat: true,
      groupName: groupName.trim(),
      groupPicture,
      participants: uniqueParticipants,
      groupAdmin: req.user._id,
    });

    const conversation = await populateConversation(Conversation.findById(created._id));
    emitToParticipants(req.app.get('io'), conversation, 'conversation:updated', {
      conversation,
    });

    res.status(201).json({ conversation });
  } catch (err) {
    next(err);
  }
};

exports.updateConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    if (!conversation.isGroupChat) {
      return res.status(400).json({ message: 'Only group conversations can be edited' });
    }
    if (String(conversation.groupAdmin) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the group admin can update this group' });
    }

    if (req.body.groupName && req.body.groupName.trim()) {
      conversation.groupName = req.body.groupName.trim();
    }
    if (req.file) {
      conversation.groupPicture = `/uploads/${req.file.filename}`;
    }

    await conversation.save();
    const populated = await populateConversation(Conversation.findById(conversation._id));
    emitToParticipants(req.app.get('io'), populated, 'conversation:updated', {
      conversation: populated,
    });

    res.json({ conversation: populated });
  } catch (err) {
    next(err);
  }
};

exports.addMember = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.isGroupChat) {
      return res.status(404).json({ message: 'Group conversation not found' });
    }
    if (String(conversation.groupAdmin) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the group admin can add members' });
    }

    if (!conversation.participants.some((p) => String(p) === String(userId))) {
      conversation.participants.push(userId);
      await conversation.save();
    }

    const populated = await populateConversation(Conversation.findById(conversation._id));
    emitToParticipants(req.app.get('io'), populated, 'conversation:updated', {
      conversation: populated,
    });

    res.json({ conversation: populated });
  } catch (err) {
    next(err);
  }
};

exports.removeMember = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.isGroupChat) {
      return res.status(404).json({ message: 'Group conversation not found' });
    }

    const isSelfLeave = String(userId) === String(req.user._id);
    const isAdmin = String(conversation.groupAdmin) === String(req.user._id);
    if (!isSelfLeave && !isAdmin) {
      return res
        .status(403)
        .json({ message: 'Only the group admin can remove other members' });
    }

    conversation.participants = conversation.participants.filter(
      (p) => String(p) !== String(userId)
    );

    if (conversation.participants.length === 0) {
      await Message.deleteMany({ conversationId: conversation._id });
      await Conversation.findByIdAndDelete(conversation._id);
      return res.json({ deleted: true });
    }

    if (String(conversation.groupAdmin) === String(userId)) {
      conversation.groupAdmin = conversation.participants[0];
    }

    await conversation.save();
    const populated = await populateConversation(Conversation.findById(conversation._id));

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${userId}`).emit('conversation:removed', {
        conversationId: String(conversation._id),
      });
      emitToParticipants(io, populated, 'conversation:updated', {
        conversation: populated,
      });
    }

    res.json({ conversation: populated });
  } catch (err) {
    next(err);
  }
};

exports.togglePin = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const userId = String(req.user._id);
    const already = conversation.pinnedBy.some((id) => String(id) === userId);
    if (already) {
      conversation.pinnedBy = conversation.pinnedBy.filter((id) => String(id) !== userId);
    } else {
      conversation.pinnedBy.push(req.user._id);
    }

    await conversation.save();
    res.json({ pinned: !already, conversation });
  } catch (err) {
    next(err);
  }
};

exports.toggleArchive = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const userId = String(req.user._id);
    const already = conversation.archivedBy.some((id) => String(id) === userId);
    if (already) {
      conversation.archivedBy = conversation.archivedBy.filter((id) => String(id) !== userId);
    } else {
      conversation.archivedBy.push(req.user._id);
    }

    await conversation.save();
    res.json({ archived: !already, conversation });
  } catch (err) {
    next(err);
  }
};

exports.deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (
      conversation.isGroupChat &&
      String(conversation.groupAdmin) === String(req.user._id)
    ) {
      const io = req.app.get('io');
      emitToParticipants(io, conversation, 'conversation:removed', {
        conversationId: String(conversation._id),
      });
      await Message.deleteMany({ conversationId: conversation._id });
      await Conversation.findByIdAndDelete(conversation._id);
      return res.json({ message: 'Group conversation deleted permanently' });
    }

    if (!conversation.deletedFor.some((id) => String(id) === String(req.user._id))) {
      conversation.deletedFor.push(req.user._id);
      await conversation.save();
    }

    res.json({ message: 'Conversation deleted from your list' });
  } catch (err) {
    next(err);
  }
};
