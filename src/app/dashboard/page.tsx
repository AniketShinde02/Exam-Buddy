"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/hooks/useUser';
import { cn } from '@/lib/utils';

// --- Sub-components ---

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

function DashboardStatCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  description,
  trend = null 
}: { 
  title: string, 
  value: string | number, 
  subtitle: string, 
  icon: string, 
  description: string,
  trend?: string | number | null
}) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white rounded-[2rem] p-6 flex flex-col justify-between relative overflow-hidden group border border-primary/10 shadow-sm hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500"
    >
      <div className="absolute -right-20 -top-20 w-56 h-56 bg-primary/5 rounded-full blur-[80px] group-hover:bg-primary/10 transition-all duration-700"></div>
      <div className="space-y-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary shadow-inner group-hover:bg-primary group-hover:text-white transition-all duration-500">
            <span className="material-symbols-outlined text-[24px]">{icon}</span>
          </div>
          <div className="space-y-0.5">
            <h3 className="font-headline font-bold text-lg text-on-surface uppercase tracking-tight">{title}</h3>
            <p className="text-[10px] font-bold text-primary/40 uppercase tracking-widest font-headline">{subtitle}</p>
          </div>
        </div>
        <p className="text-xs text-on-surface/40 font-body leading-relaxed max-w-[200px]">{description}</p>
      </div>
      
      <div className="mt-8 relative z-10">
        <div className="flex items-baseline gap-2">
          <span className="font-headline text-5xl font-black text-on-surface tracking-tighter leading-none group-hover:text-primary transition-colors tabular-nums">{value}</span>
          {trend && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black font-headline uppercase tracking-wider border bg-green-50 text-green-700 border-green-100">
              {trend}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function DashboardSubjectCard({ title, progress, color, lastScore, predicted, isPriority }: any) {
  const colorClass = color === 'primary' ? 'text-primary' : 'text-tertiary';
  const bgColorClass = color === 'primary' ? 'bg-primary/5' : 'bg-tertiary/5';
  const borderColorClass = color === 'primary' ? 'border-primary/10' : 'border-tertiary/10';

  return (
    <div className="bg-white rounded-[2rem] p-6 border border-primary/10 relative hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500 group overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[100px] -mr-32 -mt-32 group-hover:bg-primary/10 transition-all duration-700"></div>
      <div className="flex flex-col md:flex-row gap-8 items-center md:items-start relative z-10">
        <div className="relative w-32 h-32 flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle className="text-primary/5" cx="50" cy="50" fill="transparent" r="40" stroke="currentColor" strokeWidth="8"></circle>
            <motion.circle 
              initial={{ strokeDashoffset: 251.2 }}
              animate={{ strokeDashoffset: 251.2 - (251.2 * progress / 100) }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className={cn("transition-all duration-1000 ease-out", colorClass)} 
              cx="50" cy="50" fill="transparent" r="40" stroke="currentColor" strokeDasharray="251.2" strokeWidth="8" strokeLinecap="round"
            ></motion.circle>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-headline text-2xl font-black text-on-surface">{progress}%</span>
          </div>
        </div>
        <div className="flex-1 space-y-4 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
            <h3 className="font-headline text-2xl font-bold text-on-surface tracking-tight">{title}</h3>
            {isPriority && <span className="bg-primary text-white text-[10px] font-bold font-headline uppercase tracking-widest px-3 py-1 rounded-full shadow-lg shadow-primary/20">Priority</span>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-primary/5 rounded-2xl p-4 border border-primary/5">
              <div className="text-[10px] text-on-surface/30 mb-1 font-bold font-headline uppercase tracking-widest">Last Score</div>
              <div className="font-headline text-xl text-on-surface font-black tracking-tight">{lastScore}</div>
            </div>
            <div className={cn("rounded-2xl p-4 border", bgColorClass, borderColorClass)}>
              <div className={cn("text-[10px] mb-1 font-bold font-headline uppercase tracking-widest", colorClass)}>Predicted</div>
              <div className={cn("font-headline text-xl font-black tracking-tight", colorClass)}>{predicted}</div>
            </div>
          </div>
          <div className="flex gap-3 pt-4 justify-center md:justify-start">
            <Link href="/test-config" className="bg-primary text-white font-headline text-[10px] font-bold uppercase tracking-[0.2em] py-4 px-8 rounded-2xl shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all">Practice Now</Link>
            <Link href="/progress" className="bg-white text-on-surface/40 font-headline text-[10px] font-bold uppercase tracking-[0.2em] py-4 px-8 rounded-2xl hover:text-primary hover:bg-primary/5 transition-all">View Details</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function EvaluationRow({ evaluation }: { evaluation: any }) {
  const date = new Date(evaluation.evaluated_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const subject = evaluation.test_sessions?.subjects?.name || 'Test';
  const type = evaluation.test_sessions?.test_type || 'Mock';
  
  return (
    <tr className="hover:bg-surface-container-low/20 transition-all group">
      <td className="px-8 py-6 font-headline text-sm font-bold text-on-surface/40 uppercase tracking-widest tabular-nums">{date}</td>
      <td className="px-8 py-6">
        <p className="font-headline text-xl font-bold text-on-surface group-hover:text-primary transition-colors tracking-tight">{subject}</p>
        <p className="text-[10px] text-on-surface/30 uppercase font-bold tracking-widest mt-0.5 font-headline">{type.replace('_', ' ')}</p>
      </td>
      <td className="px-8 py-6 font-headline text-3xl font-black text-on-surface tabular-nums group-hover:scale-110 transition-transform">
        {evaluation.obtained_marks}<span className="text-sm font-bold opacity-20 mx-1">/</span>{evaluation.total_marks}
      </td>
      <td className="px-8 py-6 text-right">
        <Link 
          href={`/evaluation?id=${evaluation.id}`}
          className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-primary/5 text-primary hover:bg-primary hover:text-white transition-all duration-300 font-headline text-[10px] font-bold uppercase tracking-widest border border-primary/10 shadow-sm"
        >
          View Results
          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
        </Link>
      </td>
    </tr>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, loading: userLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    testsTaken: 0,
    avgAccuracy: 0,
    focusScore: 0,
    timeSpent: '0h'
  });
  const [recentEvaluations, setRecentEvaluations] = useState<any[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (user) fetchDashboardData();
  }, [user, userLoading, router]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const { data: progressData } = await supabase
        .from('progress')
        .select('*')
        .eq('user_id', user?.id);

      if (progressData) {
        const tests = progressData.reduce((acc, curr) => acc + (curr.tests_attempted || 0), 0);
        const avgScore = progressData.length > 0 
          ? progressData.reduce((acc, curr) => acc + (curr.average_score || 0), 0) / progressData.length 
          : 0;
        
        setStats({
          testsTaken: tests,
          avgAccuracy: Math.round(avgScore),
          focusScore: Math.round(avgScore * 0.8),
          timeSpent: `${Math.round(tests * 0.5)}h`
        });
      }

      const { data: evals } = await supabase
        .from('evaluations')
        .select('*, test_sessions(subject_id, test_type, subjects(name))')
        .eq('user_id', user?.id)
        .order('evaluated_at', { ascending: false })
        .limit(4);

      if (evals) setRecentEvaluations(evals);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff8f5]">
        <div className="flex flex-col items-center gap-6">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 rounded-full border-t-2 border-primary border-r-2 border-primary/20"
          />
          <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] animate-pulse">Consulting Archive</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#fff8f5] text-on-surface selection:bg-primary/10 selection:text-primary flex overflow-hidden">
      {/* Sidebar - Fixed Position */}
      <aside className="w-80 bg-white/80 backdrop-blur-3xl border-r border-primary/5 p-8 hidden lg:flex flex-col gap-8 fixed inset-y-0 left-0 z-40 shrink-0">
        <div className="flex items-center gap-4 px-2 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-xl shadow-primary/20">
            <span className="material-symbols-outlined text-[28px]">auto_stories</span>
          </div>
          <div className="space-y-0.5">
            <span className="text-xl font-black font-headline tracking-tighter text-on-surface">Scholarly Atelier</span>
            <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.2em] opacity-40">Scholarly Atelier</p>
          </div>
        </div>
        
        <nav className="flex-1 flex flex-col gap-1.5 overflow-y-auto custom-scrollbar pr-2">
          <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" active={pathname === '/dashboard'} />
          <SidebarLink href="/progress" icon="monitoring" label="My Progress" active={pathname === '/progress'} />
          <SidebarLink href="/history" icon="history" label="Exam History" active={pathname === '/history'} />
          <div className="h-px bg-primary/5 my-4 mx-2"></div>
          <SidebarLink href="/settings" icon="settings" label="Settings" active={pathname === '/settings'} />
          <SidebarLink href="/help" icon="help_center" label="Help Center" active={pathname === '/help'} />
        </nav>

        <div className="pt-4 border-t border-primary/5 flex flex-col gap-4">
          <Link href="/test-config" className="w-full bg-primary text-white font-headline font-bold text-[10px] uppercase tracking-[0.2em] py-5 px-4 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all">
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Mock Test
          </Link>

          <button 
            onClick={handleSignOut}
            className="flex items-center gap-4 px-6 py-4 rounded-2xl text-on-surface/40 hover:text-red-600 hover:bg-red-50 transition-all group"
          >
            <div className="w-9 h-9 flex items-center justify-center rounded-xl group-hover:bg-red-100/50 transition-all">
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </div>
            <span className="text-sm tracking-tight font-bold font-headline">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-80 w-full min-h-0 relative">
        {/* Mobile Header */}
        <header className="lg:hidden bg-white/80 backdrop-blur-lg border-b border-primary/5 p-4 flex justify-between items-center sticky top-0 z-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/10">
              <span className="material-symbols-outlined text-[20px]">auto_stories</span>
            </div>
            <span className="font-bold font-headline tracking-tighter text-on-surface">Scholarly Atelier</span>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary"
          >
            <span className="material-symbols-outlined">{isMobileMenuOpen ? 'close' : 'menu'}</span>
          </button>
        </header>

        {/* Canvas */}
        <main className="flex-1 relative z-10 p-6 lg:p-10 overflow-y-auto custom-scrollbar">
          <div className="max-w-5xl mx-auto space-y-8">
            
            {/* Header Section */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-primary/5 border border-primary/10 w-fit"
                >
                  <span className="material-symbols-outlined text-[14px] text-primary">verified_user</span>
                  <span className="text-[9px] font-bold font-headline text-primary uppercase tracking-[0.2em]">Identity Verified</span>
                </motion.div>
                <h1 className="text-3xl lg:text-4xl font-bold text-on-surface tracking-tighter font-headline leading-tight">
                  Welcome, <span className="text-primary">{profile?.full_name?.split(' ')[0] || 'Scholar'}</span>
                </h1>
                <p className="text-on-surface/50 text-base font-medium max-w-xl font-body leading-relaxed">
                  Your academic sanctuary for {profile?.board || 'CBSE'} Class {profile?.class_level || '10'} excellence.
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

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <DashboardStatCard 
                title="Tests Taken" 
                subtitle="Volume" 
                value={stats.testsTaken} 
                icon="assignment" 
                description="Total synthesized evaluations." 
                trend="+12%" 
              />
              <DashboardStatCard 
                title="Avg Accuracy" 
                subtitle="Precision" 
                value={`${stats.avgAccuracy}%`} 
                icon="analytics" 
                description="Aggregate performance quotient." 
                trend="+5%" 
              />
              <DashboardStatCard 
                title="Time Spent" 
                subtitle="Focus" 
                value={stats.timeSpent} 
                icon="schedule" 
                description="Hours of deep cognitive work." 
              />
              <DashboardStatCard 
                title="Predicted" 
                subtitle="Projection" 
                value="72/80" 
                icon="auto_awesome" 
                description="AI-driven board projection." 
              />
            </div>

            {/* Subject Deep Dive Section */}
            <div className="space-y-8">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Academic Focal Points</span>
                <div className="h-px w-full bg-primary/5"></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DashboardSubjectCard 
                  title="Mathematics" 
                  progress={61} 
                  color="primary"
                  lastScore="58/80"
                  predicted="65/80"
                  isPriority={true}
                />
                <DashboardSubjectCard 
                  title="Science" 
                  progress={47} 
                  color="tertiary"
                  lastScore="42/80"
                  predicted="55/80"
                />
              </div>
            </div>

            {/* Recent Evaluations Section */}
            <div className="space-y-8 pb-12">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Recent Archive</span>
                    <div className="h-px w-full bg-primary/5"></div>
                  </div>
                  <Link href="/history" className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.2em] hover:opacity-60 transition-opacity ml-8">View Archive</Link>
               </div>

               <motion.div 
                 initial={{ opacity: 0, y: 30 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="bg-white rounded-[2rem] overflow-hidden border border-primary/5 shadow-sm"
               >
                 <div className="overflow-x-auto">
                   <table className="w-full text-left">
                     <thead>
                       <tr className="text-[9px] font-bold text-on-surface/30 uppercase tracking-[0.4em] border-b border-primary/5 font-headline bg-surface-container-low/5">
                         <th className="px-8 py-6">Session Date</th>
                         <th className="px-8 py-6">Subject Domain</th>
                         <th className="px-8 py-6">Cognitive Score</th>
                         <th className="px-8 py-6 text-right">Dossier</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-primary/5">
                       {recentEvaluations.length > 0 ? recentEvaluations.map((ev) => (
                         <EvaluationRow key={ev.id} evaluation={ev} />
                       )) : (
                         <tr>
                           <td colSpan={4} className="py-20 text-center">
                             <div className="flex flex-col items-center gap-5 opacity-20">
                               <span className="material-symbols-outlined text-[48px]">history</span>
                               <p className="text-[10px] font-bold uppercase tracking-[0.4em] font-headline">Archive Vacant</p>
                             </div>
                           </td>
                         </tr>
                       )}
                     </tbody>
                   </table>
                 </div>
               </motion.div>
            </div>

            {/* Footer */}
            <footer className="pt-10 pb-6 border-t border-primary/5 flex flex-col md:flex-row justify-between items-center gap-6">
              <p className="text-[9px] font-bold font-headline text-primary/30 uppercase tracking-[0.2em]">
                © {new Date().getFullYear()} EXAMBUDDY AI. THE SCHOLARLY ATELIER.
              </p>
              <div className="flex gap-6">
                {['Privacy', 'Terms', 'Support'].map(link => (
                  <Link key={link} href="#" className="text-[9px] font-bold font-headline text-primary/30 uppercase tracking-[0.2em] hover:text-primary transition-colors">{link}</Link>
                ))}
              </div>
            </footer>
          </div>
        </main>
      </div>

      {/* Mobile Nav Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-on-surface/20 backdrop-blur-sm z-[60] lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="absolute right-0 top-0 bottom-0 w-80 bg-[#fff8f5] p-8 flex flex-col gap-8 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
               <div className="flex justify-between items-center">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white">
                      <span className="material-symbols-outlined text-[20px]">auto_stories</span>
                    </div>
                    <span className="font-black font-headline text-xl">Menu</span>
                 </div>
                 <button onClick={() => setIsMobileMenuOpen(false)} className="material-symbols-outlined">close</button>
               </div>
               <nav className="flex flex-col gap-2">
                 <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" active={pathname === '/dashboard'} />
                 <SidebarLink href="/progress" icon="monitoring" label="My Progress" active={pathname === '/progress'} />
                 <SidebarLink href="/history" icon="history" label="Exam History" active={pathname === '/history'} />
                 <div className="h-px bg-primary/5 my-4 mx-2"></div>
                 <SidebarLink href="/settings" icon="settings" label="Settings" active={pathname === '/settings'} />
                 <SidebarLink href="/help" icon="help_center" label="Help Center" active={pathname === '/help'} />
               </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        .shadow-glow {
          box-shadow: 0 0 15px rgba(138, 81, 0, 0.3);
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(138, 81, 0, 0.08);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(138, 81, 0, 0.15);
        }
      `}</style>
    </div>
  );
}
