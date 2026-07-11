'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '', 
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

// 🔒 SET YOUR SECURE TEACHER MASTER PASSWORD HERE
const MASTER_TEACHER_PIN = "AdminTeacher2026!"; 

export default function AdminDashboard() {
  // Authentication States
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [id, setId] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');

  // Fetch existing questions ONLY if authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchQuestions();
    }
  }, [isAuthenticated]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (pinInput === MASTER_TEACHER_PIN) {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('❌ Invalid Admin/Teacher Passcode. Access Denied.');
    }
  };

  const fetchQuestions = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('questions').select('*').order('id', { ascending: true });
    if (!error && data) setQuestions(data);
    setLoading(false);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!id || !questionText || !opt1 || !opt2 || !opt3 || !opt4 || !correctAnswer) {
      alert("Please fill in all required fields.");
      return;
    }

    const questionData = {
      id,
      question_text: questionText,
      image_url: imageUrl || null,
      options: [opt1, opt2, opt3, opt4],
      correct_answer: correctAnswer
    };

    const { error } = await supabase.from('questions').upsert([questionData]);

    if (error) {
      alert("Error saving question: " + error.message);
    } else {
      alert("🎉 Question saved successfully!");
      clearForm();
      fetchQuestions();
    }
  };

  const handleEdit = (q) => {
    setId(q.id);
    setQuestionText(q.question_text);
    setImageUrl(q.image_url || '');
    setOpt1(q.options[0] || '');
    setOpt2(q.options[1] || '');
    setOpt3(q.options[2] || '');
    setOpt4(q.options[3] || '');
    setCorrectAnswer(q.correct_answer);
  };

  const handleDelete = async (qId) => {
    if (!confirm(`Are you sure you want to delete ${qId}?`)) return;
    const { error } = await supabase.from('questions').delete().eq('id', qId);
    if (!error) fetchQuestions();
  };

  const clearForm = () => {
    setId('');
    setQuestionText('');
    setImageUrl('');
    setOpt1('');
    setOpt2('');
    setOpt3('');
    setOpt4('');
    setCorrectAnswer('');
  };

  // 🚪 RENDER SECURITY GATE IF NOT LOGGED IN
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl">
          <div className="text-center mb-6">
            <span className="text-4xl">🔐</span>
            <h1 className="text-2xl font-bold text-gray-800 mt-2">Teacher Gatekeeper</h1>
            <p className="text-gray-500 text-sm mt-1">Authorized personnel verification required.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Enter Master Panel PIN</label>
              <input 
                type="password" 
                placeholder="••••••••" 
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full border p-3 rounded-lg text-center font-mono text-lg tracking-widest bg-gray-50 outline-none focus:ring-2 focus:ring-red-500 transition"
                required 
              />
            </div>

            {authError && (
              <p className="text-xs text-red-600 font-semibold bg-red-50 p-2.5 rounded text-center border border-red-200">
                {authError}
              </p>
            )}

            <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition shadow-md">
              Unlock Exam Creator
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 📝 RENDER FORM EDITOR PANEL IF AUTHENTICATED
  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans">
      <div className="max-w-6xl mx-auto flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">🛠️ Visual Exam Creator & Editor</h1>
        <button onClick={() => setIsAuthenticated(false)} className="bg-gray-800 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-gray-700 transition">
          Lock Dashboard 🔒
        </button>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Editor */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border">
          <form onSubmit={handleSaveQuestion} className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Question ID (e.g., q1, q2)</label>
                <input type="text" value={id} onChange={(e) => setId(e.target.value)} placeholder="q1" className="w-full p-2 border rounded" required />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Image URL (Optional)</label>
                <input type="text" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://imgur.com/your-diagram.png" className="w-full p-2 border rounded" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Question Prompt Text</label>
              <textarea value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="Type your exam question here..." rows="2" className="w-full p-2 border rounded" required></textarea>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-gray-500">Multiple Choice Options</label>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-gray-400">A</span>
                <input type="text" value={opt1} onChange={(e) => setOpt1(e.target.value)} placeholder="Option A text" className="w-full p-2 border rounded" required />
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-gray-400">B</span>
                <input type="text" value={opt2} onChange={(e) => setOpt2(e.target.value)} placeholder="Option B text" className="w-full p-2 border rounded" required />
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-gray-400">C</span>
                <input type="text" value={opt3} onChange={(e) => setOpt3(e.target.value)} placeholder="Option C text" className="w-full p-2 border rounded" required />
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-gray-400">D</span>
                <input type="text" value={opt4} onChange={(e) => setOpt4(e.target.value)} placeholder="Option D text" className="w-full p-2 border rounded" required />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Correct Answer Match Choice</label>
              <select value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} className="w-full p-2 border rounded bg-gray-50" required>
                <option value="">-- Choose which option text is correct --</option>
                {opt1 && <option value={opt1}>Option A: {opt1}</option>}
                {opt2 && <option value={opt2}>Option B: {opt2}</option>}
                {opt3 && <option value={opt3}>Option C: {opt3}</option>}
                {opt4 && <option value={opt4}>Option D: {opt4}</option>}
              </select>
            </div>

            <div className="flex space-x-2 pt-2">
              <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700 transition">
                Save / Update Question
              </button>
              <button type="button" onClick={clearForm} className="bg-gray-200 text-gray-700 px-4 py-2 rounded hover:bg-gray-300 transition">
                Clear Form
              </button>
            </div>
          </form>
        </div>

        {/* Question Bank Sidebar */}
        <div className="bg-white p-6 rounded-xl shadow-sm border h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-4">📚 Active Question Bank</h2>
          {loading ? (
            <p className="text-gray-500 text-sm">Loading database bank...</p>
          ) : questions.length === 0 ? (
            <p className="text-gray-400 text-sm italic">No active questions in database yet.</p>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
              {questions.map((q) => (
                <div key={q.id} className="p-3 border rounded bg-gray-50 hover:bg-gray-100 transition flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-extrabold text-blue-600 uppercase">[{q.id}]</span>
                    <p className="text-sm font-medium text-gray-800 line-clamp-2 mt-1">{q.question_text}</p>
                    {q.image_url && <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded mt-1 inline-block">Has Image 🖼️</span>}
                  </div>
                  <div className="flex space-x-3 mt-3 pt-2 border-t text-xs">
                    <button onClick={() => handleEdit(q)} className="text-blue-600 font-bold hover:underline">Edit</button>
                    <button onClick={() => handleDelete(q.id)} className="text-red-600 font-bold hover:underline">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}