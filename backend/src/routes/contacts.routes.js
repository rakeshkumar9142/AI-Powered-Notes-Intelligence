const express = require('express');
const { authRequired } = require('../middleware/auth');
const contactsController = require('../controllers/contacts.controller');
const { asyncHandler } = require('../utils/asyncHandler');
const { defaultRateLimit } = require('../middleware/rateLimit');

const router = express.Router();

router.use(authRequired);
router.use(defaultRateLimit);

router.get('/', asyncHandler(contactsController.list));
router.get('/shared', asyncHandler(contactsController.listShared));
router.get('/:id', asyncHandler(contactsController.getById));
router.post('/', asyncHandler(contactsController.create));
router.patch('/:id', asyncHandler(contactsController.update));
router.delete('/:id', asyncHandler(contactsController.remove));

router.post('/:id/share', asyncHandler(contactsController.share));
router.post('/:id/reminder', asyncHandler(contactsController.setReminder));

module.exports = router;

