'use client';
import { useState, useEffect, useRef } from 'react';

export default function ExamPage() {
  const videoRef = useRef(null);
  const [examStarted, setExamStarted] = useState(false);
  const [violations, setViolations] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  // Anti-Cheat: Track Tab Switching & Window Focus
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

  // Anti-Cheat: Activate Webcam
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

  const startExam = () => {
    setExamStarted(true);
    startCamera();
    // Enforce full screen mode for anti-cheat
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen();
    }
  };

  const handleSelect = (qId, option) => {
    setAnswers({ ...answers, [qId]: option });
  };

  // Submit and Auto-Grade API call
  const handleSubmit = async () => {
    // Exit full screen upon completion
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});

    const res = await fetch('/api/grade', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentAnswers: answers, violations }),
    });
    const data = await res.json();
    setResult(data);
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
        {/* Left Side: Exam Sheet */}
        <div className="md:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          {!examStarted ? (
            <div className="text-center py-12">
              <h2 className="text-xl font-semibold mb-4">Ready to start your exam?</h2>
              <p className="text-gray-500 mb-6 text-sm">Your webcam will turn on, full screen will be locked, and tab changes will be tracked.</p>
              <button onClick={startExam} className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition">
                Start Exam Now
              </button>
            </div>
          ) : result ? (
            /* Results & Auto Checking View */
            <div>
              <h2 className="text-2xl font-bold text-green-600 mb-2">Exam Processed Successfully!</h2>
              <div className="bg-gray-100 p-4 rounded-lg mb-6">
                <p className="text-lg">Score: <strong>{result.score} / {result.totalQuestions}</strong> ({result.percentage}%)</p>
                <p className="mt-1">System Status: <span className="font-bold underline">{result.status}</span></p>
                <p className="text-xs text-gray-500 mt-2">Recorded Tab Violations: {violations}</p>
              </div>
              <button onClick={() => window.location.reload()} className="text-blue-600 font-medium hover:underline">
                Retake Exam
              </button>
            </div>
          ) : (
            /* Active Questionnaire Form */
            <div className="space-y-6">
              <div>
                <p className="font-medium text-gray-700 mb-2">1. Where are we deploying this web application system?</p>
                {['GitHub', 'Vercel', 'AWS', 'Heroku'].map((opt) => (
                  <label key={opt} className="block bg-gray-50 p-3 rounded-lg mb-2 cursor-pointer hover:bg-gray-100 transition">
                    <input type="radio" name="q1" checked={answers.q1 === opt} onChange={() => handleSelect('q1', opt)} className="mr-2" />
                    {opt}
                  </label>
                ))}
              </div>

              <div className="border-t pt-4">
                <p className="font-medium text-gray-700 mb-2">2. What React framework handles automated backend APIs and frontend flawlessly together?</p>
                {['Create React App', 'Next.js', 'Gatsby', 'Vite standard'].map((opt) => (
                  <label key={opt} className="block bg-gray-50 p-3 rounded-lg mb-2 cursor-pointer hover:bg-gray-100 transition">
                    <input type="radio" name="q2" checked={answers.q2 === opt} onChange={() => handleSelect('q2', opt)} className="mr-2" />
                    {opt}
                  </label>
                ))}
              </div>

              <button onClick={handleSubmit} className="w-full mt-4 bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition">
                Submit Exam
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Proctoring Feed Monitor */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 h-fit space-y-4">
          <h3 className="font-bold text-gray-700 text-sm tracking-wide uppercase">Live Proctoring Feed</h3>
          <div className="relative aspect-video w-full bg-gray-900 rounded-lg overflow-hidden border border-gray-800 flex items-center justify-center">
            {examStarted && !result ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            ) : (
              <p className="text-gray-500 text-xs text-center px-4">Camera feed turns on automatically when the exam begins.</p>
            )}
          </div>
          <div className="text-xs text-gray-400 leading-relaxed">
            * System is utilizing HTML5 Visibility & Media Capture rules to detect fraudulent test anomalies.
          </div>
        </div>
      </main>
    </div>
  );
}