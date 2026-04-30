import { generateContent, safeJsonParse } from "@/lib/ai";
import { createClient } from "@/lib/supabaseServer";
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { subject, chapters, testType, difficulty, classLevel, paperAnalysis } = await req.json();
    const supabase = await createClient();

    // 1. Try to fetch existing questions from the Bank to save quota
    const { data: cachedQuestions } = await supabase
      .from('questions')
      .select('*')
      .eq('subject', subject)
      .in('chapter', chapters || [])
      .eq('class_level', classLevel)
      .eq('difficulty', difficulty)
      .limit(10);

    let prompt = "";
    
    if (testType === 'previous_year' && paperAnalysis) {
      prompt = `You are an expert CBSE board examiner. Generate a bespoke question paper for Class ${classLevel} ${subject} based on the strict CBSE pattern of this previous year paper analysis: ${JSON.stringify(paperAnalysis)}.
      Replicate the structure (sections, marks distribution) and difficulty level perfectly according to the latest CBSE curriculum. Focus on similar key topics: ${paperAnalysis.keyTopics?.join(", ")}.`;
    } else {
      prompt = `You are an expert CBSE board examiner for ${subject}. Generate a question paper for Class ${classLevel} students strictly adhering to the latest CBSE pattern.
      Test Type: ${testType}
      Difficulty: ${difficulty}
      Chapters: ${chapters?.join(", ") || 'All chapters'}
      
      ${cachedQuestions && cachedQuestions.length > 0 ? `I already have some questions for reference: ${JSON.stringify(cachedQuestions.slice(0, 3))}. Please generate NEW unique questions to complement these.` : ''}
      
      Ensure the format aligns perfectly with CBSE marking schemes and question typologies (including objective, short answer, and long answer questions).`;
    }

    prompt += `
    Please provide the question paper in JSON format with the following exact structure:
    {
      "title": "CBSE Board Pattern Exam",
      "subject": "${subject}",
      "class": "${classLevel}",
      "totalMarks": 80,
      "timeAllowed": "3 Hours",
      "sections": [
        {
          "id": "A",
          "title": "Section A",
          "marksPerQuestion": 1,
          "questions": [
            {
              "id": "q1",
              "type": "mcq",
              "question": "Question text here?",
              "options": ["A", "B", "C", "D"],
              "answer": "Correct Option",
              "explanation": "Why it is correct",
              "chapter": "Chapter name"
            }
          ]
        },
        {
          "id": "B",
          "title": "Section B",
          "marksPerQuestion": 3,
          "questions": [
            {
              "id": "q10",
              "type": "short_answer",
              "question": "Question text here?",
              "answer": "Model answer for evaluation",
              "keywords": ["key", "words"],
              "chapter": "Chapter name"
            }
          ]
        }
      ]
    }
    
    Ensure questions range from easy to difficult based on the requested difficulty. Include at least 5 sections for full syllabus or 3 for chapterwise.
    Return ONLY the valid JSON object representing the test paper.`;

    let text;
    try {
      text = await generateContent(prompt);
    } catch (apiError: any) {
      // 2. Fallback to Bank: If ALL AI providers fail (quota/error), try to assemble a paper from existing bank
      const isQuotaExceeded = apiError.message.includes("AI_QUOTA_EXCEEDED") || 
                             apiError.message.includes("quota") || 
                             apiError.message.includes("429");

      if (isQuotaExceeded && cachedQuestions && cachedQuestions.length > 5) {
        console.warn("[Fallback] API Quota hit. Assembling paper from Bank.");
        
        // Group questions by type to recreate sections
        const mcqs = cachedQuestions.filter(q => q.type === 'mcq').slice(0, 10);
        const short = cachedQuestions.filter(q => q.type !== 'mcq').slice(0, 5);
        
        const fallbackPaper = {
          title: `Practice Paper: ${subject} (${difficulty})`,
          subject: subject,
          class: classLevel,
          totalMarks: (mcqs.length * 1) + (short.length * 3),
          timeAllowed: "1.5 Hours",
          isFallback: true,
          sections: [
            {
              id: "A",
              title: "Objective Type (Bank Fallback)",
              marksPerQuestion: 1,
              questions: mcqs.map((q, i) => ({
                id: `bq${i}`,
                type: q.type,
                question: q.text,
                options: q.options,
                answer: q.correct_answer,
                chapter: q.chapter
              }))
            },
            {
              id: "B",
              title: "Short Answer (Bank Fallback)",
              marksPerQuestion: 3,
              questions: short.map((q, i) => ({
                id: `bsq${i}`,
                type: q.type,
                question: q.text,
                answer: q.correct_answer,
                chapter: q.chapter
              }))
            }
          ]
        };
        return NextResponse.json(fallbackPaper);
      }
      throw apiError;
    }

    const paper = safeJsonParse(text);

    // 3. Self-Learning: Store newly generated questions in the background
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
