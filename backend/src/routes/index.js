const express = require('express');
const requireAuth = require('../middleware/auth');
const auth = require('../controllers/authController');
const user = require('../controllers/userController');
const note = require('../controllers/noteController');

const router = express.Router();

router.post('/auth/signup', auth.signup);
router.post('/auth/login', auth.login);
router.get('/users/me', requireAuth, user.me);

router.use('/notes', requireAuth);
router.get('/notes/export', note.exportNotes); // must stay above /notes/:id
router.post('/notes/import', note.importNotes);
router.get('/notes', note.list);
router.post('/notes', note.create);
router.get('/notes/:id', note.get);
router.put('/notes/:id', note.update);
router.delete('/notes/:id', note.remove);

module.exports = router;
