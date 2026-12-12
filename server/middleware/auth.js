const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, token missing' });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).populate(
      'blockedUsers',
      'name username profilePicture'
    );

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    if (user.isBlocked) {
      return res
        .status(403)
        .json({ message: 'Your account has been suspended by an administrator' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator privileges required' });
  }
  next();
};

module.exports = { protect, requireAdmin };
