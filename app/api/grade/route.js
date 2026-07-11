import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-client';

// 🔌 Connect to your Supabase database using the secure environment variables you set in Vercel
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// 🔒 Securely stored answer key on the server
const CORRECT_ANSWERS = {
  q1: 'C',
  q2: 'A',
  q3: 'D',
  q4: 'B',
};

export async function POST(request) {
  try {
    // 1. Parse the incoming data from the student frontend
    const body = await request.json();
    const { studentAnswers, studentId, violations } = body;

    if (!studentId || !studentAnswers) {
      return NextResponse.json(
        { error: 'Missing student ID or answers.' },
        { status: 400 }
      );
    }

    let correctCount = 0;
    const totalQuestions = Object.keys(CORRECT_ANSWERS).length;
    const analyticsBreakdown = {};

    // 2. Grade the exam securely
    for (const [questionId, correctAnswer] of Object.entries(CORRECT_ANSWERS)) {
      const studentAnswer = studentAnswers[questionId];
      const isCorrect = studentAnswer === correctAnswer;

      if (isCorrect) {
        correctCount++;
      }

      analyticsBreakdown[questionId] = {
        wasCorrect: isCorrect,
        submittedAnswer: studentAnswer || 'Skipped',
      };
    }

    // 3. Calculate metrics
    const scorePercentage = (correctCount / totalQuestions) * 100;
    const passed = scorePercentage >= 70; // 70% passing threshold

    // 4. 💾 SAVE TO SUPABASE DATABASE
    // This inserts a new row into your 'submissions' table automatically!
    const { error: dbError } = await supabase
      .from('submissions')
      .insert([
        {
          student_id: studentId,
          score: scorePercentage,
          violations: violations || 0,
          passed: passed,
        },
      ]);

    if (dbError) {
      console.error('Database insertion error:', dbError);
      // We still return the grade to the student even if saving to the database hit a snag
    }

    // 5. Return the secure results to the frontend
    return NextResponse.json({
      success: true,
      studentId,
      results: {
        score: correctCount,
        totalQuestions,
        percentage: scorePercentage.toFixed(2) + '%',
        passed,
        breakdown: analyticsBreakdown,
      },
    });

  } catch (error) {
    console.error('Grading error:', error);
    return NextResponse.json(
      { error: 'Internal server error while processing grades.' },
      { status: 500 }
    );
  }
}