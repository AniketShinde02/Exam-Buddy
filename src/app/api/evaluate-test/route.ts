import { generateContent, safeJsonParse } from "@/lib/ai";
import { NextResponse } from 'next/server';


export async function POST(req: Request) {
  try {
    const { sessionId, paper, answers } = await req.json();

    const prompt = `You are an expert evaluator for CBSE Board. Evaluate the following student answers against the provided question paper.
    
    Question Paper: ${JSON.stringify(paper)}
    Student Answers: ${JSON.stringify(answers)}
    
    Provide a detailed evaluation in JSON format. 
    CRITICAL: "overallScore" and "maxScore" MUST be valid numbers. "maxScore" must be the sum of maximum marks of all questions.
    
    {
      "overallScore": 0, 
      "maxScore": 80,
      "detailedFeedback": "Overall feedback for the student",
      "questionEvaluations": [
        {
          "questionId": "q1",
          "score": 1,
          "maxMarks": 1,
          "feedback": "Why this score was given",
          "correctAnswer": "The expected answer",
          "isCorrect": true
        }
      ],
      "conceptsAnalysis": {
        "ConceptName": 0.8 
      }
    }
    
    Be strict but fair. For subjective questions, look for keywords and conceptual clarity.
    Return ONLY the valid JSON object. Ensure no strings contain raw control characters.`;

    const text = await generateContent(prompt, { task: 'evaluation' });
    const evaluation = safeJsonParse(text);

    // Ensure numeric values to prevent frontend crashes
    if (typeof evaluation.overallScore !== 'number') evaluation.overallScore = Number(evaluation.overallScore) || 0;
    if (typeof evaluation.maxScore !== 'number') evaluation.maxScore = Number(evaluation.maxScore) || 100;

    return NextResponse.json(evaluation);
  } catch (error: any) {
    console.error("Evaluation Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
