import { NextResponse } from 'next/server';
import { generateContent } from '@/lib/ai';
import pdf from 'pdf-parse';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const sessionId = formData.get('sessionId') as string;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    let extractedText = "";

    if (file.type === 'application/pdf') {
      console.log("[OCR] Processing PDF:", file.name);
      const buffer = Buffer.from(await file.arrayBuffer());
      const data = await pdf(buffer);
      extractedText = data.text;
    } else if (file.type.startsWith('image/')) {
      console.log("[OCR] Processing Image:", file.name);
      const buffer = Buffer.from(await file.arrayBuffer());
      const base64Image = buffer.toString('base64');

      const prompt = `Perform OCR on this student answer sheet. 
      Extract all handwritten or printed text accurately. 
      Maintain the structure and mention question numbers (e.g. Q1, 1a, Ans 2) clearly.
      If the handwriting is unclear, provide your best guess but maintain readability.`;

      extractedText = await generateContent(prompt, {
        task: 'vision',
        image: base64Image,
        imageType: file.type,
        max_tokens: 2000
      });
    } else {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }

    if (!extractedText || extractedText.trim().length < 5) {
      return NextResponse.json({ 
        text: "", 
        warning: "Could not extract clear text from this file. It might be too blurry or empty." 
      });
    }

    return NextResponse.json({ 
      text: extractedText,
      fileName: file.name
    });

  } catch (error: any) {
    console.error("[OCR Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
