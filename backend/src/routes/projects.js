const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { auth, optionalAuth } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', '..', 'uploads')),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowed.test(file.mimetype);
    if (extOk && mimeOk) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, png, gif, webp) are allowed'), false);
    }
  },
});

router.post('/', auth, upload.single('photo'), projectController.createProject);
router.get('/', optionalAuth, projectController.getProjects);
router.get('/my', auth, projectController.getMyProjects);
router.get('/:id', optionalAuth, projectController.getProject);
router.put('/:id', auth, upload.single('photo'), projectController.updateProject);
router.delete('/:id', auth, projectController.deleteProject);

router.post('/:id/like', auth, projectController.likeProject);
router.delete('/:id/like', auth, projectController.unlikeProject);

router.get('/:id/comments', projectController.getComments);
router.post('/:id/comments', auth, projectController.addComment);

module.exports = router;
