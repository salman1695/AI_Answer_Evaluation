const questionService = require('../services/questionService');

exports.createQuestion = async (req, res, next) => {
  try {
    const question = await questionService.createQuestion({ ...req.body, teacherId: req.user.id });
    res.status(201).json(question);
  } catch (err) {
    next(err);
  }
};

exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await questionService.getQuestions();
    res.json(questions);
  } catch (err) {
    next(err);
  }
};

exports.getQuestionById = async (req, res, next) => {
  try {
    const question = await questionService.getQuestionById(req.params.id);
    res.json(question);
  } catch (err) {
    next(err);
  }
};

exports.updateQuestion = async (req, res, next) => {
  try {
    const question = await questionService.updateQuestion(req.params.id, req.body, req.user);
    res.json(question);
  } catch (err) {
    next(err);
  }
};

exports.deleteQuestion = async (req, res, next) => {
  try {
    await questionService.deleteQuestion(req.params.id, req.user);
    res.json({ message: 'Question deleted' });
  } catch (err) {
    next(err);
  }
};
