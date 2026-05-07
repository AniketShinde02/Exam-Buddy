import { generateContent, safeJsonParse } from "@/lib/ai";
import { NextResponse } from 'next/server';


export async function POST(req: Request) {
  try {
    const { sessionId, paper, answers, uploadedTexts } = await req.json();

    const prompt = `You are a Senior CBSE Board Examiner. Evaluate this student's exam performance.
    
    ### CONTEXT
    Question Paper (Sections A-E): ${JSON.stringify(paper)}
    Student Typed Answers: ${JSON.stringify(answers)}
    Extracted Text from Uploaded Sheets: ${JSON.stringify(uploadedTexts || [])}

    ### CORE EVALUATION RULES
    1. QUESTION MAPPING: The student might have used different numbering styles (Q1, Ans 1, 1a). Map these accurately to the original question paper.
    2. SECTION ALIGNMENT: Ensure answers are evaluated within their correct Section (A, B, C, D, E) logic.
    3. MARKING SCHEME:
       - Section A: 1 mark (Objective/MCQ/Assertion-Reason)
       - Section B: 2 marks (Short)
       - Section C: 3 marks (Short)
       - Section D: 5 marks (Long)
       - Section E: 4 marks (Case-based)
    4. MISTAKE CLASSIFICATION: Identify if errors are "Conceptual", "Calculation", "Incomplete", or "Misinterpreted".

    ### RESPONSE STRUCTURE (JSON)
    Return a detailed evaluation report in this EXACT JSON format:
    {
      "overallScore": 0.0,
      "maxScore": 80,
      "accuracyPercentage": 0,
      "detailedFeedback": "Comprehensive overview of performance",
      "questionEvaluations": [
        {
          "questionNumber": "1",
          "section": "A",
          "marksAwarded": 1.0,
          "maxMarks": 1,
          "status": "Correct/Partial/Incorrect",
          "whatStudentDidRight": "...",
          "mistakeType": "None/Conceptual/Calculation/Incomplete",
          "improvementTip": "...",
          "correctExplanation": "..."
        }
      ],
      "conceptsAnalysis": {
        "Chapter/Topic Name": 0.85 
      },
      "strongTopics": ["Topic 1", "Topic 2"],
      "weakTopics": ["Topic 3"],
      "mistakeSummary": {
        "Conceptual": 2,
        "Calculation": 1
      }
    }

    CRITICAL: 
    - If a question was not attempted, score 0 and mark as "Incomplete".
    - If an answer is detected in "uploadedTexts" but not "answers", map it and evaluate it.
    - Return ONLY the valid JSON object.`;

    const text = await generateContent(prompt, { 
      task: 'evaluation',
      response_format: { type: "json_object" }
    });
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
