# ExamBuddy AI - Project Documentation

## Project Overview
ExamBuddy AI is a premium, AI-powered educational platform designed to help students (Classes 5-12) prepare for exams using the official CBSE pattern. It generates personalized test papers, provides instant evaluations, and tracks academic progress over time.

## System Architecture

### 1. Frontend
- **Framework**: [Next.js 15](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Google Material Symbols](https://fonts.google.com/icons)
- **State Management**: React Context API & Hooks

### 2. Backend & Database
- **Auth & Database**: [Supabase](https://supabase.com/) (PostgreSQL)
- **API Runtime**: Next.js Serverless Functions (Node.js)

### 3. Artificial Intelligence
- **AI Orchestration**: Custom logic in `src/lib/ai.ts`
- **Model**: [Groq](https://groq.com/) (Llama-3.3-70b-versatile)
- **Prompt Engineering**: Strict CBSE 38-question blueprint enforcement with specialized reasoning capabilities.

---

## System Flow

### 1. Authentication & Profiling
- Users register/login via Supabase Auth.
- Profiles store the user's **Class** (5-12) and **Board** (CBSE).
- Dynamic curriculum mapping ensures users only see chapters relevant to their specific class.

### 2. Test Generation
- Users select Subject, Chapters, and Test Duration.
- The system fetches specific chapters from the `curriculum` mapping.
- The AI generates a structured exam paper following the **CBSE Blueprint**:
    - **Section A**: 20 Marks (18 MCQs + 2 Assertion-Reason)
    - **Section B**: 10 Marks (5 VSA)
    - **Section C**: 18 Marks (6 SA)
    - **Section D**: 20 Marks (4 LA)
    - **Section E**: 12 Marks (3 Case Study)
    - **Total**: 38 Questions / 80 Marks

### 3. Test Execution
- Real-time timer and progress tracking.
- Secure environment with state persistence (using local storage and database sync).

### 4. Evaluation & Performance Report
- AI evaluates answers based on CBSE marking schemes.
- Generates a detailed **Performance Report** (formerly Cognitive Dossier) with:
    - Percentage & Total Marks
    - Chapter-wise strength analysis
    - Improvement suggestions

### 5. History & Progress
- All tests are stored in the **Performance Archive**.
- Users can revisit past papers and track their "Academic Evolution".

---

## Technical Highlights
- **Dynamic Curriculum**: Prevents overlap between classes (e.g., Class 5 vs Class 10).
- **Hard Blueprint Enforcement**: Automated validation of AI output to ensure 100% compliance with CBSE patterns.
- **Glassmorphism UI**: High-end "Digital Sanctuary" aesthetic with tonal layering and smooth micro-animations.
