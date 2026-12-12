const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/:conversationId', messageController.getMessages);
router.post('/', upload.array('attachments', 5), messageController.sendMessage);
router.put('/:id', messageController.editMessage);
router.delete('/:id', messageController.deleteMessage);
router.put('/:id/react', messageController.reactMessage);
router.put('/:conversationId/read', messageController.markConversationRead);

module.exports = router;
