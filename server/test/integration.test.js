process.env.USE_IN_MEMORY_DB = 'true';

const request = require('supertest');
const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/server');

jest.setTimeout(90000);

beforeAll(async () => {
  await connectDB();
});

afterAll(async () => {
  await disconnectDB();
});

describe('Integration API', () => {
  it('registers teacher, creates question, registers student, submits answer', async () => {
    const teacher = await request(app).post('/api/auth/register').send({ name: 'Test Teacher', email: 'intteacher@example.com', password: 'Test12345', role: 'teacher' });
    expect(teacher.status).toBe(201);

    const loginTeacher = await request(app).post('/api/auth/login').send({ email: 'intteacher@example.com', password: 'Test12345' });
    expect(loginTeacher.status).toBe(200);
    const token = loginTeacher.body.token;

    const question = await request(app)
      .post('/api/questions')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'What is AI?', description: 'Describe AI.', modelAnswer: 'AI simulates intelligence.', maxScore: 100, rubric: [{ label: 'Concept', weight: 50 }, { label: 'Structure', weight: 50 }] });
    expect(question.status).toBe(201);

    const student = await request(app).post('/api/auth/register').send({ name: 'Test Student', email: 'intstudent@example.com', password: 'Test12345', role: 'student' });
    expect(student.status).toBe(201);

    const loginStudent = await request(app).post('/api/auth/login').send({ email: 'intstudent@example.com', password: 'Test12345' });
    expect(loginStudent.status).toBe(200);
    const stoken = loginStudent.body.token;

    const submission = await request(app)
      .post('/api/submissions')
      .set('Authorization', `Bearer ${stoken}`)
      .send({ questionId: question.body._id, answerText: 'AI is human-like computing.' });
    expect(submission.status).toBe(201);
    expect(submission.body.score).toBeGreaterThanOrEqual(0);
    expect(submission.body.rubricDetails).toBeDefined();
  });
});