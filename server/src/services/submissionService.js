const axios = require('axios');
const Submission = require('../models/Submission');
const Question = require('../models/Question');

const evaluateAnswerWithAI = async (studentAnswer, modelAnswer) => {
  const AI_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000/evaluate';
  try {
    const response = await axios.post(AI_URL, { student_answer: studentAnswer, model_answer: modelAnswer }, { timeout: 8000 });
    return { score: response.data.score ?? 0, feedback: response.data.feedback ?? 'Evaluation complete' };
  } catch (err) {
    console.warn('AI evaluation failed:', err.message);
    return { score: 0, feedback: 'AI evaluation unavailable. Pending manual review.' };
  }
};

const evaluateRubric = (answerText, question) => {
  if (!question.rubric || !question.rubric.length) {
    return { rubricScore: 0, rubricDetails: [] };
  }
  const details = question.rubric.map((item) => {
    const present = answerText.toLowerCase().includes(item.label.toLowerCase()) ? 1 : 0;
    return {
      label: item.label,
      weight: item.weight,
      present,
      points: Number(((item.weight / 100) * (present ? 1 : 0)).toFixed(2)),
    };
  });
  const rubricScore = Number(details.reduce((sum, d) => sum + d.points, 0).toFixed(2));
  return { rubricScore, rubricDetails: details };
};

exports.createSubmission = async ({ questionId, answerText, imagePath, userId }) => {
  if (!questionId) throw { status: 400, message: 'questionId is required' };

  const question = await Question.findById(questionId);
  if (!question) throw { status: 404, message: 'Question not found' };

  const studentAnswer = (answerText || '').trim();
  const modelAnswer = question.modelAnswer || '';
  const result = await evaluateAnswerWithAI(studentAnswer, modelAnswer);
  const scaledScore = Number(((result.score / 100) * (question.maxScore || 100)).toFixed(2));
  const { rubricScore, rubricDetails } = evaluateRubric(studentAnswer, question);

  const finalScore = Number(Math.min(Math.max(scaledScore + rubricScore, 0), question.maxScore || 100).toFixed(2));
  const feedback = `${result.feedback} Rubric score: ${rubricScore.toFixed(2)}.`;

  const submission = await Submission.create({
    student: userId,
    question: questionId,
    answerText: studentAnswer,
    imagePath,
    score: finalScore,
    feedback,
    rubricScore,
    rubricDetails,
    evaluatedAt: new Date(),
  });
  return submission;
};

exports.getSubmissions = async (user) => {
  if (user.role === 'teacher') {
    return await Submission.find().populate('student', 'name email').populate('question', 'title');
  }
  return await Submission.find({ student: user.id }).populate('question', 'title description');
};

exports.getSubmissionById = async (id, user) => {
  const submission = await Submission.findById(id).populate('student', 'name email').populate('question', 'title description');
  if (!submission) throw { status: 404, message: 'Submission not found' };
  if (user.role === 'student' && submission.student._id.toString() !== user.id) {
    throw { status: 403, message: 'Unauthorized' };
  }
  return submission;
};
