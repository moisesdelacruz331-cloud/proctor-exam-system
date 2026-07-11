'use client';
import { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

// Connect using the public client keys we added to Vercel
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '', 
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

export default function ExamPage() {
  const videoRef = useRef(null);
  const [examStarted, setExamStarted] = useState(false);
  const [violations, setViolations] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  
  // State variables for dynamic questions from database
  const [questions, setQuestions] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [studentName, setStudentName] = useState('');
  const [section, setSection] = useState('');

  // Fetch dynamic questions from Supabase bank on load
  useEffect(() => {
    const loadExamQuestions = async () => {
      try {
        const { data, error } = await supabase
          .from('questions')
          .select('*')
          .order('id', { ascending: true });
          
        if (!error && data) {
          setQuestions(data);
        }
      } catch (err) {
        console.error("Failed to load questions:", err);
      } finally {
        setLoadingQuestions(false);
      }
    };
    loadExamQuestions();
  }, []);

  // Anti-Cheat: Track Tab Switching
  useEffect(() => {
    if (!examStarted || result) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setViolations((prev) => prev + 1);
        alert("⚠️ WARNING: Do not leave the exam tab! This event has been logged.");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [examStarted, result]);

  // Anti-Cheat: Webcam Launcher
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("Camera permission is required to take this exam.");
    }
  };

  const startExam = (e) => {
    e.preventDefault();
    if (!studentName.trim() || !section.trim()) {
      alert("Please fill out your Name and Section before starting.");
      return;
    }
    if (questions.length === 0) {
      alert("The exam bank is currently empty! Please create questions via the /admin panel first.");
      return;
    }
    setExamStarted(true);
    startCamera();
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  };

  const handleSelect = (qId, optionText) => {
    setAnswers({ ...answers, [qId]: optionText });
  };

  // Submit to grading engine
  const handleSubmit = async () => {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    setLoadingSubmit(true);

    try {
      const res = await fetch('/api/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          studentAnswers: answers, 
          violations,
          studentId: `${studentName} (${section})`
        }),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      alert("Submission error. Check your server.");
    } finally {
      setLoadingSubmit(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans">
      <header className="max-w-4xl mx-auto flex justify-between items-center border-b pb-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">🔒 Secure Smart Exam Board</h1>
        {examStarted && !result && (
          <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-semibold animate-pulse">
            🚨 Anti-Cheat Violations: {violations}
          </div>
        )}
      </header>

      <main className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: Dynamic Exam Core Sheet */}
        <div className="md:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          {loadingQuestions ? (
            <div className="text-center py-12 text-gray-500">Synchronizing secure database exam parameters...</div>
          ) : !examStarted ? (
            /* Student Sign-in Verification */
            <div className="max-w-md mx-auto py-6">
              <h2 className="text-xl font-bold text-gray-800 text-center mb-2">Student Verification</h2>
              <p className="text-gray-500 text-sm text-center mb-6">Enter details to unlock your customized exam room.</p>
              
              <form onSubmit={startExam} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">Full Name</label>
                  <input type="text" placeholder="John Doe" required value={studentName} onChange={(e) => setStudentName(e.target.value)} className="w-full border p-3 rounded-lg bg-gray-50 outline-none focus:bg-white transition" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">Section / Class</label>
                  <input type="text" placeholder="BSIT-3A" required value={section} onChange={(e) => setSection(e.target.value)} className="w-full border p-3 rounded-lg bg-gray-50 outline-none focus:bg-white transition" />
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                  ⚠️ Available Questions in Database Bank: <strong>{questions.length}</strong>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition">
                  Authorize & Start Exam
                </button>
              </form>
            </div>
          ) : result ? (
            /* Score Results Window */
            <div>
              <h2 className="text-2xl font-bold text-green-600 mb-2">Exam Processed Successfully!</h2>
              <div className="bg-gray-100 p-4 rounded-lg mb-6">
                <p className="text-lg">Student: <strong>{studentName}</strong> ({section})</p>
                <p className="text-lg mt-2">Score: <strong>{result.score} / {result.totalQuestions}</strong> ({result.percentage}%)</p>
                <p className="mt-1">System Status: <span className="font-bold underline text-blue-600">{result.status}</span></p>
                <p className="text-xs text-gray-500 mt-2">Recorded Tab Violations: {violations}</p>
              </div>
              <button onClick={() => window.location.reload()} className="text-blue-600 font-medium hover:underline">Retake Exam</button>
            </div>
          ) : (
            /* Live Questionnaire loops directly through database arrays */
            <div className="space-y-6">
              <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm mb-4">
                Examiner: <strong>{studentName}</strong> | Class Section: <strong>{section}</strong>
              </div>

              {questions.map((q, idx) => (
                <div key={q.id} className={idx > 0 ? "border-t pt-6" : ""}>
                  <p className="font-medium text-gray-800 mb-2">
                    <span className="font-bold">{idx + 1}.</span> {q.question_text}
                  </p>
                  
                  {/* Google Forms Style Image Handler */}
                  {q.image_url && (
                    <div className="my-3 max-w-md border rounded-lg overflow-hidden bg-gray-50">
                      <img src={q.image_url} alt="Exam attachment graphic" className="w-full h-auto object-contain max-h-64 mx-auto" />
                    </div>
                  )}

                  <div className="space-y-2 mt-3">
                    {q.options?.map((opt) => (
                      <label key={opt} className="flex items-center bg-gray-50 p-3 rounded-lg cursor-pointer hover:bg-gray-100 transition border">
                        <input 
                          type="radio" 
                          name={q.id} 
                          checked={answers[q.id] === opt} 
                          onChange={() => handleSelect(q.id, opt)} 
                          className="mr-3 h-4 w-4 text-blue-600" 
                        />
                        <span className="text-sm text-gray-700">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <button 
                onClick={handleSubmit} 
                disabled={loadingSubmit}
                className="w-full mt-6 bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition disabled:bg-gray-400"
              >
                {loadingSubmit ? "Locking & Grading Responses..." : "Submit Exam"}
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Camera Proctoring Window Feed */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 h-fit space-y-4">
          <h3 className="font-bold text-gray-700 text-sm tracking-wide uppercase">Live Proctoring Feed</h3>
          <div className="relative aspect-video w-full bg-gray-900 rounded-lg overflow-hidden border border-gray-800 flex items-center justify-center">
            {examStarted && !result ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            ) : (
              <p className="text-gray-500 text-xs text-center px-4">Camera feed turns on automatically when the exam begins.</p>
            )}
          </div>
          <div className="text-xs text-gray-400 leading-relaxed">* System tracking standard fraud detection models.</div>
        </div>
      </main>
    </div>
  );
}