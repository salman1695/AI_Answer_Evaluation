import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, CartesianGrid, Tooltip, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import {
  register,
  login,
  getMe,
  getQuestions,
  createQuestion,
  createSubmission,
  getSubmissions,
} from './api';

const initialForm = { name: '', email: '', password: '', role: 'student' };
const initialQuestion = { title: '', description: '', modelAnswer: '', maxScore: 100 };
const initialSubmission = { questionId: '', answerText: '', answerImage: null };

const gradient = 'bg-gradient-to-br from-cyan-500 to-blue-600';

function App() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [user, setUser] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [questionForm, setQuestionForm] = useState(initialQuestion);
  const [rubricRows, setRubricRows] = useState([{ label: 'Concept coverage', weight: 50 }, { label: 'Clarity', weight: 30 }, { label: 'Accuracy', weight: 20 }]);
  const [submissionForm, setSubmissionForm] = useState(initialSubmission);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  const stats = useMemo(() => {
    const total = questions.length;
    const submitted = submissions.length;
    const average = submissions.length ? Math.round(submissions.reduce((a, b) => a + (b.score || 0), 0) / submissions.length) : 0;
    return { total, submitted, average };
  }, [questions, submissions]);

  const bootstrap = async () => {
    const token = localStorage.getItem('ai-auth-token');
    if (!token) return;
    try {
      const res = await getMe();
      setUser(res.data.user);
    } catch {
      localStorage.removeItem('ai-auth-token');
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchQuestions();
    fetchSubmissions();
  }, [user]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const res = await getQuestions();
      setQuestions(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load questions');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const res = await getSubmissions();
      setSubmissions(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load submissions');
    }
  };

  const analyticsData = useMemo(() => {
    const top = submissions.slice(-6);
    return top.map((s, i) => ({
      name: `S${i + 1}`,
      score: s.score || 0,
    }));
  }, [submissions]);

  const groupedByQuestion = useMemo(() => {
    const map = {};
    questions.forEach((q) => { map[q._id] = { question: q, submissions: [] }; });
    submissions.forEach((s) => {
      const qid = s.question?._id || s.question;
      if (qid && map[qid]) map[qid].submissions.push(s);
    });
    Object.values(map).forEach((item) => {
      item.submissions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    });
    return map;
  }, [questions, submissions]);

  const exportCsv = () => {
    const rows = submissions.map((s) => ({
      question: s.question?.title || '',
      student: s.student?.name || '',
      score: s.score || 0,
      feedback: s.feedback || '',
      date: new Date(s.createdAt).toISOString(),
    }));
    const csv = [Object.keys(rows[0] || {}).join(','), ...rows.map((r) => Object.values(r).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'submissions.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = isRegister ? await register(form) : await login(form);
      localStorage.setItem('ai-auth-token', res.data.token);
      setUser(res.data.user);
      setForm(initialForm);
      setMessage(isRegister ? 'Welcome! Your account is setup.' : 'Welcome back!');
    } catch (err) {
      setError(err.response?.data?.message || 'Auth failed');
    }
  };

  const handleCreateQuestion = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await createQuestion({ ...questionForm, rubric: rubricRows });
      setQuestionForm(initialQuestion);
      setRubricRows([{ label: 'Concept coverage', weight: 50 }, { label: 'Clarity', weight: 30 }, { label: 'Accuracy', weight: 20 }]);
      fetchQuestions();
      setMessage('Question created successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Question creation failed');
    }
  };

  const handleSendSubmission = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const formData = new FormData();
      formData.append('questionId', submissionForm.questionId);
      formData.append('answerText', submissionForm.answerText);
      if (submissionForm.answerImage) formData.append('answerImage', submissionForm.answerImage);
      await createSubmission(formData);
      setSubmissionForm(initialSubmission);
      fetchSubmissions();
      setMessage('Answer submitted and evaluated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('ai-auth-token');
    setUser(null);
    setQuestions([]);
    setSubmissions([]);
    setMessage('Logged out.');
  };

  const renderAuth = () => (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900/90 shadow-2xl backdrop-blur p-6 md:p-10">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-400 font-semibold">AI Answer SaaS</p>
            <h1 className="mt-2 text-3xl md:text-4xl font-bold text-slate-100">Smart answer evaluation platform</h1>
            <p className="mt-2 text-slate-300 text-sm md:text-base max-w-xl">Sign in to manage questions, analyze student answers, and get AI feedback with transformer-level semantics.</p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 p-3 text-xs text-white">Premium SaaS</div>
        </div>

        <div className="rounded-2xl border border-slate-700 bg-slate-800 p-4 md:p-6">
          <div className="mb-4 flex gap-2 rounded-xl bg-slate-900 p-1">
            <button onClick={() => setIsRegister(false)} className={`flex-1 rounded-xl py-2 font-semibold ${!isRegister ? 'bg-slate-700 text-cyan-300' : 'text-slate-300 hover:bg-slate-700'}`}>Login</button>
            <button onClick={() => setIsRegister(true)} className={`flex-1 rounded-xl py-2 font-semibold ${isRegister ? 'bg-slate-700 text-cyan-300' : 'text-slate-300 hover:bg-slate-700'}`}>Sign up</button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {isRegister && (
              <label className="block text-slate-200 text-sm">
                <span className="text-slate-300 text-xs uppercase tracking-[0.2em]">Full name</span>
                <input className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-100 focus:border-cyan-400 outline-none" value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} required />
              </label>
            )}
            <label className="block text-slate-200 text-sm">
              <span className="text-slate-300 text-xs uppercase tracking-[0.2em]">Email</span>
              <input type="email" className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-100 focus:border-cyan-400 outline-none" value={form.email} onChange={(e) => setForm((v) => ({ ...v, email: e.target.value }))} required />
            </label>
            <label className="block text-slate-200 text-sm">
              <span className="text-slate-300 text-xs uppercase tracking-[0.2em]">Password</span>
              <input type="password" className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-100 focus:border-cyan-400 outline-none" value={form.password} onChange={(e) => setForm((v) => ({ ...v, password: e.target.value }))} required />
            </label>
            {isRegister && (
              <label className="block text-slate-200 text-sm">
                <span className="text-slate-300 text-xs uppercase tracking-[0.2em]">Role</span>
                <select className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-100" value={form.role} onChange={(e) => setForm((v) => ({ ...v, role: e.target.value }))}>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </label>
            )}

            <button type="submit" className="w-full rounded-xl py-2 font-semibold text-slate-900 bg-cyan-400 hover:bg-cyan-300 transition">{isRegister ? 'Create account' : 'Continue'}</button>
          </form>
          {error && <p className="mt-3 text-rose-300 text-xs">{error}</p>}
          {message && <p className="mt-3 text-emerald-300 text-xs">{message}</p>}
        </div>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex">
        <aside className="w-72 border-r border-slate-800 bg-slate-900/95 p-4 md:p-5">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-300 font-semibold">AI Score</p>
              <h2 className="font-bold text-xl md:text-2xl">AnswerFlow</h2>
            </div>
            <span className="rounded-full bg-cyan-500/20 px-2 py-1 text-xs text-cyan-300">Pro</span>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-800 p-3 space-y-2">
            {['dashboard','questions','submissions','analytics'].map((tab) => {
              const labels = {dashboard: 'Dashboard', questions: 'Questions', submissions: 'Submissions', analytics: 'Analytics'};
              return (
                <button key={tab} onClick={() => setActiveTab(tab)} className={`w-full text-left p-2 rounded-xl text-sm font-medium transition ${activeTab === tab ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400' : 'text-slate-300 hover:bg-slate-700'}`}>
                  {labels[tab]}
                </button>
              );
            })}
          </div>
          <div className="mt-6 text-xs text-slate-400">Role: <span className="font-semibold text-slate-200">{user.role}</span></div>
        </aside>

        <main className="flex-1 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Welcome back</p>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-100">{user.name}</h1>
              <p className="text-slate-400 text-sm">AI-powered evaluation insights for your classroom.</p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-900 p-2 flex items-center gap-2">
              <span className="text-xs text-slate-400">Logged as</span>
              <span className="rounded-full bg-cyan-500/20 px-2 py-1 text-xs text-cyan-300">{user.role}</span>
              <button onClick={logout} className="text-xs text-slate-200 hover:text-cyan-300">Sign out</button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3 mb-4">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-slate-700 bg-slate-800 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Questions</p>
              <p className="mt-2 text-2xl font-bold text-cyan-300">{stats.total}</p>
              <p className="text-xs text-slate-400">Active model items</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-2xl border border-slate-700 bg-slate-800 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Submissions</p>
              <p className="mt-2 text-2xl font-bold text-emerald-300">{stats.submitted}</p>
              <p className="text-xs text-slate-400">Recent submissions</p>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-2xl border border-slate-700 bg-slate-800 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Average Score</p>
              <p className="mt-2 text-2xl font-bold text-amber-300">{stats.average}</p>
              <p className="text-xs text-slate-400">AI evaluation mean</p>
            </motion.div>
          </div>

          {activeTab === 'dashboard' && (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-100">Question Management</h3>
                      <p className="text-xs text-slate-400">Teacher-only question creation</p>
                    </div>
                    <span className="text-xs text-cyan-300">{loading ? 'Loading...' : 'Live'}</span>
                  </div>
                  {user.role === 'teacher' ? (
                    <form onSubmit={handleCreateQuestion} className="space-y-2">
                      <input placeholder="Question title" className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-100" value={questionForm.title} onChange={(e) => setQuestionForm((v) => ({ ...v, title: e.target.value }))} required />
                      <textarea placeholder="Description" className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-100" rows={2} value={questionForm.description} onChange={(e) => setQuestionForm((v) => ({ ...v, description: e.target.value }))} required />
                      <textarea placeholder="Model answer" className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-100" rows={2} value={questionForm.modelAnswer} onChange={(e) => setQuestionForm((v) => ({ ...v, modelAnswer: e.target.value }))} required />
                      <div className="flex gap-2">
                        <input type="number" min={1} className="flex-1 rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-100" value={questionForm.maxScore} onChange={(e) => setQuestionForm((v) => ({ ...v, maxScore: Number(e.target.value) }))} required />
                        <button className="rounded-xl bg-cyan-500 px-3 py-2 text-slate-950">Create</button>
                      </div>
                      <div className="rounded-xl border border-slate-700 bg-slate-800 p-2">
                        <div className="flex items-center justify-between text-slate-200 text-xs uppercase tracking-[0.2em] mb-2">Rubric weights <span className="text-cyan-300">AI + rubric mix</span></div>
                        {rubricRows.map((row, i) => (
                          <div key={`${row.label}-${i}`} className="flex gap-2 mb-2">
                            <input className="flex-1 rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-100" placeholder="Criterion" value={row.label} onChange={(e) => setRubricRows((cur) => cur.map((r, idx) => idx === i ? { ...r, label: e.target.value } : r))} required />
                            <input type="number" min={0} max={100} className="w-24 rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-100" value={row.weight} onChange={(e) => setRubricRows((cur) => cur.map((r, idx) => idx === i ? { ...r, weight: Number(e.target.value) } : r))} required />
                          </div>
                        ))}
                        <button type="button" onClick={() => setRubricRows((cur) => [...cur, { label: '', weight: 10 }])} className="rounded-md border border-cyan-500 text-cyan-300 px-2 py-1 text-xs">Add rubric line</button>
                      </div>
                    </form>
                  ) : (
                    <div className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-300">Only teacher accounts can create questions.</div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-100">Answer Submission</h3>
                      <p className="text-xs text-slate-400">Student flow for evaluation</p>
                    </div>
                  </div>
                  {user.role === 'student' ? (
                    <form onSubmit={handleSendSubmission} className="space-y-2">
                      <select className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-100" value={submissionForm.questionId} onChange={(e) => setSubmissionForm((v) => ({ ...v, questionId: e.target.value }))} required>
                        <option value="">Select question</option>
                        {questions.map((q) => <option key={q._id} value={q._id}>{q.title}</option>)}
                      </select>
                      <textarea placeholder="Your answer" className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-100" rows={3} value={submissionForm.answerText} onChange={(e) => setSubmissionForm((v) => ({ ...v, answerText: e.target.value }))} required />
                      <input type="file" accept="image/*" onChange={(e) => setSubmissionForm((v) => ({ ...v, answerImage: e.target.files?.[0] || null }))} className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-200" />
                      <button className="rounded-xl bg-emerald-500 px-3 py-2 text-slate-900">Submit</button>
                    </form>
                  ) : (
                    <div className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-300">Only student accounts can submit answers.</div>
                  )}
                </section>
              </div>

              <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4 mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-200">Submission analytics</h3>
                    <p className="text-xs text-slate-400">Score trend by latest submissions</p>
                  </div>
                  <button onClick={exportCsv} className="rounded-xl border border-cyan-500 px-2 py-1 text-xs text-cyan-300 hover:bg-cyan-500/10">Export CSV</button>
                </div>
                <div className="h-48 w-full bg-slate-800 rounded-xl p-2">
                  {submissions.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-400">No data yet</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analyticsData}>
                        <defs>
                          <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                        <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                        <Area type="monotone" dataKey="score" stroke="#22d3ee" fill="url(#scoreGradient)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4 mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-200">Recent submissions</h3>
                    <p className="text-xs text-slate-400">Automatic semantic scoring</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {submissions.length === 0 ? (
                    <div className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-400">No submissions yet.</div>
                  ) : (
                    submissions.slice().reverse().map((s) => (
                      <div key={s._id} className="rounded-xl border border-slate-700 bg-slate-800 p-3 flex justify-between gap-3 items-start">
                        <div>
                          <p className="font-medium text-slate-100">{s.question?.title || 'Question'}</p>
                          <p className="text-xs text-slate-300">{new Date(s.createdAt).toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-emerald-300">Score: {s.score}</p>
                          <p className="text-xs text-slate-300">{s.feedback || 'No feedback'}</p>
                          {s.rubricDetails?.length > 0 && <p className="text-xs text-slate-400">Rubric: {s.rubricScore}</p>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}

          {activeTab === 'questions' && (
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-100">Question details</h3>
                  <p className="text-xs text-slate-400">Show student answers per question with names and latest first.</p>
                </div>
              </div>
              {questions.length === 0 ? (
                <div className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-400">No questions yet. Create one in dashboard.</div>
              ) : (
                <div className="space-y-3">
                  {questions.map((q) => (
                    <div key={q._id} className="rounded-xl border border-slate-700 bg-slate-800 p-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-semibold text-cyan-200">{q.title}</p>
                          <p className="text-xs text-slate-400">{q.description}</p>
                          <p className="text-xs text-slate-300 mt-1">Model answer: {q.modelAnswer}</p>
                        </div>
                        <span className="text-xs bg-cyan-500/20 text-cyan-300 rounded-full px-2 py-1">Max {q.maxScore}</span>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Submissions ({(groupedByQuestion[q._id]?.submissions.length)||0})</div>
                        {groupedByQuestion[q._id]?.submissions.length === 0 ? (
                          <div className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-400">No student answers yet.</div>
                        ) : (
                          groupedByQuestion[q._id].submissions.map((s) => (
                            <div key={s._id} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs text-slate-200">
                              <div className="flex justify-between items-start gap-2">
                                <div>
                                  <p className="font-medium text-slate-100">{s.student?.name || s.student?.email || 'Student'}</p>
                                  <p className="text-slate-400">{new Date(s.createdAt).toLocaleString()}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-emerald-300 font-semibold">Score: {s.score}</p>
                                  <p className="text-slate-400">AI: {s.aiScore || 0}, Rubric: {s.rubricScore || 0}</p>
                                </div>
                              </div>
                              <p className="mt-1 text-slate-300">{s.answerText?.slice(0, 180) || ''}{s.answerText?.length > 180 ? '...' : ''}</p>
                              <p className="mt-1 text-slate-400">Feedback: {s.feedback || 'No feedback'}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'submissions' && (
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4 mb-4">
              <div className="mb-3">
                <h3 className="text-lg font-semibold text-slate-100">All submissions</h3>
                <p className="text-xs text-slate-400">Student answers with scores and feedback.</p>
              </div>
              {submissions.length === 0 ? (
                <div className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-400">No submissions yet.</div>
              ) : (
                submissions.slice().reverse().map((s) => (
                  <div key={s._id} className="rounded-xl border border-slate-700 bg-slate-800 p-3 mb-2">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-semibold text-slate-100">{s.question?.title || 'Question'}</p>
                        <p className="text-xs text-slate-400">{s.student?.name || 'Student'} • {new Date(s.createdAt).toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-emerald-300">{s.score}</p>
                        <p className="text-xs text-slate-400">AI {s.aiScore || 0}, Rubric {s.rubricScore || 0}</p>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{s.answerText?.slice(0, 200) || ''}{s.answerText?.length > 200 ? '...' : ''}</p>
                    <p className="mt-1 text-xs text-cyan-300">Feedback: {s.feedback || 'No feedback'}</p>
                  </div>
                ))
              )}
            </section>
          )}

          {activeTab === 'analytics' && (
            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4 mt-2">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-200">Submission analytics</h3>
                  <p className="text-xs text-slate-400">Score trend by latest submissions</p>
                </div>
                <button onClick={exportCsv} className="rounded-xl border border-cyan-500 px-2 py-1 text-xs text-cyan-300 hover:bg-cyan-500/10">Export CSV</button>
              </div>
              <div className="h-48 w-full bg-slate-800 rounded-xl p-2">
                {submissions.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400">No data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analyticsData}>
                      <defs>
                        <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                      <Area type="monotone" dataKey="score" stroke="#22d3ee" fill="url(#scoreGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>
          )}

          {(error || message) && (
            <div className={`mt-4 rounded-xl border p-3 ${error ? 'bg-rose-900/30 border-rose-700 text-rose-200' : 'bg-emerald-900/30 border-emerald-600 text-emerald-100'}`}>
              {error || message}
            </div>
          )}
        </main>
      </div>
    </div>
  );

  return user ? renderDashboard() : renderAuth();
}

export default App;
