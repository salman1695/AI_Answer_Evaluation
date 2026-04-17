const submissionService = require('../services/submissionService');

exports.createSubmission = async (req, res, next) => {
  try {
    const { questionId, answerText } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : '';
    const submission = await submissionService.createSubmission({ questionId, answerText, imagePath, userId: req.user.id });
    res.status(201).json(submission);
  } catch (err) {
    next(err);
  }
};

exports.getSubmissions = async (req, res, next) => {
  try {
    const subs = await submissionService.getSubmissions(req.user);
    res.json(subs);
  } catch (err) {
    next(err);
  }
};

exports.getSubmissionById = async (req, res, next) => {
  try {
    const submission = await submissionService.getSubmissionById(req.params.id, req.user);
    res.json(submission);
  } catch (err) {
    next(err);
  }
};
