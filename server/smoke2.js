const axios = require('axios');
(async () => {
  try {
    const base = 'http://localhost:5000';
    const teacher = await axios.post(`${base}/api/auth/register`, { name: 'T9', email: 't9@example.com', password: 'pass1234', role: 'teacher' });
    console.log('teacher', teacher.data.user.role);
    const question = await axios.post(`${base}/api/questions`, { title: 'What is AI?', description: 'Explain AI', modelAnswer: 'AI is ...', maxScore: 100 }, { headers: { Authorization: `Bearer ${teacher.data.token}` } });
    console.log('question created', question.data._id);
    const student = await axios.post(`${base}/api/auth/register`, { name: 'S9', email: 's9@example.com', password: 'pass1234', role: 'student' });
    const submission = await axios.post(`${base}/api/submissions`, { questionId: question.data._id, answerText: 'AI is machine intelligence.' }, { headers: { Authorization: `Bearer ${student.data.token}` } });
    console.log('score', submission.data.score, 'feedback', submission.data.feedback);
  } catch (e) {
    console.error(e.response?.data || e.message);
    process.exit(1);
  }
})();
