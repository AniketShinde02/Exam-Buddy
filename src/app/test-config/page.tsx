"use client";

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/hooks/useUser';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import Navigation from '@/components/Navigation';

function TestConfigContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const retryChapters = React.useMemo(() => 
    searchParams.get('retry')?.split(',') || [], 
    [searchParams]
  );
  
  const { user, profile, loading: userLoading } = useUser();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [genLoading, setGenLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [subjectsList, setSubjectsList] = useState<any[]>([]);
  const [chaptersList, setChaptersList] = useState<any[]>([]);
  
  // Selection state
  const [selectedSubject, setSelectedSubject] = useState<any>(null);
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [testType, setTestType] = useState('chapterwise');
  const [difficulty, setDifficulty] = useState('Standard');

  // Track if we've already applied the retry selection
  const [retryApplied, setRetryApplied] = useState(false);

  // Previous Year Paper State
  const [isUploading, setIsUploading] = useState(false);
  const [paperAnalysis, setPaperAnalysis] = useState<any>(null);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (!userLoading && user && profile) {
      fetchSubjects();
      // Reset selections if class changes
      setSelectedSubject(null);
      setChaptersList([]);
      setSelectedChapters([]);
      setStep(1);
    }
  }, [user, userLoading, profile?.class_level, router]);

  useEffect(() => {
    if (!retryApplied && chaptersList.length > 0 && retryChapters.length > 0) {
      const idsToSelect = chaptersList
        .filter(c => retryChapters.some(rc => c.chapter_name.toLowerCase().includes(rc.toLowerCase())))
        .map(c => c.id);
      
      if (idsToSelect.length > 0) {
        setSelectedChapters(idsToSelect);
        setStep(2);
        setRetryApplied(true);
      }
    }
  }, [chaptersList, retryChapters, retryApplied]);


  const fetchSubjects = async () => {
    setLoading(true);
    try {
      let level = profile?.class_level ? parseInt(profile.class_level.toString()) : null;
      
      if (!level) {
        setLoading(false);
        return;
      }
      
      const { data, error: subError } = await supabase
        .from('subjects')
        .select('*')
        .eq('class_level', level);
      
      if (subError) throw subError;
      if (data) setSubjectsList(data);
    } catch (err: any) {
      console.error("Fetch Subjects Error:", err);
      setError("Failed to fetch subjects.");
    } finally {
      setLoading(false);
    }
  };

  const fetchChapters = async (subjectId: string) => {
    setLoading(true);
    try {
      const { data, error: chapError } = await supabase
        .from('chapters')
        .select('*')
        .eq('subject_id', subjectId);
      
      if (chapError) throw chapError;
      if (data) setChaptersList(data);
    } catch (err: any) {
      console.error("Fetch Chapters Error:", err);
      setError("Failed to fetch chapters.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubjectSelect = (sub: any) => {
    setSelectedSubject(sub);
    setChaptersList([]);
    setSelectedChapters([]);
    fetchChapters(sub.id);
    setStep(2);
  };

  const toggleChapter = (chapterId: string) => {
    setSelectedChapters(prev => 
      prev.includes(chapterId) 
        ? prev.filter(id => id !== chapterId) 
        : [...prev, chapterId]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

      const { data, error: uploadError } = await supabase.storage
        .from('previous_papers')
        .upload(fileName, file);

      if (uploadError) throw uploadError;
      setUploadedFile(data.path);

      // Analyze paper
      const analysisRes = await fetch('/api/analyze-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: data.path })
      });

      const analysis = await analysisRes.json();
      if (analysis.error) throw new Error(analysis.error);
      setPaperAnalysis(analysis);
    } catch (err: any) {
      setError(err.message || "Failed to process paper.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateTest = async () => {
    if (!selectedSubject) return;
    setGenLoading(true);
    setError(null);

    try {
      // Defensive check: Ensure chapters are available
      if (chaptersList.length === 0 && testType !== 'previous_year') {
        setError("Curriculum data is still loading. Please wait a moment.");
        setGenLoading(false);
        return;
      }

      const chaptersToGen = selectedChapters.length > 0 
        ? chaptersList.filter(c => selectedChapters.includes(c.id)).map(c => c.chapter_name)
        : chaptersList.map(c => c.chapter_name);

      if (chaptersToGen.length === 0 && testType !== 'previous_year') {
        setError("No chapters found for this subject. Please try another subject.");
        setGenLoading(false);
        return;
      }

      // Dynamic Time Calculation Logic (User Requirements)
      let timeLimit = 180;
      const count = selectedChapters.length;
      
      if (testType === 'chapterwise') {
        if (count === 1) {
          timeLimit = 30;
        } else if (count >= 2 && count <= 3) {
          timeLimit = 90; // Scaled for 2-3 chapters
        } else if (count >= 4 && count <= 6) {
          timeLimit = 120;
        } else {
          timeLimit = 180; // Default/Full coverage
        }
      } else {
        // Full Syllabus and Previous Year based always default to 180
        timeLimit = 180;
      }

      console.log(`[Synthesis] Initializing with: Subject=${selectedSubject.name}, Time=${timeLimit}, Chapters=${chaptersToGen.length}`);

      const response = await fetch('/api/generate-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: selectedSubject.name,
          chapters: chaptersToGen,
          timeLimit,
          testType,
          difficulty,
          classLevel: profile?.class_level || 10,
          userId: user?.id,
          paperAnalysis: testType === 'previous_year' ? paperAnalysis : null
        })
      });

      const paperData = await response.json();
      if (paperData.error) throw new Error(paperData.error);

      const { data: session, error: sessionError } = await supabase
        .from('test_sessions')
        .insert([{
          user_id: user?.id,
          subject_id: selectedSubject.id,
          test_type: testType,
          difficulty: difficulty,
          generated_paper: paperData,
          status: 'pending'
        }])
        .select()
        .single();

      if (sessionError) throw sessionError;

      router.push(`/test?session=${session.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to generate test paper. Please try again.");
    } finally {
      setGenLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('fake_user_id');
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  return (
    <div className="flex h-screen bg-[#fff8f5] text-on-surface selection:bg-primary/10 selection:text-primary overflow-hidden font-['Plus_Jakarta_Sans']">
      <Navigation />

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col lg:pl-80 w-full min-h-0 relative h-full overflow-hidden">

        {/* Main Interface Content */}
        <div className="flex-1 flex overflow-hidden">
          {(userLoading || loading) && step === 1 ? (
             <div className="flex-1 flex items-center justify-center bg-[#fff8f5]">
               <div className="text-center space-y-6">
                 <div className="w-20 h-20 border-4 border-[#8a5100]/20 border-t-[#8a5100] rounded-full animate-spin mx-auto"></div>
                 <p className="text-[10px] font-black text-[#8a5100] uppercase tracking-[0.4em]">Synchronizing Curriculum</p>
               </div>
             </div>
          ) : (
          <main className="flex-1 overflow-y-auto p-6 lg:p-10 custom-scrollbar relative z-10">
            <div className="max-w-5xl mx-auto space-y-8">
              {/* Header Section */}
              <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                <div className="space-y-2">
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-primary/5 border border-primary/10 w-fit"
                  >
                    <span className="material-symbols-outlined text-[14px] text-primary">verified_user</span>
                    <span className="text-[9px] font-bold font-headline text-primary uppercase tracking-[0.2em]">Synthesis Protocol Active</span>
                  </motion.div>
                  <h1 className="text-3xl lg:text-5xl font-bold text-on-surface tracking-tighter font-headline leading-tight">
                    Configure <span className="text-primary">Synthesis</span>
                  </h1>
                  <p className="text-on-surface/50 text-base font-medium max-w-xl font-body leading-relaxed">
                    Select your assessment parameters and let AI curate your bespoke examination paper.
                  </p>
                </div>
                
                <div className="flex items-center gap-4 bg-white/60 backdrop-blur-md p-2.5 rounded-3xl border border-primary/5 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary border border-primary/10">
                     <span className="material-symbols-outlined text-[28px]">account_circle</span>
                  </div>
                  <div className="pr-4">
                     <p className="text-[9px] font-bold font-headline text-primary/40 uppercase tracking-widest leading-none">Scholar Account</p>
                     <p className="font-headline font-black text-sm text-on-surface tracking-tight mt-1">{profile?.full_name || 'Academic Scholar'}</p>
                  </div>
                </div>
              </header>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-8 p-5 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center text-red-600">
                    <span className="material-symbols-outlined text-xl">error</span>
                  </div>
                  <p className="text-sm font-bold text-red-900">{error}</p>
                </motion.div>
              )}

            {/* Stepper Content */}
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-10"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-[#8a5100]/5 flex items-center justify-center text-[#8a5100]">
                        <span className="material-symbols-outlined text-4xl">subject</span>
                      </div>
                      <div>
                        <h2 className="text-2xl font-black tracking-tight">Step 1: Subject Analysis</h2>
                        <p className="text-[10px] font-black text-[#8a5100]/60 uppercase tracking-widest">Select Academic Discipline</p>
                      </div>
                    </div>
                    <div className="px-6 py-2 rounded-full bg-[#8a5100]/5 border border-[#8a5100]/10 text-[10px] font-black text-[#8a5100] uppercase tracking-widest">
                      1 of 3
                    </div>
                  </div>

                  {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                        <div key={i} className="h-40 rounded-2xl bg-white/60 animate-pulse border border-[#8a5100]/5 shadow-sm relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {subjectsList.map((sub) => (
                        <button 
                          key={sub.id}
                          onClick={() => handleSubjectSelect(sub)}
                          className={cn(
                            "group relative p-5 rounded-2xl text-left transition-all duration-500 border-2 overflow-hidden",
                            selectedSubject?.id === sub.id 
                              ? "bg-white border-[#8a5100] shadow-xl shadow-[#8a5100]/5 -translate-y-1" 
                              : "bg-white/50 border-transparent hover:border-[#8a5100]/20 hover:bg-white hover:-translate-y-0.5 shadow-sm"
                          )}
                        >
                          <div className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all duration-500",
                            selectedSubject?.id === sub.id ? "bg-[#8a5100] text-white rotate-3 shadow-lg shadow-[#8a5100]/20" : "bg-[#8a5100]/5 text-[#8a5100] group-hover:rotate-3"
                          )}>
                            <span className="material-symbols-outlined text-2xl">
                              {sub.name.toLowerCase().includes('math') ? 'calculate' : sub.name.toLowerCase().includes('science') ? 'science' : 'menu_book'}
                            </span>
                          </div>
                          <h4 className={cn("text-xl font-black mb-1.5 tracking-tight", selectedSubject?.id === sub.id ? "text-[#8a5100]" : "text-[#1f1b16]")}>
                            {sub.name}
                          </h4>
                          <p className="font-['Manrope'] text-[10px] font-bold text-[#1f1b16]/40 uppercase tracking-widest leading-relaxed">
                            {sub.description || `Comprehensive ${sub.name} assessment.`}
                          </p>
                          {selectedSubject?.id === sub.id && (
                            <div className="absolute top-6 right-6 text-[#8a5100]">
                              <span className="material-symbols-outlined text-xl font-black">check_circle</span>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : step === 2 ? (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-10"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-[#8a5100]/5 flex items-center justify-center text-[#8a5100]">
                        <span className="material-symbols-outlined text-4xl">layers</span>
                      </div>
                      <div>
                        <h2 className="text-2xl font-black tracking-tight">Step 2: Define Scope</h2>
                        <p className="text-[10px] font-black text-[#8a5100]/60 uppercase tracking-widest">Map Curriculum Chapters</p>
                      </div>
                    </div>
                    <div className="px-6 py-2 rounded-full bg-[#8a5100]/5 border border-[#8a5100]/10 text-[10px] font-black text-[#8a5100] uppercase tracking-widest">
                      2 of 3
                    </div>
                  </div>

                  <div className="flex gap-3 p-2.5 bg-[#f1dfd1]/30 rounded-[2.5rem] w-fit mb-12 border border-[#8a5100]/5">
                    <button 
                      onClick={() => setTestType('chapterwise')}
                      className={cn(
                        "py-4 px-10 rounded-[2rem] text-xs font-black uppercase tracking-[0.2em] transition-all",
                        testType === 'chapterwise' ? "bg-white text-[#8a5100] shadow-xl shadow-[#8a5100]/10" : "text-[#1f1b16]/40 hover:text-[#1f1b16]"
                      )}
                    >Chapterwise</button>
                    <button 
                      onClick={() => setTestType('full_syllabus')}
                      className={cn(
                        "py-4 px-10 rounded-[2rem] text-xs font-black uppercase tracking-[0.2em] transition-all",
                        testType === 'full_syllabus' ? "bg-white text-[#8a5100] shadow-xl shadow-[#8a5100]/10" : "text-[#1f1b16]/40 hover:text-[#1f1b16]"
                      )}
                    >Full Syllabus</button>
                    <button 
                      onClick={() => setTestType('previous_year')}
                      className={cn(
                        "py-4 px-10 rounded-[2rem] text-xs font-black uppercase tracking-[0.2em] transition-all",
                        testType === 'previous_year' ? "bg-white text-[#8a5100] shadow-xl shadow-[#8a5100]/10" : "text-[#1f1b16]/40 hover:text-[#1f1b16]"
                      )}
                    >Previous Year Based</button>
                  </div>

                  {testType === 'chapterwise' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar p-1">
                      {chaptersList.map(chap => (
                        <div 
                          key={chap.id}
                          onClick={() => toggleChapter(chap.id)}
                          className={cn(
                            "group p-5 rounded-2xl flex justify-between items-center cursor-pointer transition-all duration-300 border-2",
                            selectedChapters.includes(chap.id) 
                              ? "bg-white border-[#8a5100] shadow-lg shadow-[#8a5100]/5" 
                              : "bg-white/40 border-transparent hover:border-[#8a5100]/20 hover:bg-white shadow-sm"
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 border shadow-inner",
                              selectedChapters.includes(chap.id) ? "bg-[#8a5100] border-[#8a5100] text-white" : "bg-white border-[#8a5100]/10"
                            )}>
                              {selectedChapters.includes(chap.id) && <span className="material-symbols-outlined text-sm font-black">check</span>}
                            </div>
                            <div className="flex flex-col">
                              <span className={cn("text-sm font-black tracking-tight", selectedChapters.includes(chap.id) ? "text-[#1f1b16]" : "text-[#1f1b16]/60")}>
                                {chap.chapter_name}
                              </span>
                              <span className="text-[9px] font-black text-[#8a5100]/40 uppercase tracking-widest mt-0.5">Chapter {chap.chapter_number || '0'}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : testType === 'full_syllabus' ? (
                    <div className="py-20 text-center bg-white/40 rounded-[4rem] border-4 border-dashed border-[#8a5100]/10 backdrop-blur-sm relative overflow-hidden group">
                      <div className="absolute inset-0 bg-[#8a5100]/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center mx-auto mb-10 shadow-2xl shadow-[#8a5100]/5 relative z-10">
                        <span className="material-symbols-outlined text-5xl text-[#8a5100]">all_inclusive</span>
                      </div>
                      <h4 className="text-3xl font-black text-[#1f1b16] mb-4 tracking-tighter relative z-10">Full Coverage Mode</h4>
                      <p className="font-['Manrope'] text-[#1f1b16]/50 max-w-sm mx-auto text-base font-bold leading-relaxed relative z-10">
                        AI will synthesize a comprehensive paper covering all curriculum chapters following board blueprints.
                      </p>
                    </div>
                  ) : (
                    <div className="py-16 px-10 bg-white/40 rounded-[4rem] border-4 border-dashed border-[#8a5100]/10 backdrop-blur-sm relative overflow-hidden">
                      {!paperAnalysis ? (
                        <label className="block w-full cursor-pointer group/upload">
                          <div className="text-center space-y-8 relative z-10">
                            <input 
                              type="file" 
                              accept=".pdf" 
                              className="hidden" 
                              onChange={handleFileUpload} 
                              disabled={isUploading} 
                            />
                            <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mx-auto shadow-xl text-[#8a5100] group-hover/upload:scale-110 transition-transform">
                              <span className="material-symbols-outlined text-4xl">{isUploading ? 'sync' : 'upload_file'}</span>
                            </div>
                            <div>
                              <h4 className="text-2xl font-black tracking-tighter mb-2">Upload Reference Paper</h4>
                              <p className="text-sm font-bold text-[#1f1b16]/40 max-w-xs mx-auto">Click anywhere to select or drop a Previous Year PDF for AI synthesis mapping.</p>
                            </div>
                            <div className="inline-block px-10 py-4 bg-[#8a5100] text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-[#8a5100]/20 group-hover/upload:bg-[#1f1b16] transition-colors">
                              {isUploading ? 'Analyzing Report...' : 'Select Artifact'}
                            </div>
                          </div>
                        </label>
                      ) : (
                        <div className="space-y-8 relative z-10">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center shadow-sm">
                                <span className="material-symbols-outlined">check_circle</span>
                              </div>
                              <div>
                                <h4 className="font-black text-xl tracking-tight">Analysis Complete</h4>
                                <p className="text-[10px] font-black text-green-600 uppercase tracking-widest">Ready for Synthesis</p>
                              </div>
                            </div>
                            <button onClick={() => setPaperAnalysis(null)} className="text-[10px] font-black text-[#8a5100] uppercase tracking-widest hover:underline">Change File</button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white/60 p-5 rounded-3xl border border-[#8a5100]/5">
                              <p className="text-[10px] font-black opacity-30 uppercase tracking-widest mb-1">Subject</p>
                              <p className="font-black text-sm">{paperAnalysis.subject}</p>
                            </div>
                            <div className="bg-white/60 p-5 rounded-3xl border border-[#8a5100]/5">
                              <p className="text-[10px] font-black opacity-30 uppercase tracking-widest mb-1">Year</p>
                              <p className="font-black text-sm">{paperAnalysis.examYear}</p>
                            </div>
                          </div>

                          <div className="bg-white/60 p-6 rounded-3xl border border-[#8a5100]/5">
                            <p className="text-[10px] font-black opacity-30 uppercase tracking-widest mb-3">Detected Topics</p>
                            <div className="flex flex-wrap gap-2">
                              {paperAnalysis.keyTopics?.map((t: string) => (
                                <span key={t} className="px-3 py-1 rounded-full bg-[#8a5100]/5 text-[#8a5100] text-[10px] font-bold">{t}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-6 mt-16">
                    <button onClick={() => setStep(1)} className="px-10 py-5 border-2 border-[#8a5100]/10 rounded-2xl font-black uppercase tracking-widest text-[#1f1b16]/40 hover:text-[#8a5100] hover:border-[#8a5100]/30 transition-all">Back</button>
                    <button 
                      onClick={() => setStep(3)}
                      disabled={testType === 'chapterwise' && selectedChapters.length === 0}
                      className={cn(
                        "flex-1 flex items-center justify-center gap-4 px-10 py-5 rounded-2xl font-black uppercase tracking-widest transition-all shadow-2xl",
                        testType === 'full_syllabus' || selectedChapters.length > 0
                          ? "bg-[#1f1b16] text-white hover:bg-[#8a5100] shadow-[#1f1b16]/20"
                          : "bg-[#1f1b16]/5 text-[#1f1b16]/20 cursor-not-allowed shadow-none"
                      )}
                    >
                      Define Parameters <span className="material-symbols-outlined text-2xl">arrow_forward</span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-10"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-[#8a5100]/5 flex items-center justify-center text-[#8a5100]">
                        <span className="material-symbols-outlined text-4xl">tune</span>
                      </div>
                      <div>
                        <h2 className="text-2xl font-black tracking-tight">Step 3: AI Parameters</h2>
                        <p className="text-[10px] font-black text-[#8a5100]/60 uppercase tracking-widest">Configure Synthesis Logic</p>
                      </div>
                    </div>
                    <div className="px-6 py-2 rounded-full bg-[#8a5100]/5 border border-[#8a5100]/10 text-[10px] font-black text-[#8a5100] uppercase tracking-widest">
                      3 of 3
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {['Standard', 'Moderate', 'Elite'].map((level) => (
                      <button 
                        key={level} 
                        onClick={() => setDifficulty(level)}
                        className={cn(
                          "group p-6 rounded-2xl text-left transition-all duration-500 border-2 relative overflow-hidden",
                          difficulty === level 
                            ? "bg-white border-[#8a5100] shadow-xl shadow-[#8a5100]/5 -translate-y-1" 
                            : "bg-white/40 border-transparent hover:border-[#8a5100]/20 hover:bg-white hover:-translate-y-0.5 shadow-sm"
                        )}
                      >
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center mb-6 transition-all duration-500 shadow-inner",
                          difficulty === level ? "bg-[#8a5100] text-white shadow-lg shadow-[#8a5100]/20" : "bg-[#8a5100]/5 text-[#8a5100]"
                        )}>
                          <span className="material-symbols-outlined text-2xl">
                            {level === 'Standard' ? 'signal_cellular_1_bar' : level === 'Moderate' ? 'signal_cellular_3_bar' : 'signal_cellular_4_bar'}
                          </span>
                        </div>
                        <h4 className={cn("text-lg font-black mb-1.5 tracking-tight", difficulty === level ? "text-[#8a5100]" : "text-[#1f1b16]")}>{level}</h4>
                        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1f1b16]/30">
                          {level === 'Standard' ? 'Board Accuracy' : level === 'Moderate' ? 'High Challenge' : 'Elite Simulation'}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-6 mt-16">
                    <button onClick={() => setStep(2)} className="px-10 py-5 border-2 border-[#8a5100]/10 rounded-2xl font-black uppercase tracking-widest text-[#1f1b16]/40 hover:text-[#8a5100] hover:border-[#8a5100]/30 transition-all">Back</button>
                    <div className="flex-1 p-8 rounded-3xl bg-[#8a5100]/5 border border-[#8a5100]/10 flex items-center justify-center gap-4">
                      <span className="material-symbols-outlined text-[#8a5100] animate-pulse">verified</span>
                      <div>
                        <p className="text-[10px] font-black text-[#8a5100] uppercase tracking-[0.3em]">AI Synthesis Ready</p>
                        <p className="text-sm font-bold text-[#1f1b16]/60">Review your report on the right to proceed.</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
        )}

          {/* Right Report Panel */}
          <aside className="w-80 flex-shrink-0 bg-white/70 backdrop-blur-2xl border-l border-[#8a5100]/10 p-6 flex flex-col z-30 shadow-2xl h-full overflow-y-auto custom-scrollbar">
            <div className="flex items-center gap-3 mb-8">
          <div className="w-1.5 h-8 bg-[#8a5100] rounded-full"></div>
          <h3 className="text-xl font-black text-[#1f1b16] tracking-tight">Report Status</h3>
        </div>

        <div className="space-y-4 flex-1">
          <div className="p-4 rounded-2xl bg-[#f1dfd1]/20 border border-[#8a5100]/5 group hover:bg-[#f1dfd1]/30 transition-colors">
            <p className="text-[9px] font-black text-[#8a5100] uppercase tracking-[0.3em] mb-2">Discipline</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#8a5100] shadow-md shadow-[#8a5100]/5">
                <span className="material-symbols-outlined text-xl">
                  {selectedSubject?.name?.toLowerCase().includes('math') ? 'calculate' : selectedSubject?.name?.toLowerCase().includes('science') ? 'science' : 'auto_stories'}
                </span>
              </div>
              <p className="font-black text-lg text-[#1f1b16] tracking-tight">{selectedSubject?.name || 'Unselected'}</p>
            </div>
          </div>
          
          <div className="p-4 rounded-2xl bg-[#f1dfd1]/20 border border-[#8a5100]/5 group hover:bg-[#f1dfd1]/30 transition-colors">
            <p className="text-[9px] font-black text-[#8a5100] uppercase tracking-[0.3em] mb-2">Synthesis Mode</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#8a5100] shadow-md shadow-[#8a5100]/5">
                <span className="material-symbols-outlined text-xl">architecture</span>
              </div>
              <p className="font-black text-lg text-[#1f1b16] tracking-tight capitalize">{testType.replace('_', ' ')}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#f1dfd1]/20 border border-[#8a5100]/5 group hover:bg-[#f1dfd1]/30 transition-colors">
            <p className="text-[9px] font-black text-[#8a5100] uppercase tracking-[0.3em] mb-2">Difficulty Level</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#8a5100] shadow-md shadow-[#8a5100]/5">
                <span className="material-symbols-outlined text-xl">psychology</span>
              </div>
              <p className="font-black text-lg text-[#1f1b16] tracking-tight">{difficulty}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#f1dfd1]/10 border border-[#8a5100]/5">
              <p className="text-[9px] font-black text-[#8a5100]/40 uppercase tracking-widest mb-1.5">Scope</p>
              <p className="font-black text-[#1f1b16] text-xs">
                {testType === 'full_syllabus' ? 'Full Syllabus' : `${selectedChapters.length} Selected`}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#f1dfd1]/10 border border-[#8a5100]/5">
              <p className="text-[9px] font-black text-[#8a5100]/40 uppercase tracking-widest mb-1.5">Estim. Time</p>
              <p className="font-black text-[#1f1b16] text-xs">
                {testType === 'chapterwise' 
                  ? (selectedChapters.length === 1 ? 30 : selectedChapters.length <= 3 && selectedChapters.length > 0 ? 90 : selectedChapters.length <= 6 && selectedChapters.length > 0 ? 120 : 180) 
                  : '180'} min
              </p>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-8">
          <button 
            onClick={handleGenerateTest}
            disabled={!selectedSubject || (testType === 'chapterwise' && selectedChapters.length === 0) || (testType === 'previous_year' && !paperAnalysis) || genLoading}
            className={cn(
              "group w-full py-6 rounded-2xl font-black text-lg transition-all duration-700 overflow-hidden relative shadow-xl shadow-[#8a5100]/20",
              selectedSubject && (selectedChapters.length > 0 || testType === 'full_syllabus' || (testType === 'previous_year' && paperAnalysis)) && !genLoading
                ? "bg-[#8a5100] text-white hover:scale-[1.02] active:scale-[0.98]" 
                : "bg-[#1f1b16]/5 text-[#1f1b16]/10 cursor-not-allowed grayscale"
            )}
          >
            <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-700"></div>
            <div className="relative flex flex-col items-center gap-0.5">
              {genLoading ? (
                <span className="material-symbols-outlined animate-spin text-3xl">sync</span>
              ) : (
                <>
                  <span>Start Test</span>
                  <span className="text-[9px] font-black uppercase tracking-[0.4em] opacity-40">Initialize AI Core</span>
                </>
              )}
            </div>
          </button>
          
          <div className="mt-6 flex items-center justify-center gap-2.5 opacity-20 group cursor-help">
            <span className="material-symbols-outlined text-base">verified_user</span>
            <p className="text-[9px] font-black uppercase tracking-[0.2em]">Secure AI Protocol V4.2</p>
          </div>
        </div>
      </aside>
          </div>
        </div>

      {/* Synthesis Loading Overlay */}
      <AnimatePresence>
        {genLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#fcf8f3]/95 backdrop-blur-3xl"
          >
            <div className="max-w-lg w-full p-12 text-center relative">
              {/* Decorative background elements */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#8a5100]/5 rounded-full blur-[120px] -z-10 animate-pulse"></div>
              
              <div className="relative w-64 h-64 mx-auto mb-16">
                {/* Outer spinning ring */}
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-[3px] border-dashed border-[#8a5100]/20 rounded-[4.5rem] rotate-45"
                ></motion.div>
                
                {/* Middle spinning ring */}
                <motion.div 
                  animate={{ rotate: -360 }}
                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-4 border-2 border-[#8a5100]/10 rounded-[3.5rem] rotate-12"
                ></motion.div>

                {/* Core animated shape */}
                <div className="absolute inset-8 border-[5px] border-[#8a5100]/5 rounded-[3rem] rotate-45 flex items-center justify-center overflow-hidden">
                   <motion.div 
                    animate={{ 
                      scale: [1, 1.1, 1],
                      rotate: [45, 55, 45]
                    }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className="w-full h-full bg-[#8a5100]/5 flex items-center justify-center relative"
                   >
                     {/* Internal glow */}
                     <div className="absolute inset-0 bg-gradient-to-tr from-[#8a5100]/20 to-transparent"></div>
                     <span className="material-symbols-outlined text-7xl text-[#8a5100] z-10 drop-shadow-2xl">auto_awesome</span>
                   </motion.div>
                </div>

                {/* Floating "Node" icon */}
                <motion.div 
                  animate={{ 
                    y: [0, -15, 0],
                    x: [0, 5, 0]
                  }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                  className="absolute -top-4 -right-4 w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-[#8a5100] shadow-xl border border-[#8a5100]/10 z-20"
                >
                  <span className="material-symbols-outlined text-2xl">psychology</span>
                </motion.div>

                {/* Progress Ring Overlay */}
                <svg className="absolute inset-0 w-full h-full -rotate-90 transform" viewBox="0 0 256 256">
                  <motion.circle
                    cx="128"
                    cy="128"
                    r="120"
                    fill="none"
                    stroke="#8a5100"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: "0 754" }}
                    animate={{ strokeDasharray: "565 754" }}
                    transition={{ duration: 2, ease: "easeInOut" }}
                    className="opacity-40"
                  />
                </svg>
              </div>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h3 className="text-6xl font-black text-[#1f1b16] tracking-tighter mb-4 leading-none">Paper Synthesis</h3>
                <p className="font-['Manrope'] text-lg text-[#1f1b16]/40 font-bold mb-16 leading-relaxed max-w-sm mx-auto">
                  Curating <span className="text-[#8a5100] font-black">{selectedSubject?.name}</span> questions using neural weightage patterns...
                </p>
                
                <div className="max-w-md mx-auto space-y-6">
                  <div className="relative h-4 w-full bg-[#8a5100]/5 rounded-full overflow-hidden border border-[#8a5100]/10 p-1">
                    <motion.div 
                      initial={{ width: "0%" }}
                      animate={{ width: "75%" }}
                      className="h-full bg-gradient-to-r from-[#8a5100] to-[#c17b16] rounded-full shadow-[0_0_15px_rgba(138,81,0,0.4)]"
                    ></motion.div>
                  </div>
                  <div className="flex justify-between items-center px-2">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-[#8a5100] animate-ping"></div>
                      <p className="text-[10px] font-black text-[#8a5100] uppercase tracking-[0.4em]">Neural Mapping</p>
                    </div>
                    <p className="font-['JetBrains_Mono'] text-sm font-black text-[#8a5100] bg-[#8a5100]/10 px-3 py-1 rounded-lg">75%</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(138, 81, 0, 0.02);
          border-radius: 20px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(138, 81, 0, 0.1);
          border-radius: 20px;
          border: 2px solid #fcf8f3;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(138, 81, 0, 0.2);
        }
        @keyframes shimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>
    </div>
  );
}


export default function TestConfigure() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#fcf8f3] flex items-center justify-center">
        <div className="relative w-24 h-24">
          <div className="absolute inset-0 border-4 border-[#8a5100]/10 rounded-[2rem] rotate-45"></div>
          <div className="absolute inset-0 border-4 border-[#8a5100] border-t-transparent rounded-[2rem] rotate-45 animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center text-[#8a5100]">
            <span className="material-symbols-outlined text-4xl animate-pulse">auto_awesome</span>
          </div>
        </div>
      </div>
    }>
      <TestConfigContent />
    </Suspense>
  );
}
