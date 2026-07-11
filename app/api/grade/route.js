import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Connect to your Supabase database using your Vercel settings
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// 🔒 Answer key explicitly matching your frontend layout text values
const CORRECT_ANSWERS = {
  q1: 'Vercel',
  q2: 'Next.js',
};

export async function POST(request) {
  try {
    const body = await request.json();
    const { studentAnswers, violations } = body;

    // Optional default fallback if studentId isn't on the form yet
    const studentId = body.studentId || "ANONYMOUS_CANDIDATE"; 

    if (!studentAnswers) {
      return NextResponse.json(
        { error: 'Missing answers array.' },
        { status: 400 }
      );
    }

    let correctCount = 0;
    const totalQuestions = Object.keys(CORRECT_ANSWERS).length;

    // Grade the exam based on the text values
    for (const [questionId, correctAnswer] of Object.entries(CORRECT_ANSWERS)) {
      if (studentAnswers[questionId] === correctAnswer) {
        correctCount++;
      }
    }

    const scorePercentage = (correctCount / totalQuestions) * 100;
    const statusText = scorePercentage >= 70 ? 'Passed' : 'Failed';

    // 💾 Save directly to your Supabase spreadsheet database
    if (supabaseUrl && supabaseServiceKey) {
      await supabase
        .from('submissions')
        .insert([
          {
            student_id: studentId,
            score: scorePercentage,
            violations: violations || 0,
            passed: scorePercentage >= 70,
          },
        ]);
    }

    // ⚡ Return structured layout matching your code's result.score / result.percentage rendering
    return NextResponse.json({
      score: correctCount,
      totalQuestions,
      percentage: scorePercentage.toFixed(0),
      status: statusText
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}