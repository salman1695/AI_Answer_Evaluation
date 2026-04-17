const express = require('express');
const router = express.Router();
const {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/', protect, getQuestions);
router.post('/', protect, restrictTo('teacher'), createQuestion);
router.get('/:id', protect, getQuestionById);
router.put('/:id', protect, restrictTo('teacher'), updateQuestion);
router.delete('/:id', protect, restrictTo('teacher'), deleteQuestion);

module.exports = router;
