"use client";

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/hooks/useUser';
import { cn } from '@/lib/utils';
import { 
  ArrowLeft, 
  Timer, 
  HelpCircle, 
  Info, 
  Download, 
  CloudUpload, 
  X, 
  FileText, 
  Image as ImageIcon, 
  Trash2, 
  CheckCircle,
  Activity,
  Layers,
  Edit,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function QuestionPaperContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');
  
  const { user, profile, loading: userLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [sessionData, setSessionData] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(10800); // Default 3 hours
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{file: File, id: string, preview?: string}[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (sessionId) fetchSession();
  }, [sessionId, user, userLoading]);

  // Persistent Timer Logic
  useEffect(() => {
    if (!sessionId || !sessionData || sessionData.status === 'completed') return;

    const expiryKey = `exam_expiry_${sessionId}`;
    let expiry = localStorage.getItem(expiryKey);

    if (!expiry) {
      const allowedTime = sessionData.generated_paper?.timeAllowed || "180 Minutes";
      const timeVal = parseInt(allowedTime.split(' ')[0]);
      const isMinutes = allowedTime.toLowerCase().includes('minute');
      
      const durationMs = isMinutes ? timeVal * 60 * 1000 : timeVal * 3600 * 1000;
      const expiryTime = Date.now() + durationMs;
      localStorage.setItem(expiryKey, expiryTime.toString());
      expiry = expiryTime.toString();
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((parseInt(expiry!) - now) / 1000));
      
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        if (!submitLoading) {
          console.log("[Exam] Time's up! Auto-submitting...");
          handleSubmit();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [sessionId, sessionData, submitLoading]);

  const fetchSession = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('test_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (data) {
      setSessionData(data);
      if (data.generated_paper?.sections?.length > 0) {
        setSelectedSection(data.generated_paper.sections[0].id);
      }
      
      // If completed, redirect or show message (handled in UI)
    }
    setLoading(false);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (qId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    
    const newFiles = Array.from(files).filter(file => {
      const isAllowed = ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type);
      const isUnderLimit = file.size <= 50 * 1024 * 1024; // 50MB
      return isAllowed && isUnderLimit;
    }).map(file => ({
      file,
      id: Math.random().toString(36).substring(7),
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleSubmit = async () => {
    if (!sessionId || !sessionData) return;
    setSubmitLoading(true);

    try {
      // 1. If there are uploaded files, we need to process them
      let extractedTexts = [];
      if (uploadedFiles.length > 0) {
        console.log("[Exam] Processing uploaded files...");
        for (const fileItem of uploadedFiles) {
          const formData = new FormData();
          formData.append('file', fileItem.file);
          formData.append('sessionId', sessionId);

          const uploadRes = await fetch('/api/process-answer-sheet', {
            method: 'POST',
            body: formData
          });
          
          const result = await uploadRes.json();
          if (result.text) {
            extractedTexts.push(result.text);
          }
        }
      }

      const response = await fetch('/api/evaluate-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          paper: sessionData.generated_paper,
          answers,
          uploadedTexts: extractedTexts
        })
      });

      const evaluationData = await response.json();
      if (evaluationData.error) throw new Error(evaluationData.error);

      await supabase
        .from('test_sessions')
        .update({ 
          status: 'completed', 
          completed_at: new Date().toISOString() 
        })
        .eq('id', sessionId);

      const maxScore = Number(evaluationData.maxScore) || 100;
      const overallScore = Number(evaluationData.overallScore) || 0;
      const percentage = Math.min(100, Math.max(0, (overallScore / maxScore) * 100));

      const { data: evalResult, error: evalError } = await supabase
        .from('evaluations')
        .insert([{
          test_session_id: sessionId,
          user_id: user?.id,
          obtained_marks: overallScore,
          total_marks: maxScore,
          percentage: percentage,
          question_feedback: evaluationData,
          overall_suggestions: evaluationData.detailedFeedback
        }])
        .select()
        .single();

      if (evalError) throw evalError;

      // Update Progress (Async)
      if (evaluationData.conceptsAnalysis) {
        Object.entries(evaluationData.conceptsAnalysis).forEach(async ([conceptName, score]) => {
          const { data: chapter } = await supabase
            .from('chapters')
            .select('id')
            .ilike('chapter_name', `%${conceptName}%`)
            .eq('subject_id', sessionData.subject_id)
            .maybeSingle();

          if (chapter) {
            const { data: existingProgress } = await supabase
              .from('progress')
              .select('*')
              .eq('user_id', user?.id)
              .eq('chapter_id', chapter.id)
              .maybeSingle();

            if (existingProgress) {
              const newTestsCount = (existingProgress.tests_attempted || 0) + 1;
              const newAvg = ((Number(existingProgress.average_score) * existingProgress.tests_attempted) + Number(score)) / newTestsCount;
              
              await supabase
                .from('progress')
                .update({
                  tests_attempted: newTestsCount,
                  average_score: newAvg,
                  last_score: score,
                  updated_at: new Date().toISOString()
                })
                .eq('id', existingProgress.id);
            } else {
              await supabase
                .from('progress')
                .insert([{
                  user_id: user?.id,
                  subject_id: sessionData.subject_id,
                  chapter_id: chapter.id,
                  tests_attempted: 1,
                  average_score: score,
                  last_score: score,
                  predicted_board_score: score
                }]);
            }
          }
        });
      }

      router.push(`/evaluation?id=${evalResult.id}`);
    } catch (err: any) {
      console.error(err);
      if (err.message.includes("quota") || err.message.includes("429")) {
        alert("Daily Evaluation Quota Exceeded. The AI is resting. Please try submitting again in about a minute, or contact support for a premium upgrade.");
      } else {
        alert(`Evaluation failed: ${err.message}`);
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading || userLoading) {
    return (
      <div className="min-h-screen bg-[#fff8f5] flex items-center justify-center font-body">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-[#8a5100]/10 rounded-2xl rotate-45"></div>
            <div className="absolute inset-0 border-4 border-[#8a5100] border-t-transparent rounded-2xl rotate-45 animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center text-[#8a5100]">
              <Activity className="animate-pulse" size={32} />
            </div>
          </div>
          <p className="text-[#8a5100] font-headline font-bold text-xl animate-pulse tracking-tight">Authenticating Paper Access...</p>
        </div>
      </div>
    );
  }

  const paper = sessionData?.generated_paper;
  const currentSection = paper?.sections?.find((s: any) => s.id === selectedSection);
  const totalMarks = paper?.sections?.reduce((acc: number, s: any) => acc + (s.questions.length * (s.marksPerQuestion || 1)), 0) || 80;

  const isExamLocked = timeLeft <= 0 || sessionData?.status === 'completed';
  const isSubmitted = sessionData?.status === 'completed';
  const isTimeUp = timeLeft <= 0 && !isSubmitted;
  const testState = isSubmitted ? 'SUBMITTED' : isTimeUp ? 'TIME_UP' : 'ACTIVE';

  return (
    <div className="h-screen bg-[#fff8f5] text-[#231a11] font-body relative selection:bg-[#8a5100]/10 overflow-hidden flex flex-col">
      {/* Time's Up Overlay */}
      <AnimatePresence>
        {timeLeft <= 0 && sessionData?.status !== 'completed' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center text-center p-6"
          >
            <div className="bg-white rounded-3xl p-10 max-w-md shadow-2xl">
              <Timer className="mx-auto text-red-500 mb-6 animate-bounce" size={64} />
              <h2 className="text-3xl font-headline font-bold text-gray-900 mb-4">TIME IS UP!</h2>
              <p className="text-gray-600 mb-8 text-lg">The exam period has concluded. Your responses are being secured and submitted for evaluation.</p>
              <div className="flex items-center justify-center gap-3 text-[#8a5100] font-bold">
                <Activity className="animate-spin" />
                <span>Processing Board Protocol...</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Texture Overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] mix-blend-multiply" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>

      {/* Header */}
      <header className="bg-[#0c112e]/95 backdrop-blur-xl shrink-0 z-50 flex justify-between items-center px-5 py-2 w-full border-b border-[#f1dfd1]/20 shadow-xl">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-[#ffdcbd] hover:opacity-80 transition-opacity flex items-center group">
            <ArrowLeft className="mr-2 group-hover:-translate-x-1 transition-transform" size={16} />
            <span className="font-headline font-bold text-sm hidden sm:inline">Dashboard</span>
          </Link>
        </div>
        
        <div className="flex flex-col items-center justify-center">
          <h1 className="font-headline font-bold text-[#ffdcbd] text-base tracking-tight leading-none">
            {paper?.subject} — Class {paper?.class}
          </h1>
          <p className="text-[9px] text-[#ffdcbd]/60 mt-0.5 font-black uppercase tracking-wider">{profile?.board || 'CBSE'} Protocol</p>
        </div>

        <div className="flex items-center gap-4">
          <div className={cn(
            "flex items-center gap-2 px-3 py-1 rounded-lg transition-all duration-500",
            timeLeft < 600 ? "bg-red-500/20 border border-red-500/50 text-red-100 animate-pulse" : "bg-[#ffdcbd]/10 border border-[#ffdcbd]/20 text-[#ffdcbd]"
          )}>
            <Timer size={14} />
            <span className="font-mono font-bold text-sm tracking-wider">{formatTime(timeLeft)}</span>
          </div>
          <button className="text-[#ffdcbd] hover:opacity-80 transition-opacity">
            <HelpCircle size={18} />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-72 hidden lg:flex flex-col gap-4 p-4 border-r border-[#8a5100]/10 bg-white/40 backdrop-blur-md overflow-y-auto custom-scrollbar">
          <div className="bg-white/80 backdrop-blur-md rounded-xl p-4 border border-[#8a5100]/10 shadow-lg">
            <div className="flex items-center gap-2 mb-3 text-[#8a5100]">
              <Layers size={14} />
              <h3 className="font-headline font-bold text-[9px] uppercase tracking-[0.2em]">Sections</h3>
            </div>
            <div className="space-y-1.5">
              {paper?.sections?.map((s: any, idx: number) => (
                <button 
                  key={`nav-section-${s.id}-${idx}`}
                  onClick={() => setSelectedSection(s.id)}
                  className={cn(
                    "w-full flex items-center justify-between p-2.5 rounded-lg transition-all duration-300 border text-left group",
                    selectedSection === s.id 
                      ? "bg-[#8a5100] border-[#8a5100] text-white shadow-md shadow-[#8a5100]/20" 
                      : "bg-white border-[#8a5100]/10 text-[#544434] hover:border-[#8a5100]/30 hover:bg-[#8a5100]/5"
                  )}
                >
                  <div className="flex-1 min-w-0 mr-2">
                    <div className={cn("text-[8px] font-black font-mono mb-0.5 uppercase", selectedSection === s.id ? "text-white/60" : "text-[#8a5100]/60")}>SEC {s.id}</div>
                    <div className="font-black text-[11px] leading-tight tracking-tight">{s.title}</div>
                  </div>
                  <div className={cn("text-[8px] font-black px-1.5 py-0.5 rounded-md shrink-0", selectedSection === s.id ? "bg-white/20" : "bg-[#8a5100]/10")}>
                    {s.questions?.length} Q
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-md rounded-xl p-4 border border-[#8a5100]/10 shadow-lg">
             <div className="flex items-center gap-2 mb-2.5 text-[#8a5100]">
              <Info size={14} />
              <h3 className="font-headline font-bold text-[9px] uppercase tracking-[0.2em]">Guidelines</h3>
            </div>
            <div className="space-y-2">
               {paper?.sections?.map((s: any, idx: number) => (
                  <div key={s.id || `guideline-${idx}`} className="flex gap-2 text-[11px] leading-relaxed text-[#544434]">
                    <CheckCircle size={12} className="text-[#8a5100] shrink-0 mt-0.5" />
                    <p><span className="font-bold">Sec {s.id}:</span> {s.marksPerQuestion || 1} mark each.</p>
                  </div>
               ))}
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto custom-scrollbar bg-[#fcf8f3]/50">
          <div className="max-w-4xl mx-auto w-full py-8 px-6 lg:px-12 mb-32">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden border border-[#8a5100]/5"
        >
          {/* Paper Texture Filter */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#8a5100]/[0.02] to-transparent pointer-events-none"></div>
          
          {/* CBSE Header Block */}
          <div className="text-center border-b border-[#f1dfd1] pb-8 mb-10 relative">
            <h2 className="font-headline font-black text-xl sm:text-2xl text-[#231a11] tracking-tight mb-1 uppercase">Central Board of Secondary Education</h2>
            <h3 className="font-headline font-bold text-lg text-[#8a5100] mb-4">Sample Question Paper 2024-25</h3>
            
            <div className="flex flex-col sm:flex-row justify-between items-center sm:items-end mt-8 gap-4 text-sm text-[#544434] font-mono border-t border-b border-[#f1dfd1]/50 py-4">
              <div className="text-center sm:text-left">
                <p><span className="opacity-50">Subject:</span> {paper?.subject} (Standard)</p>
                <p><span className="opacity-50">Class:</span> {paper?.class}</p>
              </div>
              <div className="text-center sm:text-right">
                <p><span className="opacity-50">Time Allowed:</span> {paper?.timeAllowed || '3 Hours'}</p>
                <p><span className="opacity-50">Maximum Marks:</span> {totalMarks}</p>
              </div>
            </div>

            {/* General Instructions */}
            <div className="bg-[#fff1e7] p-5 rounded-xl mt-8 text-left border border-[#8a5100]/10">
              <h4 className="font-headline font-bold text-sm text-[#231a11] mb-3 flex items-center gap-2">
                <Info size={16} className="text-[#8a5100]" />
                General Instructions:
              </h4>
              <ul className="list-decimal pl-5 space-y-2 text-sm leading-relaxed text-[#544434]">
               <li key="inst-1">This Question Paper has {paper?.sections?.length || 5} Sections A, B, C, D and E.</li>
                {paper?.sections?.map((s: any, idx: number) => (
                   <li key={`inst-sec-${s.id}-${idx}`}><strong>Section {s.id}</strong> has {s.questions?.length} questions carrying {s.marksPerQuestion || 1} mark each.</li>
                ))}
                <li key="inst-compulsory">All Questions are compulsory.</li>
                <li key="inst-calc">Calculators are prohibited. Please use the rough work area if needed.</li>
              </ul>
            </div>
          </div>

          {/* Questions Render Area */}
          <section className="space-y-12">
            <div className="flex items-center gap-4 mb-6">
              <h3 className="font-headline font-bold text-xl text-[#231a11]">SECTION {currentSection?.id || 'A'}</h3>
              <div className="h-px bg-[#f1dfd1] flex-1"></div>
              <span className="text-xs font-mono font-bold text-[#8a5100] uppercase tracking-widest">
                {currentSection?.title || 'Objective Questions'}
              </span>
            </div>

            <div className="space-y-12">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={selectedSection || 'no-section'}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-12"
                >
                  {currentSection?.questions?.map((q: any, idx: number) => (
                    <div key={`q-container-${selectedSection}-${q.id || idx}`} className="group">
                      <div className="flex gap-4">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 rounded-lg bg-[#8a5100]/5 border border-[#8a5100]/10 flex items-center justify-center font-mono font-bold text-sm text-[#8a5100]">
                            {idx + 1}
                          </div>
                        </div>
                        <div className="flex-1 space-y-5">
                          <p className="text-lg text-[#231a11] font-bold leading-snug tracking-tight">
                            {q.question}
                          </p>

                          {q.type === 'mcq' && q.options ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {q.options.map((opt: string, i: number) => (
                                <button 
                                  key={`opt-${q.id || idx}-${i}`}
                                  onClick={() => handleAnswerChange(q.id || `q-${selectedSection}-${idx}`, opt)}
                                  className={cn(
                                    "flex items-center gap-3 p-3.5 rounded-xl border transition-all text-left group/opt",
                                    answers[q.id || `q-${selectedSection}-${idx}`] === opt 
                                      ? "bg-[#8a5100]/10 border-[#8a5100] text-[#8a5100] shadow-sm" 
                                      : "bg-[#fff8f5] border-[#f1dfd1] hover:border-[#8a5100]/30 hover:bg-white"
                                  )}
                                >
                                  <div className={cn(
                                    "w-6 h-6 rounded-lg border flex items-center justify-center text-[10px] font-bold shrink-0",
                                    answers[q.id || `q-${selectedSection}-${idx}`] === opt 
                                      ? "bg-[#8a5100] border-[#8a5100] text-white" 
                                      : "border-[#f1dfd1] text-[#544434]/40 group-hover/opt:border-[#8a5100]/50"
                                  )}>
                                    {String.fromCharCode(65 + i)}
                                  </div>
                                  <span className="font-medium text-sm">{opt}</span>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <textarea 
                                placeholder={isExamLocked ? "Evaluation in progress..." : "Type your solution here or solve on paper for auxiliary submission..."}
                                value={answers[q.id || `q-${selectedSection}-${idx}`] || ''}
                                onChange={(e) => !isExamLocked && handleAnswerChange(q.id || `q-${selectedSection}-${idx}`, e.target.value)}
                                disabled={isExamLocked}
                                className="w-full min-h-[140px] bg-[#fff1e7]/30 border border-[#f1dfd1] focus:border-[#8a5100]/40 focus:ring-4 focus:ring-[#8a5100]/5 rounded-xl p-5 text-base text-[#231a11] transition-all outline-none resize-none placeholder:text-[#544434]/30 disabled:opacity-50"
                              />
                              <div className="flex items-center gap-2 text-[#8a5100]/40 px-2">
                                 <Edit size={14} />
                                 <span className="text-[10px] font-bold uppercase tracking-widest font-mono">Solution Workspace</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* End Mark */}
          <div className="pt-24 pb-8 flex flex-col items-center gap-4 opacity-20">
             <div className="h-px w-32 bg-[#8a5100]"></div>
             <p className="font-mono text-[10px] font-bold tracking-[0.4em] uppercase">End of Assessment Paper</p>
          </div>
        </motion.div>
      </div>
    </main>
  </div>

  {/* Sticky Bottom Bar */}
  <div className="bg-white/90 backdrop-blur-md border-t border-[#f1dfd1] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] z-40 shrink-0">
        <div className="max-w-4xl mx-auto w-full px-5 py-3 flex justify-between items-center">
          <button className="flex items-center gap-2 text-[#8a5100] hover:bg-[#8a5100]/10 px-5 py-2.5 rounded-lg transition-all border border-[#8a5100]/10 font-headline font-bold text-sm">
            <Download size={18} />
            <span>Download PDF</span>
          </button>
          
          <div className="flex items-center gap-3">
            {/* Attach Sheets Button: Always visible for uploading work, but disabled after early submission if already uploaded */}
            <button 
              onClick={() => setShowSubmitModal(true)}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-lg transition-all font-headline font-bold text-sm border",
                isSubmitted 
                  ? "bg-green-50 text-green-700 border-green-200" 
                  : "bg-[#8a5100]/10 text-[#8a5100] border-[#8a5100]/20 hover:bg-[#8a5100]/20"
              )}
            >
              <CloudUpload size={18} />
              <span>{isSubmitted ? "View Uploaded Sheets" : "Attach Sheets"}</span>
            </button>

            {/* Final Submission Button: Only visible during ACTIVE state */}
            {testState === 'ACTIVE' && (
              <button 
                onClick={handleSubmit}
                disabled={submitLoading}
                className="flex items-center gap-2.5 bg-[#8a5100] hover:bg-[#693c00] text-white px-7 py-2.5 rounded-lg font-headline font-bold text-sm shadow-lg shadow-[#8a5100]/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitLoading ? <Activity className="animate-spin" size={18} /> : <Send size={18} />}
                <span>Submit Test</span>
              </button>
            )}

            {/* Status Indicators */}
            {testState === 'TIME_UP' && (
               <div className="flex items-center gap-2 bg-red-50 text-red-600 px-5 py-2.5 rounded-lg border border-red-100 font-headline font-bold text-sm">
                  <Timer size={18} className="animate-pulse" />
                  <span>Time Expired (Upload Now)</span>
               </div>
            )}

            {testState === 'SUBMITTED' && (
               <div className="flex items-center gap-2 bg-[#8a5100]/5 text-[#8a5100] px-5 py-2.5 rounded-lg border border-[#8a5100]/10 font-headline font-bold text-sm">
                  <CheckCircle size={18} />
                  <span>Exam Finalized</span>
               </div>
            )}
          </div>
        </div>
      </div>

      {/* Submission Modal */}
      <AnimatePresence>
        {showSubmitModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSubmitModal(false)}
              className="absolute inset-0 bg-[#231a11]/60 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl relative shadow-2xl border border-[#8a5100]/10 overflow-hidden"
            >
              <div className="px-8 py-8 border-b border-[#f1dfd1] bg-gradient-to-br from-[#fff1e7] to-white">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="font-headline font-bold text-3xl text-[#231a11]">Submit Answer Sheets</h2>
                    <p className="text-[#544434] mt-2 font-medium">Upload high-fidelity captures of your handwritten solutions.</p>
                  </div>
                  <button 
                    onClick={() => setShowSubmitModal(false)}
                    className="p-2 hover:bg-[#8a5100]/10 rounded-full text-[#544434] transition-all"
                  >
                    <X size={24} />
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-8">
                {/* Upload Zone */}
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={(e) => handleFileSelect(e.target.files)}
                  className="hidden"
                  accept=".pdf,image/jpeg,image/png"
                  multiple
                />
                
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  className={cn(
                    "border-2 border-dashed rounded-2xl transition-all p-12 flex flex-col items-center justify-center text-center cursor-pointer group relative overflow-hidden",
                    isDragging 
                      ? "border-[#8a5100] bg-[#8a5100]/10 scale-[1.02]" 
                      : "border-[#8a5100]/30 bg-[#fff1e7]/30 hover:bg-[#fff1e7]/50",
                    isSubmitted && "opacity-50 cursor-not-allowed pointer-events-none"
                  )}
                >
                  <div className="bg-[#8a5100]/10 p-5 rounded-2xl mb-4 group-hover:bg-[#8a5100]/20 transition-all">
                    <CloudUpload className="text-[#8a5100]" size={40} />
                  </div>
                  <h3 className="font-headline font-bold text-[#231a11] text-xl mb-2">Drag & drop paper scans here</h3>
                  <p className="text-sm text-[#544434] mb-4">or click to browse your digital library</p>
                  <div className="flex items-center gap-3">
                     <span className="px-3 py-1 rounded-md bg-[#8a5100]/5 border border-[#8a5100]/10 text-[10px] font-mono font-bold text-[#8a5100]">PDF</span>
                     <span className="px-3 py-1 rounded-md bg-[#8a5100]/5 border border-[#8a5100]/10 text-[10px] font-mono font-bold text-[#8a5100]">JPEG / PNG</span>
                     <span className="px-3 py-1 rounded-md bg-[#8a5100]/5 border border-[#8a5100]/10 text-[10px] font-mono font-bold text-[#8a5100]">MAX 50MB</span>
                  </div>

                  {isDragging && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute inset-0 bg-[#8a5100]/5 backdrop-blur-[2px] flex items-center justify-center"
                    >
                      <div className="bg-white px-6 py-3 rounded-full shadow-xl border border-[#8a5100]/20 font-bold text-[#8a5100] animate-bounce">
                        Release to Upload
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* File List */}
                <div className="space-y-3">
                  <h4 className="font-headline font-bold text-sm text-[#231a11] flex items-center gap-2">
                    <Layers size={16} /> Selected Artifacts ({uploadedFiles.length})
                  </h4>
                  <div className="max-h-[240px] overflow-y-auto pr-2 custom-scrollbar space-y-3">
                    <AnimatePresence initial={false}>
                      {uploadedFiles.length === 0 ? (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-8 text-center"
                        >
                          <p className="text-gray-400 text-xs font-medium italic">No sheets attached yet.</p>
                        </motion.div>
                      ) : (
                        uploadedFiles.map((fileItem) => (
                          <motion.div 
                            key={fileItem.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="bg-[#fff8f5] rounded-2xl p-4 flex items-center justify-between border border-[#f1dfd1] group/file"
                          >
                            <div className="flex items-center gap-4">
                              <div className={cn(
                                "p-3 rounded-xl",
                                fileItem.file.type === 'application/pdf' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                              )}>
                                {fileItem.file.type === 'application/pdf' ? <FileText size={20} /> : <ImageIcon size={20} />}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-[#231a11] line-clamp-1">{fileItem.file.name}</p>
                                <p className="text-xs font-mono text-[#544434]/50">
                                  {(fileItem.file.size / (1024 * 1024)).toFixed(2)} MB • Ready for Board Analysis
                                </p>
                              </div>
                            </div>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFile(fileItem.id);
                              }}
                              className="p-2 text-[#544434]/30 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </motion.div>
                        ))
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              <div className="px-8 py-6 border-t border-[#f1dfd1] bg-[#fff1e7]/20 flex justify-end gap-4">
                <button 
                  onClick={() => setShowSubmitModal(false)}
                  className="px-8 py-3 rounded-xl font-headline font-bold text-[#544434] hover:bg-[#8a5100]/5 transition-all"
                >
                  Return to Paper
                </button>
                <button 
                  onClick={handleSubmit}
                  disabled={submitLoading || isSubmitted}
                  className="px-10 py-3 rounded-xl font-headline font-bold bg-[#8a5100] text-white hover:bg-[#693c00] transition-all shadow-lg shadow-[#8a5100]/20 disabled:opacity-50"
                >
                  {submitLoading ? "Processing..." : isSubmitted ? "Already Submitted" : "Final Submission"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function QuestionPaper() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#fff8f5] flex items-center justify-center font-body">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-[#8a5100]/10 rounded-2xl rotate-45"></div>
            <div className="absolute inset-0 border-4 border-[#8a5100] border-t-transparent rounded-2xl rotate-45 animate-spin"></div>
          </div>
          <p className="text-[#8a5100] font-headline font-bold text-lg animate-pulse">Initializing Exam Engine...</p>
        </div>
      </div>
    }>
      <QuestionPaperContent />
    </Suspense>
  );
}
