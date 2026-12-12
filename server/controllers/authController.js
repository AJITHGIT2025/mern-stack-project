const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../utils/jwt');

exports.register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });
    if (existing) {
      return res.status(409).json({
        message:
          existing.email === normalizedEmail
            ? 'Email address is already registered'
            : 'Username is already taken',
      });
    }

    const profilePicture = req.file ? `/uploads/${req.file.filename}` : '';

    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      profilePicture,
      isOnline: true,
      lastSeen: new Date(),
    });

    const token = signToken(user._id, user.role);
    res.status(201).json({
      message: 'Registration successful',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, email, username, password, requireAdmin } = req.body;
    const loginId = (identifier || email || username || '').trim().toLowerCase();

    if (!loginId || !password) {
      return res
        .status(400)
        .json({ message: 'Email/username and password are required' });
    }

    const user = await User.findOne({
      $or: [{ email: loginId }, { username: loginId }],
    })
      .select('+password')
      .populate('blockedUsers', 'name username profilePicture');

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.isBlocked) {
      return res
        .status(403)
        .json({ message: 'Account suspended. Contact an administrator.' });
    }

    if (requireAdmin && user.role !== 'admin') {
      return res
        .status(403)
        .json({ message: 'Access denied. Administrator role required.' });
    }

    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user._id, user.role);
    res.json({
      message: 'Login successful',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    if (req.user?._id) {
      await User.findByIdAndUpdate(req.user._id, {
        isOnline: false,
        lastSeen: new Date(),
      });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Email address is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ message: 'No account found with that email address' });
    }

    const code = String(crypto.randomInt(100000, 999999));
    user.resetPasswordCode = code;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const payload = {
      message: 'Verification code generated for email verification',
    };
    if (process.env.NODE_ENV !== 'production') {
      payload.verificationCode = code;
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
};

exports.verifyResetCode = async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const code = (req.body.code || '').trim();

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required' });
    }

    const user = await User.findOne({ email }).select(
      '+resetPasswordCode +resetPasswordExpires'
    );
    if (
      !user ||
      !user.resetPasswordCode ||
      user.resetPasswordCode !== code ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires.getTime() < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    res.json({ message: 'Verification code is valid' });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const code = (req.body.code || '').trim();
    const { newPassword } = req.body;

    if (!email || !code || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        message: 'Email, code, and a password of at least 6 characters are required',
      });
    }

    const user = await User.findOne({ email }).select(
      '+resetPasswordCode +resetPasswordExpires +password'
    );
    if (
      !user ||
      !user.resetPasswordCode ||
      user.resetPasswordCode !== code ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires.getTime() < Date.now()
    ) {
      return res.status(400).json({ message: 'Invalid or expired verification code' });
    }

    user.password = newPassword;
    user.resetPasswordCode = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully' });
  } catch (err) {
    next(err);
  }
};
