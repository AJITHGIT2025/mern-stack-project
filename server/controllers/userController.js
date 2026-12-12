const User = require('../models/User');

exports.searchUsers = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const filter = {
      _id: { $ne: req.user._id },
      isBlocked: false,
    };

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { username: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select('name username email profilePicture bio isOnline lastSeen role')
      .sort({ isOnline: -1, name: 1 })
      .limit(30);

    res.json({ users });
  } catch (err) {
    next(err);
  }
};

exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(
      'name username email profilePicture bio isOnline lastSeen role createdAt'
    );
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, username, bio } = req.body;
    const user = await User.findById(req.user._id).populate(
      'blockedUsers',
      'name username profilePicture'
    );
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name !== undefined) {
      if (!name.trim() || name.trim().length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters' });
      }
      user.name = name.trim();
    }

    if (username !== undefined) {
      const normalized = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,30}$/.test(normalized)) {
        return res.status(400).json({
          message: 'Username must be 3-30 characters (letters, numbers, underscores)',
        });
      }
      const existing = await User.findOne({
        username: normalized,
        _id: { $ne: user._id },
      });
      if (existing) {
        return res.status(409).json({ message: 'Username is already taken' });
      }
      user.username = normalized;
    }

    if (bio !== undefined) {
      user.bio = bio.trim().slice(0, 200);
    }

    if (req.file) {
      user.profilePicture = `/uploads/${req.file.filename}`;
    }

    await user.save();
    res.json({
      message: 'Profile updated',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.toggleBlockUser = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (targetId === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot block yourself' });
    }

    const target = await User.findById(targetId);
    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = await User.findById(req.user._id);
    const exists = user.blockedUsers.some((id) => String(id) === targetId);

    if (exists) {
      user.blockedUsers = user.blockedUsers.filter((id) => String(id) !== targetId);
    } else {
      user.blockedUsers.push(targetId);
    }

    await user.save();
    await user.populate('blockedUsers', 'name username profilePicture');

    res.json({
      blocked: !exists,
      blockedUsers: user.blockedUsers,
    });
  } catch (err) {
    next(err);
  }
};
