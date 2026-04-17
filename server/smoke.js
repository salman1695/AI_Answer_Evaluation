const fetch = globalThis.fetch || require('node-fetch');
(async () => {
  try {
    const base = 'http://localhost:5000';
    const register = async (user) => {
      const r = await fetch(`${base}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(user) });
      return r.json();
    };
    const postJson = async (url, body, token) => {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
      return r.json();
    };
    const teacher = await register({ name: 'Teacher', email: 'teach3@example.com', password: 'Password123!', role: 'teacher' });
    console.log('teacher token exists:', !!teacher.token);
    const q = await postJson(`${base}/api/questions`, { title: 'Polymorphism', description: 'Describe polymorphism', modelAnswer: 'Polymorphism allows objects to be treated as instances of a parent type and behave differently by subtype.', maxScore: 100, rubric: [{ label: 'Clarity', weight: 0.4 }, { label: 'Correctness', weight: 0.4 }, { label: 'Examples', weight: 0.2 }] }, teacher.token);
    console.log('question id:', q._id, 'error?', q.message || '');
    const student = await register({ name: 'Student', email: 'stud3@example.com', password: 'Password123!', role: 'student' });
    console.log('student token exists:', !!student.token);
    const sub = await postJson(`${base}/api/submissions`, { questionId: q._id, answerText: 'Methods behave differently based on object type.' }, student.token);
    console.log('score:', sub.score, 'feedback:', sub.feedback);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();