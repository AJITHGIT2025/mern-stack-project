const User = require('../models/User');

const ensureDefaultAdmin = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@chatwave.app').toLowerCase();
  const adminUsername = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const adminName = process.env.ADMIN_NAME || 'CHATWAVE Admin';

  const existing = await User.findOne({
    $or: [{ email: adminEmail }, { username: adminUsername }],
  });

  if (!existing) {
    await User.create({
      name: adminName,
      username: adminUsername,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      bio: 'Platform Administrator',
    });
    console.log(`Seeded default admin account (${adminEmail})`);
  }
};

if (require.main === module) {
  require('dotenv').config();
  const connectDB = require('../config/db');
  connectDB()
    .then(ensureDefaultAdmin)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { ensureDefaultAdmin };
