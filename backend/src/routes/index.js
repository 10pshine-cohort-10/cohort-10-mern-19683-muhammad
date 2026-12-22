const express = require('express');
const requireAuth = require('../middleware/auth');
const auth = require('../controllers/authController');
const user = require('../controllers/userController');

const router = express.Router();

router.post('/auth/signup', auth.signup);
router.post('/auth/login', auth.login);
router.get('/users/me', requireAuth, user.me);

module.exports = router;
