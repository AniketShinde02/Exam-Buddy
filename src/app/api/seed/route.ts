import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET() {
  try {
    // 0. Create Storage Buckets
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
    if (!bucketError) {
      const hasBucket = buckets.some(b => b.name === 'previous_papers');
      if (!hasBucket) {
        await supabase.storage.createBucket('previous_papers', {
          public: false,
          allowedMimeTypes: ['application/pdf'],
          fileSizeLimit: 10485760 // 10MB
        });
      }
    }

    // 1. Insert Subjects
    const subjectsToSeed = [
      { name: 'Mathematics', class_level: 10 }, 
      { name: 'Science', class_level: 10 }
    ];

    const insertedSubjects: any[] = [];
    for (const sub of subjectsToSeed) {
      const { data: existing } = await supabase
        .from('subjects')
        .select('*')
        .eq('name', sub.name)
        .eq('class_level', sub.class_level)
        .single();
      
      if (existing) {
        insertedSubjects.push(existing);
      } else {
        const { data: inserted, error: subError } = await supabase
          .from('subjects')
          .insert(sub)
          .select()
          .single();
        if (subError) console.error('Error seeding subject:', sub.name, subError.message);
        if (inserted) insertedSubjects.push(inserted);
      }
    }

    // Helper to get subject ID
    const getSubId = (name: string, level: number) => 
      insertedSubjects.find(s => s.name === name && s.class_level === level)?.id;

    // 2. Insert Chapters
    const chaptersToSeed = [
      // CLASS 10 MATH
      { subject_id: getSubId('Mathematics', 10), chapter_number: 1, chapter_name: 'Real Numbers', weightage_percent: 6, class_level: 10 },
      { subject_id: getSubId('Mathematics', 10), chapter_number: 2, chapter_name: 'Polynomials', weightage_percent: 4, class_level: 10 },
      { subject_id: getSubId('Mathematics', 10), chapter_number: 3, chapter_name: 'Pair of Linear Equations in Two Variables', weightage_percent: 6, class_level: 10 },
      { subject_id: getSubId('Mathematics', 10), chapter_number: 4, chapter_name: 'Quadratic Equations', weightage_percent: 6, class_level: 10 },
      // CLASS 10 SCIENCE
      { subject_id: getSubId('Science', 10), chapter_number: 1, chapter_name: 'Chemical Reactions and Equations', weightage_percent: 7, class_level: 10 },
      { subject_id: getSubId('Science', 10), chapter_number: 2, chapter_name: 'Acids Bases and Salts', weightage_percent: 6, class_level: 10 },
    ];

    for (const chap of chaptersToSeed) {
        if (!chap.subject_id) continue;
        const { data: existing } = await supabase
            .from('chapters')
            .select('*')
            .eq('subject_id', chap.subject_id)
            .eq('chapter_name', chap.chapter_name)
            .single();
        
        if (!existing) {
            const { error: chapError } = await supabase
                .from('chapters')
                .insert(chap);
            if (chapError) console.error('Error seeding chapter:', chap.chapter_name, chapError.message);
        }
    }

    return NextResponse.json({ message: "Seeding successful" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
