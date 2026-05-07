import { generateContent, safeJsonParse } from "@/lib/ai";
import { createClient } from "@/lib/supabaseServer";
import { NextResponse } from 'next/server';

const CBSE_BLUEPRINTS: Record<string, any> = {
  full: { // 180 minutes
    sections: {
      A: { count: 20, marks: 1, detail: "Q1-18: MCQs, Q19-20: Assertion-Reason" },
      B: { count: 5, marks: 2, detail: "VSA (Very Short Answer)" },
      C: { count: 6, marks: 3, detail: "SA (Short Answer)" },
      D: { count: 4, marks: 5, detail: "LA (Long Answer)" },
      E: { count: 3, marks: 4, detail: "Case-based / Integrated" }
    },
    totalQuestions: 38,
    totalMarks: 80
  },
  scaled_120: { // 120 minutes
    sections: {
      A: { count: 12, marks: 1, detail: "MCQs" },
      B: { count: 3, marks: 2, detail: "VSA" },
      C: { count: 4, marks: 3, detail: "SA" },
      D: { count: 2, marks: 5, detail: "LA" },
      E: { count: 1, marks: 4, detail: "Case-based" }
    },
    totalQuestions: 22,
    totalMarks: 45
  },
  scaled_90: { // 90 minutes (Sections A, B, C)
    sections: {
      A: { count: 10, marks: 1, detail: "MCQs" },
      B: { count: 3, marks: 2, detail: "VSA" },
      C: { count: 4, marks: 3, detail: "SA" }
    },
    totalQuestions: 17,
    totalMarks: 28
  },
  scaled_30: { // 30 minutes (Sections A, B)
    sections: {
      A: { count: 6, marks: 1, detail: "MCQs" },
      B: { count: 2, marks: 2, detail: "VSA" }
    },
    totalQuestions: 8,
    totalMarks: 10
  }
};

function getBlueprint(timeLimit: number) {
  if (timeLimit >= 150) return CBSE_BLUEPRINTS.full;
  if (timeLimit >= 100) return CBSE_BLUEPRINTS.scaled_120;
  if (timeLimit >= 45) return CBSE_BLUEPRINTS.scaled_90;
  return CBSE_BLUEPRINTS.scaled_30;
}

function validatePaper(paper: any, timeLimit: number) {
  if (!paper || !paper.sections) return false;
  
  const blueprint = getBlueprint(timeLimit);

  // 1. Check Total Questions
  const totalQuestions = paper.sections.reduce((acc: number, s: any) => acc + (s.questions?.length || 0), 0);
  if (totalQuestions !== blueprint.totalQuestions) {
    console.error(`[Validation] Question count mismatch: Expected ${blueprint.totalQuestions}, got ${totalQuestions}`);
    return false;
  }

  // 2. Check Total Marks
  const totalMarks = paper.sections.reduce((acc: number, s: any) => 
    acc + ((s.questions?.length || 0) * (s.marksPerQuestion || 0)), 0
  );
  if (totalMarks !== blueprint.totalMarks) {
    console.error(`[Validation] Marks mismatch: Expected ${blueprint.totalMarks}, got ${totalMarks}`);
    return false;
  }

  // 3. Check Each Section Count
  for (const [sectionLabel, config] of Object.entries(blueprint.sections) as [string, any][]) {
    const section = paper.sections.find((s: any) => s.section === sectionLabel);
    if (!section || (section.questions?.length || 0) !== config.count) {
      console.error(`[Validation] Section ${sectionLabel} count mismatch: Expected ${config.count}, got ${section?.questions?.length || 0}`);
      return false;
    }
  }

  return true;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { subject, chapters, testType, difficulty, classLevel, paperAnalysis, timeLimit } = body;
    const supabase = await createClient();

    // STRICT MANDATORY PARAMETER CHECK
    if (!subject) {
      console.error("[API] Missing parameter: subject");
      return NextResponse.json({ error: "Subject is required." }, { status: 400 });
    }
    if (!chapters || chapters.length === 0) {
      console.error("[API] Missing parameter: chapters");
      return NextResponse.json({ error: "At least one chapter must be selected." }, { status: 400 });
    }
    const actualTimeLimit = timeLimit ? parseInt(timeLimit.toString()) : 180;
    
    if (isNaN(actualTimeLimit) || actualTimeLimit <= 0) {
      console.error("[API] Invalid parameter: timeLimit", timeLimit);
      return NextResponse.json({ error: "Invalid test duration provided." }, { status: 400 });
    }

    const chaptersToUse = chapters || [];

    // 1. Fetch cached questions for reference
    const { data: cachedQuestions } = await supabase
      .from('questions')
      .select('*')
      .eq('subject', subject)
      .in('chapter', chapters || [])
      .eq('class_level', classLevel)
      .eq('difficulty', difficulty)
      .limit(10);

    const generatePaper = async (retryCount = 0): Promise<any> => {
      const isRetry = retryCount > 0;
      const blueprint = getBlueprint(actualTimeLimit);
      const isFullPaper = actualTimeLimit >= 150;
      
      let scalingInstructions = `
        STRICT PAPER STRUCTURE FOR ${actualTimeLimit} MINUTES:
        - Total Questions: ${blueprint.totalQuestions}
        - Total Sections: ${Object.keys(blueprint.sections).length} (${Object.keys(blueprint.sections).join(", ")})
        ${Object.entries(blueprint.sections).map(([s, config]: any) => 
          `- Section ${s}: ${config.count} questions [${config.marks} marks each] ${config.detail ? `(${config.detail})` : ""}`
        ).join("\n")}
      `;

      let prompt = `You are a Senior CBSE Board Paper Setter. 
      Generate a HIGH-FIDELITY Exam Paper for Class ${classLevel} ${subject}.
      
      STRICT REQUIREMENTS (NON-NEGOTIABLE):
      - TIME ALLOWED: ${actualTimeLimit} minutes
      - CHAPTERS TO INCLUDE: ${chaptersToUse.join(", ") || "All relevant chapters"}
      - CHAPTER CONSTRAINT: Questions MUST come ONLY from the selected chapters.
      - TOTAL QUESTIONS: ${blueprint.totalQuestions}
      - TOTAL MARKS: ${blueprint.totalMarks}
      
      CBSE PAPER PATTERN (CRITICAL):
      ${scalingInstructions}
      
      GENERAL INSTRUCTIONS (STRICTLY FOLLOW FOR ${actualTimeLimit} MINS):
      1. This question paper contains exactly ${blueprint.totalQuestions} questions. All questions are compulsory.
      2. Question paper is divided into ${Object.keys(blueprint.sections).length} Sections: ${Object.keys(blueprint.sections).join(", ")}.
      3. Section A contains ${blueprint.sections.A?.count || 0} questions (1 mark each). 
         ${actualTimeLimit >= 150 ? "Q1-18 are MCQs and Q19-20 are Assertion-Reason based." : "All are MCQs."}
         Assertion-Reasoning questions (if any) MUST use these exact options:
         (a) Both A and R are true and R is the correct explanation of A
         (b) Both A and R are true but R is not the correct explanation of A
         (c) A is true but R is false
         (d) A is false but R is true
      4. Section B (if exists) contains ${blueprint.sections.B?.count || 0} questions (2 marks each). ${actualTimeLimit >= 150 ? "Include 2 internal choices." : ""}
      5. Section C (if exists) contains ${blueprint.sections.C?.count || 0} questions (3 marks each). ${actualTimeLimit >= 150 ? "Include 2 internal choices." : ""}
      6. Section D (if exists) contains ${blueprint.sections.D?.count || 0} questions (5 marks each). ${actualTimeLimit >= 150 ? "Include 2 internal choices." : ""}
      7. Section E (if exists) contains ${blueprint.sections.E?.count || 0} questions (4 marks each). ${actualTimeLimit >= 150 ? "Include 3 internal choices." : ""}
      
      AI PROMPT INJECTION (HARD CONSTRAINT):
      Generate a CBSE-style question paper strictly following the official structure defined below. Do NOT modify number of questions, marks distribution, or sections. Ensure total marks = ${blueprint.totalMarks} and total questions = ${blueprint.totalQuestions}. Follow exact section-wise breakdown and numbering. Use only the provided chapters.
      
      Structure the JSON EXACTLY like this:
      {
        "title": "Class ${classLevel} ${subject} Sample Paper",
        "timeAllowed": "${actualTimeLimit} Minutes",
        "totalMarks": ${blueprint.totalMarks}, 
        "sections": [
          {
            "id": "A",
            "section": "A",
            "marksPerQuestion": 1,
            "questions": [
              { 
                "id": "q1", 
                "type": "mcq", 
                "question": "...", 
                "options": ["a", "b", "c", "d"], 
                "correctAnswer": "a", 
                "explanation": "Detailed step-by-step explanation for the correct answer...",
                "chapter": "..." 
              },
              { 
                "id": "q19", 
                "type": "assertion_reason", 
                "question": "Assertion (A): ... \nReason (R): ...", 
                "options": ["(a)", "(b)", "(c)", "(d)"], 
                "correctAnswer": "a", 
                "explanation": "Explanation of why both A and R are true and R is the correct explanation...",
                "chapter": "..." 
              }
            ]
          }
        ]
      }
      
      Return ONLY valid JSON.`;

      if (testType === 'previous_year' && paperAnalysis) {
        prompt += `\nBase the content on this analysis: ${JSON.stringify(paperAnalysis)}. Focus on key topics: ${paperAnalysis.keyTopics?.join(", ")}.`;
      }

      try {
        const text = await generateContent(prompt, {
          task: 'reasoning',
          response_format: { type: "json_object" }
        });
        const paper = safeJsonParse(text);
        
        if (validatePaper(paper, actualTimeLimit)) {
          return paper;
        } else if (retryCount < 2) {
          console.warn(`[API] CBSE Validation failed for try ${retryCount + 1}. Retrying...`);
          return await generatePaper(retryCount + 1);
        } else {
          console.warn("[API] Max retries reached. Returning best effort.");
          return paper;
        }
      } catch (apiError: any) {
        throw apiError;
      }
    };

    let paper;
    try {
      paper = await generatePaper();
    } catch (apiError: any) {
      const isQuotaExceeded = apiError.message.includes("AI_QUOTA_EXCEEDED") || 
                             apiError.message.includes("quota") || 
                             apiError.message.includes("429");

      if (isQuotaExceeded && cachedQuestions && cachedQuestions.length > 5) {
        console.warn(`[Fallback] AI Quota hit. Assembling ${actualTimeLimit} min paper from Bank.`);
        
        const blueprint = getBlueprint(actualTimeLimit);
        const mcqTarget = blueprint.sections.A?.count || 0;
        const vsaTarget = blueprint.sections.B?.count || 0;
        const saTarget = blueprint.sections.C?.count || 0;
        const laTarget = blueprint.sections.D?.count || 0;
        const caseTarget = blueprint.sections.E?.count || 0;

        const rawMcqs = cachedQuestions.filter(q => q.type === 'mcq').slice(0, mcqTarget);
        const rawAr = cachedQuestions.filter(q => q.type?.includes('assertion')).slice(0, 2);
        const nonMcqs = cachedQuestions.filter(q => q.type !== 'mcq' && !q.type?.includes('assertion'));
        
        const rawVsa = nonMcqs.slice(0, vsaTarget);
        const rawSa = nonMcqs.slice(vsaTarget, vsaTarget + saTarget);
        const rawLa = nonMcqs.slice(vsaTarget + saTarget, vsaTarget + saTarget + laTarget);
        const rawCases = nonMcqs.slice(vsaTarget + saTarget + laTarget, vsaTarget + saTarget + laTarget + caseTarget);

        const sections = [];

        // Section A
        if (mcqTarget > 0) {
          sections.push({
            id: "A",
            section: "A",
            marksPerQuestion: 1,
            questions: [
              ...rawMcqs.map((q, i) => ({
                id: `bq_a_${i}`,
                type: 'mcq',
                question: q.text || q.question,
                options: q.options || ["a", "b", "c", "d"],
                answer: q.correct_answer || q.answer,
                chapter: q.chapter
              })),
              ...rawAr.map((q, i) => ({
                id: `bq_ar_${i}`,
                type: 'assertion_reason',
                question: q.text || q.question,
                options: ["(a) Both A and R are true...", "(b) Both A and R are true but R is not...", "(c) A is true...", "(d) A is false..."],
                answer: q.correct_answer || q.answer,
                chapter: q.chapter
              }))
            ].slice(0, mcqTarget)
          });
        }

        // Section B
        if (vsaTarget > 0) {
          sections.push({
            id: "B",
            section: "B",
            marksPerQuestion: 2,
            questions: rawVsa.map((q, i) => ({
              id: `bq_b_${i}`,
              type: 'vsa',
              question: q.text || q.question,
              options: [], // FIXED: Added missing property
              answer: q.correct_answer || q.answer,
              chapter: q.chapter
            }))
          });
        }

        // Section C
        if (saTarget > 0) {
          sections.push({
            id: "C",
            section: "C",
            marksPerQuestion: 3,
            questions: rawSa.map((q, i) => ({
              id: `bq_c_${i}`,
              type: 'sa',
              question: q.text || q.question,
              options: [], // FIXED: Added missing property
              answer: q.correct_answer || q.answer,
              chapter: q.chapter
            }))
          });
        }

        // Section D
        if (laTarget > 0) {
          sections.push({
            id: "D",
            section: "D",
            marksPerQuestion: 5,
            questions: rawLa.map((q, i) => ({
              id: `bq_d_${i}`,
              type: 'la',
              question: q.text || q.question,
              options: [], // FIXED: Added missing property
              answer: q.correct_answer || q.answer,
              chapter: q.chapter
            }))
          });
        }

        // Section E
        if (caseTarget > 0) {
          sections.push({
            id: "E",
            section: "E",
            marksPerQuestion: 4,
            questions: rawCases.map((q, i) => ({
              id: `bq_e_${i}`,
              type: 'case_study',
              question: q.text || q.question,
              options: [], // FIXED: Added missing property
              answer: q.correct_answer || q.answer,
              chapter: q.chapter
            }))
          });
        }

        paper = {
          title: `${actualTimeLimit} Min CBSE Practice: ${subject} (Bank-Generated)`,
          subject: subject,
          class: classLevel,
          totalMarks: sections.reduce((acc, s) => acc + (s.questions.length * s.marksPerQuestion), 0),
          timeAllowed: `${actualTimeLimit} Minutes`,
          isFallback: true,
          sections
        };
      } else {
        throw apiError;
      }
    }

    // 3. Self-Learning: Store newly generated questions
    if (paper && paper.sections && !paper.isFallback) {
      const allQuestionsToStore = paper.sections.flatMap((section: any) => 
        section.questions.map((q: any) => ({
          subject: subject,
          chapter: q.chapter || chapters?.[0] || 'General',
          class_level: classLevel,
          text: q.question,
          marks: section.marksPerQuestion || q.marks || 1,
          type: q.type,
          options: q.options || null,
          correct_answer: q.answer,
          difficulty: difficulty
        }))
      );

      supabase.from('questions').insert(allQuestionsToStore).then(({ error }) => {
        if (error) console.error("[Learning] Failed to save questions:", error.message);
        else console.log(`[Learning] Saved ${allQuestionsToStore.length} new questions to bank.`);
      });
    }

    return NextResponse.json(paper);
  } catch (error: any) {
    console.error("Generation Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

