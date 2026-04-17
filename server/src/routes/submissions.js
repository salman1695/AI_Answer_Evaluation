const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const { createSubmission, getSubmissions, getSubmissionById } = require('../controllers/submissionController');
const { protect, restrictTo } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', '..', 'uploads')),
  filename: (req, file, cb) => {
    const name = `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG/PNG images are allowed'), false);
  },
});

router.post('/', protect, restrictTo('student'), upload.single('answerImage'), createSubmission);
router.get('/', protect, getSubmissions);
router.get('/:id', protect, getSubmissionById);

module.exports = router;
