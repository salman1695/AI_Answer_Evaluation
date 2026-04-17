const Question = require('../models/Question');

exports.createQuestion = async ({ title, description, modelAnswer, maxScore, teacherId, rubric }) => {
  if (!title || !description || !modelAnswer) {
    throw { status: 400, message: 'title, description, modelAnswer are required' };
  }
  const normalizedRubric = Array.isArray(rubric)
    ? rubric.filter((item) => item.label && Number(item.weight) >= 0).map((item) => ({ label: item.label, weight: Number(item.weight) }))
    : [];
  const question = await Question.create({
    title,
    description,
    modelAnswer,
    maxScore: maxScore || 100,
    teacher: teacherId,
    rubric: normalizedRubric,
  });
  return question;
};

exports.getQuestions = async () => {
  return await Question.find().populate('teacher', 'name email');
};

exports.getQuestionById = async (id) => {
  const question = await Question.findById(id).populate('teacher', 'name email');
  if (!question) throw { status: 404, message: 'Question not found' };
  return question;
};

exports.updateQuestion = async (id, body, user) => {
  const question = await Question.findById(id);
  if (!question) throw { status: 404, message: 'Question not found' };
  if (question.teacher.toString() !== user.id && user.role !== 'teacher') {
    throw { status: 403, message: 'Unauthorized' };
  }
  question.title = body.title || question.title;
  question.description = body.description || question.description;
  question.modelAnswer = body.modelAnswer || question.modelAnswer;
  question.maxScore = body.maxScore || question.maxScore;
  if (Array.isArray(body.rubric)) {
    question.rubric = body.rubric
      .filter((item) => item.label && Number(item.weight) >= 0)
      .map((item) => ({ label: item.label, weight: Number(item.weight) }));
  }
  await question.save();
  return question;
};

exports.deleteQuestion = async (id, user) => {
  const question = await Question.findById(id);
  if (!question) throw { status: 404, message: 'Question not found' };
  if (question.teacher.toString() !== user.id && user.role !== 'teacher') {
    throw { status: 403, message: 'Unauthorized' };
  }
  await question.remove();
  return;
};
