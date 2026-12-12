const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/', userController.searchUsers);
router.put('/profile', upload.single('profilePicture'), userController.updateProfile);
router.put('/password', userController.changePassword);
router.put('/block/:id', userController.toggleBlockUser);
router.get('/:id', userController.getUserById);

module.exports = router;
