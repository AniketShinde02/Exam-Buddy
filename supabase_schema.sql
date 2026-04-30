-- Scholarly Atelier (formerly ExamBuddy) Idempotent Schema Update
-- Use this script to update your Supabase schema safely.
-- It uses "IF NOT EXISTS" and "DO $$" blocks to prevent duplicate policy errors.

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    class_level TEXT,
    board TEXT,
    target_score INTEGER,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Subjects Table
CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    class_level INTEGER NOT NULL,
    code TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(name, class_level)
);

-- 3. Chapters Table
CREATE TABLE IF NOT EXISTS public.chapters (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    chapter_name TEXT NOT NULL,
    chapter_number INTEGER,
    weightage_percent INTEGER,
    class_level INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(subject_id, chapter_name)
);

-- 4. Test Sessions Table
CREATE TABLE IF NOT EXISTS public.test_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id),
    test_type TEXT, 
    difficulty TEXT,
    duration_minutes INTEGER DEFAULT 180,
    status TEXT DEFAULT 'pending',
    generated_paper JSONB,
    previous_paper_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 5. Evaluations Table
CREATE TABLE IF NOT EXISTS public.evaluations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    test_session_id UUID REFERENCES public.test_sessions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    obtained_marks NUMERIC(5,2),
    total_marks NUMERIC(5,2),
    percentage NUMERIC(5,2),
    question_feedback JSONB,
    overall_suggestions TEXT,
    evaluated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Progress Table
CREATE TABLE IF NOT EXISTS public.progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id),
    chapter_id UUID REFERENCES public.chapters(id),
    tests_attempted INTEGER DEFAULT 0,
    average_score NUMERIC(5,2),
    last_score NUMERIC(5,2),
    predicted_board_score NUMERIC(5,2),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Questions Bank Table
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    subject TEXT NOT NULL,
    chapter TEXT NOT NULL,
    class_level INTEGER NOT NULL,
    text TEXT NOT NULL,
    marks INTEGER NOT NULL,
    type TEXT NOT NULL,
    options JSONB,
    correct_answer TEXT,
    difficulty TEXT DEFAULT 'medium',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;

-- Idempotent Policies for Profiles
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own profile' AND tablename = 'profiles') THEN
        CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update own profile' AND tablename = 'profiles') THEN
        CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own profile' AND tablename = 'profiles') THEN
        CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
    END IF;
END $$;

-- Idempotent Policies for Test Sessions
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own sessions' AND tablename = 'test_sessions') THEN
        CREATE POLICY "Users can view own sessions" ON public.test_sessions FOR SELECT USING (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own sessions' AND tablename = 'test_sessions') THEN
        CREATE POLICY "Users can insert own sessions" ON public.test_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update own sessions' AND tablename = 'test_sessions') THEN
        CREATE POLICY "Users can update own sessions" ON public.test_sessions FOR UPDATE USING (auth.uid() = user_id);
    END IF;
END $$;

-- Idempotent Policies for Evaluations
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own evaluations' AND tablename = 'evaluations') THEN
        CREATE POLICY "Users can view own evaluations" ON public.evaluations FOR SELECT USING (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own evaluations' AND tablename = 'evaluations') THEN
        CREATE POLICY "Users can insert own evaluations" ON public.evaluations FOR INSERT WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

-- Idempotent Policies for Progress
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own progress' AND tablename = 'progress') THEN
        CREATE POLICY "Users can view own progress" ON public.progress FOR SELECT USING (auth.uid() = user_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert/update own progress' AND tablename = 'progress') THEN
        CREATE POLICY "Users can insert/update own progress" ON public.progress FOR ALL USING (auth.uid() = user_id);
    END IF;
END $$;

-- Idempotent Policies for Questions
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view questions' AND tablename = 'questions') THEN
        CREATE POLICY "Anyone can view questions" ON public.questions FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'System can insert questions' AND tablename = 'questions') THEN
        CREATE POLICY "System can insert questions" ON public.questions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;
END $$;

-- Idempotent Policies for Subjects & Chapters
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public read subjects' AND tablename = 'subjects') THEN
        CREATE POLICY "Public read subjects" ON public.subjects FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public read chapters' AND tablename = 'chapters') THEN
        CREATE POLICY "Public read chapters" ON public.chapters FOR SELECT USING (true);
    END IF;
END $$;
