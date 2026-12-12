const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/', conversationController.getConversations);
router.post('/', conversationController.createOrGetDirect);
router.post('/group', upload.single('groupPicture'), conversationController.createGroup);

router.put('/:id', upload.single('groupPicture'), conversationController.updateConversation);
router.delete('/:id', conversationController.deleteConversation);

router.put('/:id/pin', conversationController.togglePin);
router.put('/:id/archive', conversationController.toggleArchive);
router.put('/:id/members/add', conversationController.addMember);
router.put('/:id/members/remove', conversationController.removeMember);

module.exports = router;
