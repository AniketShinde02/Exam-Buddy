"use client";

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/hooks/useUser';
import { cn } from '@/lib/utils';

// --- Sub-components ---

function ResultStatCard({ icon, label, value, sub }: { icon: string, label: string, value: string, sub: string }) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-surface-container-highest/40 backdrop-blur-md p-6 lg:p-8 rounded-[2.5rem] border border-primary/5 space-y-4 hover:border-primary/20 transition-all shadow-sm hover:shadow-xl hover:shadow-primary/5 group"
    >
       <div className="flex items-center gap-3 text-primary">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all duration-500 shadow-sm">
            <span className="material-symbols-outlined text-[24px]">{icon}</span>
          </div>
          <span className="text-[10px] font-bold font-headline uppercase tracking-[0.25em] opacity-50">{label}</span>
       </div>
       <div className="space-y-1">
         <h4 className="text-4xl lg:text-5xl font-bold text-on-surface tracking-tighter font-headline leading-none">{value}</h4>
         <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.2em] opacity-40">{sub}</p>
       </div>
    </motion.div>
  );
}

function AnalysisDisclosure({ idx, status, label, marks, feedback }: { idx: number, status: 'correct' | 'incorrect' | 'partial', label: string, marks: string, feedback: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const statusConfig = {
    correct: { icon: 'check_circle', label: 'OPTIMAL', color: 'text-green-600', bg: 'bg-green-50/50', border: 'border-green-100' },
    incorrect: { icon: 'cancel', label: 'CRITICAL', color: 'text-red-600', bg: 'bg-red-50/50', border: 'border-red-100' },
    partial: { icon: 'error', label: 'PARTIAL', color: 'text-amber-600', bg: 'bg-amber-50/50', border: 'border-amber-100' }
  };
  const config = statusConfig[status];

  return (
    <div className={cn(
      "rounded-[2.5rem] border transition-all duration-500 overflow-hidden group shadow-sm",
      isOpen ? "bg-white border-primary/20 shadow-2xl shadow-primary/5" : "bg-white/40 border-primary/5 hover:border-primary/10 hover:bg-white"
    )}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-6 lg:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 text-left"
      >
        <div className="flex items-center gap-6 lg:gap-10">
           <span className="text-5xl lg:text-6xl font-bold text-primary/5 group-hover:text-primary/10 transition-colors shrink-0 font-headline tabular-nums">{idx.toString().padStart(2, '0')}</span>
           <div className="space-y-3">
              <p className="text-xl font-bold group-hover:text-primary transition-colors leading-tight tracking-tight font-headline">{label}</p>
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-bold font-headline text-on-surface/30 uppercase tracking-[0.25em]">{marks} SCORE</span>
                <div className="h-1 w-1 bg-primary/20 rounded-full"></div>
                <span className="text-[10px] font-bold font-headline text-on-surface/30 uppercase tracking-[0.25em]">SYNTHETIC ANALYSIS</span>
              </div>
           </div>
        </div>
        
        <div className="flex items-center gap-4 lg:gap-6 ml-auto md:ml-0">
          <div className={cn("px-5 py-2 rounded-full flex items-center gap-2 border backdrop-blur-sm", config.bg, config.border)}>
             <span className={cn("material-symbols-outlined text-[16px]", config.color)}>{config.icon}</span>
             <span className={cn("text-[10px] font-bold tracking-[0.2em] font-headline", config.color)}>{config.label}</span>
          </div>
          <motion.div 
            animate={{ rotate: isOpen ? 180 : 0 }}
            className={cn("w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center text-primary transition-all duration-300", isOpen && "bg-primary text-white shadow-lg shadow-primary/20")}
          >
            <span className="material-symbols-outlined text-[24px]">expand_more</span>
          </motion.div>
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] as const }}
          >
            <div className="px-10 lg:px-16 pb-12 lg:pb-16">
               <div className="h-px bg-primary/10 mb-10 lg:mb-12"></div>
               <div className="space-y-8 max-w-4xl">
                  <div className="flex gap-8">
                     <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary shrink-0 border border-primary/10 shadow-sm">
                       <span className="material-symbols-outlined text-[28px]">psychology</span>
                     </div>
                     <div className="space-y-5">
                       <p className="text-[10px] font-bold text-primary/60 uppercase tracking-[0.3em] font-headline">Neural Evaluation Response</p>
                       <p className="text-on-surface/80 leading-relaxed text-xl font-medium font-body">{feedback}</p>
                     </div>
                  </div>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MasteryMeter({ title, percentage }: { title: string, percentage: number }) {
  const isWeak = percentage < 50;
  const isModerate = percentage >= 50 && percentage < 80;
  
  const colorClass = isWeak ? "text-red-600" : isModerate ? "text-amber-600" : "text-primary";
  const barClass = isWeak ? "bg-red-500 shadow-red-500/20" : isModerate ? "bg-amber-500 shadow-amber-500/20" : "bg-primary shadow-primary/20";
  const bgClass = isWeak ? "bg-red-50/40" : isModerate ? "bg-amber-50/40" : "bg-primary/5";

  return (
     <motion.div 
       whileHover={{ scale: 1.02, y: -2 }}
       className={cn("p-6 rounded-[2rem] border border-primary/5 space-y-4 group transition-all hover:bg-white shadow-sm hover:shadow-xl hover:shadow-primary/5", bgClass)}
     >
        <div className="flex items-center justify-between gap-4">
           <h5 className="font-bold text-sm tracking-tight truncate group-hover:text-primary transition-colors font-headline uppercase opacity-70">{title}</h5>
           <div className={cn("flex items-center gap-1.5 font-headline font-bold shrink-0", colorClass)}>
              <span className="text-sm tracking-tighter tabular-nums">{percentage}%</span>
           </div>
        </div>
        <div className="h-2.5 w-full bg-primary/5 rounded-full overflow-hidden p-[2px] border border-primary/10">
           <motion.div 
             initial={{ width: 0 }}
             animate={{ width: `${percentage}%` }}
             transition={{ duration: 1.8, ease: [0.34, 1.56, 0.64, 1] as const }}
             className={cn("h-full rounded-full shadow-lg", barClass)} 
           />
        </div>
     </motion.div>
  );
}

function SidebarLink({ href, icon, label, active = false }: { href: string, icon: string, label: string, active?: boolean }) {
  return (
    <Link 
      href={href} 
      className={cn(
        "flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 group relative",
        active 
          ? "bg-white text-primary shadow-xl shadow-primary/5 font-bold border border-primary/10" 
          : "text-on-surface/40 hover:text-primary hover:bg-white/60"
      )}
    >
      {active && <motion.div layoutId="sidebar-active" className="absolute left-2 w-1.5 h-7 bg-primary rounded-full shadow-glow" />}
      <div className={cn(
        "w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-300 shadow-sm",
        active ? "bg-primary/5" : "group-hover:bg-primary/5"
      )}>
        <span className={cn("material-symbols-outlined text-[20px]", active && "font-bold")}>{icon}</span>
      </div>
      <span className="text-sm tracking-tight font-bold font-headline">{label}</span>
    </Link>
  );
}

// --- Main Page Content ---

function EvaluationResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const evaluationId = searchParams.get('id');
  
  const { user, profile, loading: userLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (evaluationId) fetchEvaluation();
  }, [evaluationId, user, userLoading, router]);

  const fetchEvaluation = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('evaluations')
        .select('*, test_sessions(generated_paper, subject_id, subjects(name))')
        .eq('id', evaluationId)
        .single();

      if (data) {
        setEvaluation(data);
      }
    } catch (err) {
      console.error("Error fetching evaluation:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('fake_user_id');
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  if (loading || userLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/parchment.png')] pointer-events-none"></div>
        <div className="flex flex-col items-center gap-12 relative z-10">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="relative w-32 h-32"
          >
            <div className="absolute inset-0 border-[6px] border-primary/5 rounded-[3rem] rotate-45"></div>
            <div className="absolute inset-0 border-[6px] border-primary border-t-transparent rounded-[3rem] rotate-45 shadow-2xl shadow-primary/20"></div>
            <div className="absolute inset-0 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[40px] animate-pulse" style={{ fontVariationSettings: '"FILL" 1' }}>monitoring</span>
            </div>
          </motion.div>
          <div className="space-y-3 text-center">
            <h3 className="text-2xl font-bold text-primary font-headline italic tracking-tight">Accessing Performance Archive</h3>
            <p className="text-on-surface/40 text-xs font-bold uppercase tracking-[0.4em] font-headline">Synthesizing Neural Evaluation...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!evaluation) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/parchment.png')] pointer-events-none"></div>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-10 max-w-lg relative z-10"
        >
           <div className="w-28 h-28 rounded-[3rem] bg-error-container/50 backdrop-blur-xl flex items-center justify-center mx-auto text-error shadow-2xl shadow-error-container/20 border-2 border-error/10">
             <span className="material-symbols-outlined text-[56px]" style={{ fontVariationSettings: '"FILL" 1' }}>warning</span>
           </div>
           <div className="space-y-4">
             <h1 className="text-5xl font-bold text-on-surface tracking-tighter font-headline">Archive Inaccessible</h1>
             <p className="text-on-surface/50 leading-relaxed text-xl font-medium font-body">The requested performance dossier could not be retrieved from the cognitive vault. It may have been relocated or purged.</p>
           </div>
           <Link href="/dashboard" className="inline-flex h-20 items-center px-12 bg-primary text-white rounded-3xl font-bold font-headline shadow-2xl shadow-primary/30 hover:scale-105 hover:shadow-primary/40 active:scale-95 transition-all gap-3">
             <span className="material-symbols-outlined">arrow_back</span>
             Return to Workspace
           </Link>
        </motion.div>
      </div>
    );
  }

  const { 
    obtained_marks: score, 
    total_marks: max_score, 
    percentage, 
    question_feedback: feedback_json, 
    test_sessions 
  } = evaluation;
  
  const concepts_analysis = feedback_json?.conceptsAnalysis;
  const paper = test_sessions?.generated_paper;
  const subjectName = test_sessions?.subjects?.name || paper?.subject || "Curriculum Unit";
  
  const getGrade = (p: number) => {
    if (p >= 90) return 'A+';
    if (p >= 80) return 'A';
    if (p >= 70) return 'B+';
    if (p >= 60) return 'B';
    return 'C';
  };

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        duration: 0.8, 
        ease: [0.215, 0.61, 0.355, 1] as const
      } 
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body selection:bg-primary/10 overflow-x-hidden">
      {/* Background Decor */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary/5 blur-[140px] rounded-full"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-tertiary-fixed/15 blur-[140px] rounded-full"></div>
        <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/parchment.png')]"></div>
      </div>

      {/* Header */}
      <header className="flex justify-between items-center px-8 lg:px-16 py-5 w-full bg-surface/80 backdrop-blur-2xl sticky top-0 z-50 border-b border-primary/5 shadow-sm">
        <div className="flex items-center gap-12">
          <Link href="/dashboard" className="text-3xl font-bold text-primary tracking-tighter flex items-center gap-3 group font-headline">
            <motion.div 
              whileHover={{ rotate: 12, scale: 1.15 }}
              className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-xl shadow-primary/30"
            >
              <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: '"FILL" 1' }}>auto_awesome</span>
            </motion.div>
            <span className="hidden sm:block">Scholarly Atelier</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-2 bg-primary/5 p-1.5 rounded-2xl border border-primary/10">
            <Link href="/dashboard" className="px-6 py-2.5 rounded-xl text-xs font-bold text-on-surface/50 hover:text-primary hover:bg-white transition-all flex items-center gap-2 font-headline uppercase tracking-widest">
              <span className="material-symbols-outlined text-[18px]">home</span>
              Home
            </Link>
            <Link href="/progress" className="px-6 py-2.5 rounded-xl text-xs font-bold text-on-surface/50 hover:text-primary hover:bg-white transition-all flex items-center gap-2 font-headline uppercase tracking-widest">
              <span className="material-symbols-outlined text-[18px]">monitoring</span>
              Progress
            </Link>
            <Link href="/history" className="px-6 py-2.5 rounded-xl text-xs font-bold text-primary bg-white shadow-sm border border-primary/10 transition-all flex items-center gap-2 font-headline uppercase tracking-widest">
              <span className="material-symbols-outlined text-[18px]">history</span>
              Vault
            </Link>
          </nav>
        </div>
        
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4 pr-5 border-r border-primary/10">
            <div className="text-right hidden sm:block">
              <p className="text-base font-bold text-on-surface leading-none mb-1.5 font-headline">{profile?.full_name || 'Scholar'}</p>
              <p className="text-[10px] font-bold text-primary uppercase tracking-[0.25em] opacity-50 font-headline">Academic Reviewer</p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold border border-primary/20 font-headline shadow-inner text-lg">
              {profile?.full_name?.charAt(0) || 'S'}
            </div>
          </div>
          <button onClick={handleSignOut} className="w-11 h-11 rounded-2xl flex items-center justify-center text-on-surface/30 hover:text-error hover:bg-error-container transition-all group">
            <span className="material-symbols-outlined text-[24px] group-hover:scale-110 transition-transform">logout</span>
          </button>
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden w-11 h-11 rounded-2xl bg-primary/5 text-primary flex items-center justify-center border border-primary/10 shadow-sm"
          >
            <span className="material-symbols-outlined text-[24px]">{isMobileMenuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(16px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="lg:hidden fixed inset-0 z-40 bg-surface/70"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className="absolute right-0 top-0 bottom-0 w-80 bg-white/90 backdrop-blur-xl shadow-2xl p-10 space-y-10 border-l border-primary/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-8">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.4em] font-headline opacity-40">Command Center</p>
                <div className="grid gap-3">
                  <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" />
                  <SidebarLink href="/progress" icon="monitoring" label="Cognitive Progress" />
                  <SidebarLink href="/history" icon="history" label="Exam Vault" active />
                </div>
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.4em] font-headline opacity-40 mt-12">Atelier Tools</p>
                <div className="grid gap-3">
                  <SidebarLink href="/test-config" icon="auto_awesome" label="New Synthesis" />
                  <SidebarLink href="/materials" icon="auto_stories" label="Curriculum" />
                  <SidebarLink href="/settings" icon="settings" label="Preferences" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex relative z-10 max-w-[1920px] mx-auto">
        {/* Navigation Sidebar */}
        <aside className="hidden xl:flex flex-col py-12 px-8 gap-12 bg-white/30 h-[calc(100vh-84px)] w-80 sticky top-[84px] border-r border-primary/5">
          <div className="space-y-3">
            <p className="text-[10px] font-bold text-primary uppercase tracking-[0.4em] px-4 mb-6 font-headline opacity-40">Command Center</p>
            <nav className="space-y-2">
              <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" />
              <SidebarLink href="/progress" icon="monitoring" label="Cognitive Progress" />
              <SidebarLink href="/history" icon="history" label="Exam Vault" active />
            </nav>
          </div>

          <div className="space-y-3">
            <p className="text-[10px] font-bold text-primary uppercase tracking-[0.4em] px-4 mb-6 font-headline opacity-40">Atelier Tools</p>
            <nav className="space-y-2">
              <SidebarLink href="/test-config" icon="auto_awesome" label="New Synthesis" />
              <SidebarLink href="/materials" icon="auto_stories" label="Curriculum" />
              <SidebarLink href="/settings" icon="settings" label="Preferences" />
            </nav>
          </div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="mt-auto p-10 rounded-[3rem] bg-on-surface text-white relative overflow-hidden group shadow-2xl shadow-on-surface/20"
          >
            <div className="absolute top-0 right-0 w-40 h-40 bg-primary/20 rounded-full -mr-20 -mt-20 blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
            <div className="relative z-10 space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/30">
                <span className="material-symbols-outlined text-[24px]">refresh</span>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-50 font-headline">Recovery Protocol</p>
                <h4 className="font-bold text-xl leading-tight font-headline">Address Your Weak Nodes</h4>
              </div>
              <Link href="/test-config" className="w-full py-4 bg-white text-on-surface rounded-2xl text-[10px] font-bold uppercase tracking-widest text-center block transition-all hover:bg-primary hover:text-white font-headline shadow-xl shadow-black/10">Initialize Recovery</Link>
            </div>
          </motion.div>
        </aside>

        <motion.main 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex-1 p-8 lg:p-16 overflow-y-auto max-h-[calc(100vh-84px)] custom-scrollbar"
        >
          <div className="max-w-6xl mx-auto space-y-16 lg:space-y-24">
            {/* Performance Hero */}
            <motion.div 
              variants={itemVariants}
              className="p-10 lg:p-20 rounded-[4rem] bg-white border border-primary/10 relative overflow-hidden group shadow-[0_32px_64px_-12px_rgba(138,81,0,0.08)]"
            >
               <div className="absolute top-0 right-0 p-20 hidden lg:block">
                  <motion.div 
                    initial={{ rotate: 15, scale: 0.8, opacity: 0 }}
                    animate={{ rotate: 8, scale: 1, opacity: 1 }}
                    transition={{ delay: 0.6, type: "spring", bounce: 0.45 }}
                    className="w-72 h-72 rounded-[4rem] bg-surface flex flex-col items-center justify-center border border-primary/10 shadow-inner relative overflow-hidden group/grade"
                  >
                     <div className="absolute inset-0 opacity-[0.06] bg-[url('https://www.transparenttextures.com/patterns/parchment.png')] pointer-events-none"></div>
                     <motion.div 
                        animate={{ y: [0, -12, 0], rotate: [0, 5, 0] }}
                        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute -top-6 -right-6 w-20 h-20 rounded-3xl bg-primary flex items-center justify-center shadow-2xl shadow-primary/40 text-white z-10"
                      >
                       <span className="material-symbols-outlined text-[40px]" style={{ fontVariationSettings: '"FILL" 1' }}>emoji_events</span>
                     </motion.div>
                     <div className="relative z-0 text-center space-y-2">
                        <span className="text-[11px] font-bold text-primary/40 tracking-[0.5em] uppercase font-headline">FINAL GRADE</span>
                        <span className="text-[10rem] font-bold text-primary drop-shadow-2xl font-headline tracking-tighter leading-none">{getGrade(percentage)}</span>
                     </div>
                  </motion.div>
               </div>

               <div className="space-y-10 lg:space-y-16 relative z-10">
                  <div className="space-y-6">
                     <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-primary/5 border border-primary/10 text-primary backdrop-blur-sm">
                        <span className="material-symbols-outlined text-[18px]">school</span>
                        <span className="text-[10px] font-bold tracking-[0.3em] uppercase font-headline">AI Synthetic Assessment</span>
                     </div>
                     <h1 className="text-6xl lg:text-8xl font-bold text-on-surface tracking-tighter leading-[0.9] font-headline">
                        Cognitive <br/>
                        <span className="text-primary italic">Dossier</span>
                     </h1>
                     <p className="text-2xl text-on-surface/40 font-medium font-body max-w-xl leading-relaxed">
                        Domain: <span className="text-on-surface font-bold underline decoration-primary/20 underline-offset-8 decoration-4">{subjectName} • Analytical Feedback</span>
                     </p>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-end gap-12">
                     <div className="flex items-baseline gap-8">
                        <div className="text-[9rem] lg:text-[11rem] font-bold text-on-surface tracking-tighter tabular-nums font-headline leading-none">{Math.round(percentage)}%</div>
                        <div className="space-y-4 pb-8">
                           <div className="flex items-center gap-3 text-primary font-bold text-2xl uppercase tracking-tight font-headline">
                              <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: '"FILL" 1' }}>target</span>
                              {percentage >= 75 ? "Superior Clarity" : percentage >= 50 ? "Balanced Concept" : "Critical Gaps"}
                           </div>
                           <div className="text-[11px] font-bold font-headline text-on-surface/25 tracking-[0.4em] uppercase">AGGREGATE: {score} / {max_score} POINTS</div>
                        </div>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-8">
                     <ResultStatCard icon="account_tree" label="Concepts Mapped" value={concepts_analysis ? (Object.keys(concepts_analysis).length).toString() : '0'} sub="Structural Fidelity" />
                     <ResultStatCard icon="neurology" label="Neural Accuracy" value={`${Math.round(percentage)}%`} sub="Synthesis Precision" />
                     <ResultStatCard icon="playlist_add_check" label="Improvement Nodes" value={concepts_analysis ? Object.values(concepts_analysis).filter((v: any) => v < 50).length.toString() : '0'} sub="Targeted Recovery" />
                  </div>
               </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
               {/* Detailed Analysis Section */}
               <div className="lg:col-span-8 space-y-16 lg:space-y-24">
                  <motion.section variants={itemVariants} className="space-y-10">
                     <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary shadow-sm">
                           <span className="material-symbols-outlined text-[28px]">auto_awesome</span>
                        </div>
                        <h2 className="text-4xl font-bold text-on-surface tracking-tight font-headline">AI Feedback Dossier</h2>
                     </div>
                     
                     <div className="bg-white p-10 lg:p-16 rounded-[3.5rem] border border-primary/10 shadow-[0_32px_64px_-16px_rgba(138,81,0,0.06)] space-y-12 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 rounded-full -mr-24 -mt-24 blur-[80px] group-hover:scale-110 transition-transform duration-1000"></div>
                        <div className="text-2xl leading-relaxed text-on-surface/70 font-medium font-body relative z-10 italic">
                          "{feedback_json?.detailedFeedback || "Synthesizing detailed performance data to provide specific academic insights..."}"
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-8 p-8 lg:p-12 rounded-[3rem] bg-surface border border-primary/10 relative overflow-hidden group/rec shadow-inner">
                           <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-3xl group-hover/rec:scale-150 transition-transform duration-1000"></div>
                           <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-white shadow-2xl shadow-primary/30 shrink-0 relative z-10">
                             <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: '"FILL" 1' }}>bolt</span>
                           </div>
                           <div className="space-y-4 relative z-10">
                              <p className="font-bold text-primary uppercase tracking-[0.4em] text-[11px] font-headline">Strategic Recommendation</p>
                              <p className="text-on-surface text-xl leading-relaxed font-bold font-body">
                                 {feedback_json?.strategicRecommendation || "Prioritize conceptual depth in weaker modules while maintaining structural consistency in high-output domains."}
                              </p>
                           </div>
                        </div>
                     </div>
                  </motion.section>

                  <motion.section variants={itemVariants} className="space-y-10 lg:space-y-12">
                     <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary shadow-sm">
                           <span className="material-symbols-outlined text-[28px]">list_alt</span>
                        </div>
                        <h2 className="text-4xl font-bold text-on-surface tracking-tight font-headline">Neural Question Analysis</h2>
                     </div>
                     
                     <div className="space-y-6">
                        {feedback_json?.questions?.map((item: any, idx: number) => (
                          <AnalysisDisclosure 
                            key={idx}
                            idx={idx + 1} 
                            status={item.score >= (item.maxScore * 0.7) ? 'correct' : item.score > 0 ? 'partial' : 'incorrect'} 
                            label={item.questionSummary || `Synthesis Item ${idx + 1}`} 
                            marks={`${item.score}/${item.maxScore}`}
                            feedback={item.feedback}
                          />
                        ))}
                     </div>
                  </motion.section>
               </div>

               {/* Sidebar Mastery Section */}
               <aside className="lg:col-span-4 space-y-16 h-fit lg:sticky lg:top-36">
                  <motion.section variants={itemVariants} className="space-y-10">
                     <div className="flex items-center gap-5">
                        <div className="w-12 h-12 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary shadow-sm">
                           <span className="material-symbols-outlined text-[24px]">track_changes</span>
                        </div>
                        <h2 className="text-3xl font-bold text-on-surface tracking-tight font-headline">Domain Mastery</h2>
                     </div>
                     
                     <div className="space-y-4">
                        {concepts_analysis && Object.entries(concepts_analysis).map(([concept, level]: [string, any]) => (
                          <MasteryMeter 
                            key={concept}
                            title={concept} 
                            percentage={level} 
                          />
                        ))}
                        {(!concepts_analysis || Object.keys(concepts_analysis).length === 0) && (
                          <div className="p-8 rounded-[2rem] bg-primary/5 border border-primary/10 border-dashed text-center">
                            <p className="text-on-surface/40 text-xs italic font-medium font-body">No specific concept mapping available in this dossier.</p>
                          </div>
                        )}
                     </div>
                  </motion.section>

                  <motion.div 
                    variants={itemVariants}
                    whileHover={{ scale: 1.02 }}
                    className="p-10 lg:p-12 rounded-[3.5rem] bg-on-surface text-white space-y-10 relative overflow-hidden group shadow-2xl shadow-on-surface/30"
                  >
                     <div className="absolute -top-16 -right-16 w-56 h-56 bg-primary/25 blur-[100px] rounded-full group-hover:scale-150 transition-all duration-1000"></div>
                     <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-tertiary-fixed/10 blur-[80px] rounded-full group-hover:scale-150 transition-all duration-1000"></div>
                     
                     <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-2xl shadow-primary/30 text-white relative z-10">
                        <span className="material-symbols-outlined text-[32px]">refresh</span>
                     </div>
                     
                     <div className="space-y-5 relative z-10">
                       <h4 className="text-3xl font-bold tracking-tight leading-tight font-headline">Adaptive Synthesis</h4>
                       <p className="text-white/50 font-medium leading-relaxed font-body text-lg">We've identified several conceptual blind spots. Initialize a recovery synthesis to recalibrate your neural map.</p>
                     </div>

                     <Link 
                      href={`/test-config?retry=${concepts_analysis ? Object.entries(concepts_analysis)
                        .filter(([_, level]: any) => level < 60)
                        .map(([name]) => name)
                        .join(',') : ''}`}
                      className="w-full h-20 rounded-[2rem] flex items-center justify-center gap-4 bg-white text-on-surface font-bold text-xl hover:bg-primary hover:text-white transition-all shadow-2xl relative z-10 group/btn font-headline active:scale-95"
                    >
                      Initialize Drill
                      <span className="material-symbols-outlined group-hover/btn:translate-x-2 transition-transform text-[28px]">arrow_forward</span>
                    </Link>
                  </motion.div>
               </aside>
            </div>
          </div>

          <footer className="mt-32 lg:mt-48 pt-16 border-t border-primary/10 flex flex-col items-center gap-10">
            <Link href="/dashboard" className="flex items-center gap-4 text-on-surface/30 hover:text-primary transition-all font-bold uppercase tracking-[0.4em] text-[10px] font-headline group px-8 py-3 rounded-full hover:bg-primary/5 border border-transparent hover:border-primary/10">
               <span className="material-symbols-outlined text-[14px] group-hover:-translate-x-2 transition-transform">arrow_back</span> 
               Return to Command Center
            </Link>
            <div className="text-[10px] font-bold text-on-surface/15 uppercase tracking-[0.5em] font-headline text-center">
              © {new Date().getFullYear()} EXAMBUDDY • THE SCHOLARLY ATELIER<br/>
              <span className="opacity-50 mt-2 block font-medium">NEURAL ARCHIVE VERIFIED • ID: {evaluationId?.slice(0, 8)}</span>
            </div>
          </footer>
        </motion.main>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(138, 81, 0, 0.02);
          border-radius: 12px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(138, 81, 0, 0.1);
          border-radius: 12px;
          border: 2px solid transparent;
          background-clip: content-box;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(138, 81, 0, 0.25);
          border-radius: 12px;
          border: 2px solid transparent;
          background-clip: content-box;
        }
        .shadow-glow {
          box-shadow: 0 0 15px rgba(138, 81, 0, 0.4);
        }
      `}</style>
    </div>
  );
}

export default function EvaluationResult() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/parchment.png')] pointer-events-none"></div>
        <div className="relative w-24 h-24">
          <div className="absolute inset-0 border-[5px] border-primary/5 rounded-[2.5rem] rotate-45"></div>
          <div className="absolute inset-0 border-[5px] border-primary border-t-transparent rounded-[2.5rem] rotate-45 animate-spin shadow-xl shadow-primary/10"></div>
          <div className="absolute inset-0 flex items-center justify-center text-primary">
             <span className="material-symbols-outlined text-[36px] animate-pulse">monitoring</span>
          </div>
        </div>
      </div>
    }>
      <EvaluationResultContent />
    </Suspense>
  );
}
