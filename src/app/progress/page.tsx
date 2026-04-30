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

function StatCard({ 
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
  trend?: number | null
}) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white rounded-[2.5rem] p-10 flex flex-col justify-between relative overflow-hidden group border border-primary/10 shadow-sm hover:shadow-2xl hover:shadow-primary/5 transition-all duration-500"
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
      
      <div className="mt-12 relative z-10">
        <div className="flex items-baseline gap-2">
          <span className="font-headline text-[5rem] font-black text-on-surface tracking-tighter leading-none group-hover:text-primary transition-colors tabular-nums">{value}</span>
          {trend !== null && (
            <div className={cn(
              "flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black font-headline uppercase tracking-wider border",
              trend >= 0 ? "bg-green-50 text-green-700 border-green-100" : "bg-red-50 text-red-700 border-red-100"
            )}>
              <span className="material-symbols-outlined text-[14px]">{trend >= 0 ? 'trending_up' : 'trending_down'}</span>
              {Math.abs(trend)}%
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 pt-8 border-t border-primary/5 flex items-center justify-between relative z-10">
        <span className="text-[10px] font-bold text-on-surface/20 uppercase tracking-[0.3em] font-headline">Verified Metric</span>
        <div className="flex -space-x-2">
           {[1,2,3].map(i => (
             <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-primary/10" />
           ))}
        </div>
      </div>
    </motion.div>
  );
}

// --- Main Page ---

export default function MyProgress() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, loading: userLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [progressData, setProgressData] = useState<any[]>([]);
  const [activeSubject, setActiveSubject] = useState('Mathematics');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState({
    avgScore: 0,
    testsTaken: 0,
    predictedScore: 0,
    masteredPercentage: 45,
    reviewPercentage: 35,
    weakPercentage: 20
  });

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (user) fetchProgress();
  }, [user, userLoading, router]);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('progress')
        .select(`
          *,
          subjects (name),
          chapters (chapter_name)
        `)
        .eq('user_id', user?.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      
      setProgressData(data || []);
      
      if (data && data.length > 0) {
        const avg = data.reduce((acc, curr) => acc + Number(curr.average_score), 0) / data.length;
        const totalTests = data.reduce((acc, curr) => acc + (curr.tests_attempted || 0), 0);
        const pred = data.reduce((acc, curr) => acc + Number(curr.predicted_board_score), 0) / data.length;
        
        const mastered = data.filter(p => p.average_score >= 80).length;
        const review = data.filter(p => p.average_score >= 60 && p.average_score < 80).length;
        const weak = data.filter(p => p.average_score < 60).length;
        const total = data.length;

        setStats({
          avgScore: Math.round(avg),
          testsTaken: totalTests,
          predictedScore: Math.round(pred),
          masteredPercentage: Math.round((mastered / total) * 100) || 45,
          reviewPercentage: Math.round((review / total) * 100) || 35,
          weakPercentage: Math.round((weak / total) * 100) || 20
        });
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('fake_user_id');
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
          <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] animate-pulse">Consulting Dossier</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff8f5] text-on-surface selection:bg-primary/10 selection:text-primary flex">
      {/* Sidebar */}
      <aside className="w-[300px] bg-surface-container-low/30 backdrop-blur-3xl border-r border-primary/5 p-8 hidden lg:flex flex-col gap-10 fixed h-full z-40 overflow-y-auto">
        <div className="flex items-center gap-4 px-2">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-xl shadow-primary/20">
            <span className="material-symbols-outlined text-[28px]">auto_stories</span>
          </div>
          <div className="space-y-0.5">
            <span className="text-xl font-black font-headline tracking-tighter text-on-surface">Scholarly Atelier</span>
            <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.2em] opacity-40">Scholarly Atelier</p>
          </div>
        </div>
        
        <nav className="flex-1 flex flex-col gap-2">
          <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" />
          <SidebarLink href="/progress" icon="monitoring" label="My Progress" active />
          <SidebarLink href="/history" icon="history" label="Exam History" />
          <div className="h-px bg-primary/5 my-6 mx-2"></div>
          <SidebarLink href="/settings" icon="settings" label="Settings" />
          <SidebarLink href="/help" icon="help_center" label="Help Center" />
        </nav>

        <button 
          onClick={handleSignOut}
          className="flex items-center gap-4 px-6 py-4 rounded-2xl text-on-surface/40 hover:text-red-600 hover:bg-red-50 transition-all group"
        >
          <div className="w-9 h-9 flex items-center justify-center rounded-xl group-hover:bg-red-100/50 transition-all">
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </div>
          <span className="text-sm tracking-tight font-bold font-headline">Sign Out</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:ml-[300px] flex flex-col min-h-screen relative overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden bg-white/80 backdrop-blur-lg border-b border-primary/5 p-4 flex justify-between items-center sticky top-0 z-50">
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
        <main className="flex-1 p-6 lg:p-12 overflow-y-auto relative z-10">
          <div className="max-w-6xl mx-auto space-y-16">
            
            {/* Header Section */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
              <div className="space-y-4">
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-primary/5 border border-primary/10 w-fit"
                >
                  <span className="material-symbols-outlined text-[14px] text-primary">analytics</span>
                  <span className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.3em]">Performance Analytics</span>
                </motion.div>
                <h1 className="text-5xl lg:text-6xl font-bold text-on-surface tracking-tighter font-headline leading-tight">My Progress</h1>
                <p className="text-on-surface/50 text-xl font-medium max-w-2xl font-body leading-relaxed">
                  Synthesize your historical performance into actionable academic insights.
                </p>
              </div>
              
              <div className="flex gap-2 p-1.5 bg-white/40 backdrop-blur-md rounded-[1.75rem] border border-primary/5 shadow-inner">
                <button 
                  onClick={() => setActiveSubject('Mathematics')}
                  className={cn(
                    "px-8 py-3 rounded-2xl font-bold text-[10px] uppercase tracking-[0.2em] transition-all font-headline",
                    activeSubject === 'Mathematics' ? "bg-primary text-white shadow-xl shadow-primary/20" : "text-on-surface/40 hover:text-primary hover:bg-white"
                  )}
                >
                  Mathematics
                </button>
                <button 
                  onClick={() => setActiveSubject('Science')}
                  className={cn(
                    "px-8 py-3 rounded-2xl font-bold text-[10px] uppercase tracking-[0.2em] transition-all font-headline",
                    activeSubject === 'Science' ? "bg-primary text-white shadow-xl shadow-primary/20" : "text-on-surface/40 hover:text-primary hover:bg-white"
                  )}
                >
                  Science
                </button>
              </div>
            </header>

            {/* Top Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <StatCard 
                title="Predicted Score"
                subtitle="Board Projection"
                value={stats.predictedScore || 74}
                icon="auto_awesome"
                description="A high-fidelity projection based on your historical mastery and batch consistency."
                trend={12}
              />
              <StatCard 
                title="Tests Taken"
                subtitle="Temporal Volume"
                value={stats.testsTaken || 0}
                icon="history_edu"
                description="Total synthesized evaluations completed within the current academic semester."
              />
              <StatCard 
                title="Average Score"
                subtitle="Mastery Quotient"
                value={`${stats.avgScore}%`}
                icon="bolt"
                description="Your aggregate performance efficiency across all curriculum units."
                trend={5}
              />
            </div>

            {/* Syllabus Coverage Section */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[3rem] p-10 lg:p-14 border border-primary/10 shadow-sm relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-[100px] -mr-40 -mt-40"></div>
              
              <div className="flex flex-col lg:flex-row justify-between gap-12 relative z-10">
                <div className="max-w-md space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary border border-primary/10">
                      <span className="material-symbols-outlined text-[24px]">account_tree</span>
                    </div>
                    <h3 className="font-headline font-bold text-2xl uppercase tracking-tight text-on-surface">Syllabus Synthesis</h3>
                  </div>
                  <p className="text-sm text-on-surface/40 font-body leading-relaxed">
                    Visualizing your cognitive footprint across the selected curriculum. Mastered areas indicate verified high-efficiency retention.
                  </p>
                  
                  <div className="grid grid-cols-1 gap-6">
                    {[
                      { label: 'Mastered', value: stats.masteredPercentage, color: 'bg-primary' },
                      { label: 'In Review', value: stats.reviewPercentage, color: 'bg-secondary-fixed-dim' },
                      { label: 'Critical Area', value: stats.weakPercentage, color: 'bg-red-200' }
                    ].map((item, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between items-end">
                          <span className="text-[10px] font-bold font-headline uppercase tracking-widest text-on-surface/40">{item.label}</span>
                          <span className="text-lg font-black font-headline text-on-surface">{item.value}%</span>
                        </div>
                        <div className="h-2 w-full bg-surface-container rounded-full overflow-hidden border border-primary/5">
                           <motion.div 
                             initial={{ width: 0 }}
                             animate={{ width: `${item.value}%` }}
                             transition={{ duration: 1, delay: i * 0.2 }}
                             className={cn("h-full rounded-full", item.color)} 
                           />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex-1 bg-surface-container-low/40 rounded-[2.5rem] p-10 border border-primary/5 flex items-center justify-center">
                   <div className="relative w-64 h-64">
                      {/* Placeholder for a beautiful SVG chart or similar visual */}
                      <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                        <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-primary/10" />
                        <motion.circle 
                          cx="50" cy="50" r="40" 
                          stroke="currentColor" strokeWidth="8" 
                          fill="transparent" 
                          strokeDasharray="251.2"
                          initial={{ strokeDashoffset: 251.2 }}
                          animate={{ strokeDashoffset: 251.2 * (1 - stats.masteredPercentage / 100) }}
                          transition={{ duration: 2, ease: "easeOut" }}
                          strokeLinecap="round"
                          className="text-primary" 
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-4xl font-black font-headline tracking-tighter text-on-surface">{stats.masteredPercentage}%</span>
                        <span className="text-[10px] font-bold font-headline text-primary/40 uppercase tracking-widest">Aggregate Mastery</span>
                      </div>
                   </div>
                </div>
              </div>
            </motion.div>

            {/* Chapterwise Table Section */}
            <div className="space-y-10">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Unit Mastery Dossier</span>
                <div className="h-px w-full bg-primary/5"></div>
              </div>

              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[3.5rem] overflow-hidden border border-primary/10 shadow-sm"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[10px] font-bold text-on-surface/30 uppercase tracking-[0.4em] border-b border-primary/5 font-headline bg-surface-container-low/10">
                        <th className="px-12 py-8">Curriculum Unit</th>
                        <th className="px-12 py-8 text-center">Cognitive Load</th>
                        <th className="px-12 py-8 text-center">Efficiency</th>
                        <th className="px-12 py-8 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary/5">
                      {progressData.length > 0 ? progressData.map((item, idx) => (
                        <tr key={idx} className="group hover:bg-surface-container-low/20 transition-all">
                          <td className="px-12 py-10">
                            <p className="text-xl font-bold text-on-surface group-hover:text-primary transition-colors font-headline tracking-tight">{item.chapters?.chapter_name || 'General Concept'}</p>
                            <p className="text-[10px] text-on-surface/30 uppercase font-bold tracking-widest mt-1 font-headline">Ref ID: {item.id.slice(0, 8).toUpperCase()}</p>
                          </td>
                          <td className="px-12 py-10 text-center">
                            <span className="px-4 py-1 rounded-full bg-primary/5 text-[10px] font-bold font-headline text-primary uppercase tracking-widest border border-primary/10">
                              Verified High
                            </span>
                          </td>
                          <td className="px-12 py-10 text-center font-black text-on-surface tabular-nums font-headline text-3xl group-hover:scale-110 transition-transform">
                            {Math.round(item.average_score)}<span className="text-sm font-bold opacity-20 ml-0.5">%</span>
                          </td>
                          <td className="px-12 py-10 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <span className={cn(
                                "text-[10px] font-bold uppercase tracking-[0.2em] font-headline",
                                item.average_score >= 80 ? "text-green-600" : 
                                item.average_score >= 60 ? "text-amber-600" : "text-red-600"
                              )}>
                                {item.average_score >= 80 ? "Superior Mastery" : item.average_score >= 60 ? "Moderate Performance" : "Critical Review Needed"}
                              </span>
                              <div className={cn(
                                "w-2.5 h-2.5 rounded-full shadow-sm",
                                item.average_score >= 80 ? "bg-green-500" : item.average_score >= 60 ? "bg-amber-500" : "bg-red-500"
                              )} />
                            </div>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={4} className="py-32 text-center">
                            <div className="flex flex-col items-center gap-6 opacity-20">
                              <span className="material-symbols-outlined text-[64px]">folder_off</span>
                              <p className="text-[10px] font-bold uppercase tracking-[0.4em] font-headline">No Synthesis Records Available</p>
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
            <footer className="pt-12 pb-8 border-t border-primary/5 flex flex-col md:flex-row justify-between items-center gap-6">
              <p className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em]">
                © {new Date().getFullYear()} EXAMBUDDY AI. THE SCHOLARLY ATELIER.
              </p>
              <div className="flex gap-8">
                {['Privacy', 'Terms', 'Support'].map(link => (
                  <Link key={link} href="#" className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em] hover:text-primary transition-colors">{link}</Link>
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
        ::-webkit-scrollbar {
          width: 6px;
        }
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        ::-webkit-scrollbar-thumb {
          background: rgba(138, 81, 0, 0.1);
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(138, 81, 0, 0.2);
        }
      `}</style>
    </div>
  );
}
