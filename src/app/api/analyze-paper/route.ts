import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { generateContent, safeJsonParse } from '@/lib/ai';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    // Dynamically require pdf-parse only at runtime to avoid build-time errors
    // related to missing browser APIs (DOMMatrix, Canvas)
    const pdf = require('pdf-parse');
    
    const { filePath } = await req.json();

    // 1. Download file from Supabase
    const { data, error } = await supabase.storage
      .from('previous_papers')
      .download(filePath);

    if (error) throw error;

    const buffer = Buffer.from(await data.arrayBuffer());
    
    // 2. Extract text from PDF using pdf-parse
    // We use standard Groq text models for analysis of extracted text
    const pdfData = await pdf(buffer);
    const extractedText = pdfData.text;

    if (!extractedText || extractedText.trim().length < 10) {
      throw new Error("Could not extract enough text from the PDF. The file might be scanned or empty.");
    }

    // 3. Send to Groq for analysis
    const prompt = `Analyze this extracted text from a previous year examination paper. 
    Extract the following information in JSON format:
    {
      "subject": "Detected subject",
      "examYear": "Year of exam",
      "structure": "Brief description of sections and marks",
      "keyTopics": ["List of most important chapters/topics identified"],
      "difficulty": "Detected difficulty level",
      "questionsCount": 0
    }
    
    Return ONLY the valid JSON object.
    
    Extracted Text:
    ${extractedText.substring(0, 15000)} // Limiting to first 15k characters to stay within context limits if needed`;

    const text = await generateContent(prompt, { 
      task: 'reasoning',
      response_format: { type: "json_object" }
    });
    
    const analysis = safeJsonParse(text);

    return NextResponse.json(analysis);
  } catch (error: any) {
    console.error("Analysis Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

