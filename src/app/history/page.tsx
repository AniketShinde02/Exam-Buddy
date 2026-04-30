"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/hooks/useUser';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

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

function HistorySessionCard({ 
  session, 
  index 
}: { 
  session: any, 
  index: number 
}) {
  const isEvaluated = session.status === 'evaluated';
  const score = session.evaluations?.[0]?.percentage || 0;
  const evaluationId = session.evaluations?.[0]?.id;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ y: -4 }}
      className="bg-surface-container-highest/30 backdrop-blur-md rounded-[2.5rem] border border-primary/5 p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 hover:border-primary/20 hover:bg-white transition-all group shadow-sm hover:shadow-2xl hover:shadow-primary/5"
    >
      <div className="flex items-center gap-8">
        <div className="relative shrink-0">
          <div className="w-20 h-20 rounded-[1.75rem] bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all duration-500 border border-primary/10 shadow-inner">
            <span className="material-symbols-outlined text-[32px]">
              {session.test_type === 'mock_test' ? 'assignment' : 'quiz'}
            </span>
          </div>
          {isEvaluated && (
            <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center border-4 border-[#fff8f5] shadow-lg">
              <span className="material-symbols-outlined text-[16px] font-bold">check</span>
            </div>
          )}
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold font-headline text-primary/40 uppercase tracking-[0.25em]">
              {format(new Date(session.created_at), 'MMM dd, yyyy')}
            </span>
            <div className="h-1 w-1 bg-primary/20 rounded-full"></div>
            <span className="text-[10px] font-bold font-headline text-primary/40 uppercase tracking-[0.25em]">
              {session.duration_minutes} MINS
            </span>
          </div>
          <h3 className="text-2xl lg:text-3xl font-bold text-on-surface tracking-tight font-headline capitalize group-hover:text-primary transition-colors">
            {session.subjects?.name} {session.test_type.replace('_', ' ')}
          </h3>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-primary/5 border border-primary/10 text-[10px] font-bold font-headline text-primary uppercase tracking-wider">
              {session.status.replace('_', ' ')}
            </span>
            {session.topic && (
               <span className="text-on-surface/30 text-[10px] font-bold font-headline uppercase tracking-wider truncate max-w-[200px]">
                 Focus: {session.topic}
               </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-12 lg:gap-16">
        <div className="text-right space-y-1">
          <p className="text-[10px] font-bold font-headline text-on-surface/30 uppercase tracking-[0.25em]">Cognitive Score</p>
          <div className="flex items-baseline justify-end gap-1">
            <span className={cn(
              "text-5xl font-black font-headline tracking-tighter tabular-nums leading-none",
              !isEvaluated ? "text-on-surface/10" : 
              score >= 80 ? "text-primary" : 
              score >= 50 ? "text-amber-600" : "text-red-600"
            )}>
              {isEvaluated ? Math.round(score) : '--'}
            </span>
            {isEvaluated && <span className="text-lg font-bold text-on-surface/20 font-headline">%</span>}
          </div>
        </div>

        {evaluationId ? (
          <Link 
            href={`/evaluation?id=${evaluationId}`}
            className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center text-primary hover:bg-primary hover:text-white hover:scale-110 transition-all duration-300 shadow-sm border border-primary/10"
          >
            <span className="material-symbols-outlined text-[28px]">arrow_forward</span>
          </Link>
        ) : (
          <div className="w-16 h-16 rounded-full bg-on-surface/5 flex items-center justify-center text-on-surface/20 cursor-not-allowed border border-on-surface/5">
            <span className="material-symbols-outlined text-[28px]">lock</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// --- Main Component ---

export default function TestHistory() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, loading: userLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (user) fetchHistory();
  }, [user, userLoading, router]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('test_sessions')
        .select(`
          *,
          subjects (name),
          evaluations (
            id,
            percentage,
            obtained_marks,
            total_marks
          )
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  const filteredHistory = history.filter(item => 
    item.subjects?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.test_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff8f5]">
        <div className="flex flex-col items-center gap-6">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 rounded-full border-t-2 border-primary border-r-2 border-primary/20"
          />
          <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] animate-pulse">Syncing with Archive</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff8f5] text-on-surface selection:bg-primary/10 selection:text-primary">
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
          <SidebarLink href="/progress" icon="monitoring" label="My Progress" />
          <SidebarLink href="/history" icon="history" label="Exam History" active />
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

      {/* Mobile Header */}
      <header className="lg:hidden bg-white/80 backdrop-blur-lg border-b border-primary/5 p-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/10">
            <span className="material-symbols-outlined text-[20px]">auto_stories</span>
          </div>
          <span className="font-bold font-headline tracking-tighter">Scholarly Atelier</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary"
        >
          <span className="material-symbols-outlined">{isMobileMenuOpen ? 'close' : 'menu'}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:ml-[300px] p-6 lg:p-12 min-h-screen">
        <div className="max-w-6xl mx-auto space-y-16">
          
          {/* Header Section */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="space-y-4">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-primary/5 border border-primary/10 w-fit"
              >
                <span className="material-symbols-outlined text-[14px] text-primary">history</span>
                <span className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.3em]">Temporal Archive</span>
              </motion.div>
              <h1 className="text-5xl lg:text-6xl font-bold text-on-surface tracking-tighter font-headline leading-tight">Exam History</h1>
              <p className="text-on-surface/50 text-xl font-medium max-w-2xl font-body leading-relaxed">
                Trace your academic evolution. Revisit your past insights and track your mastery over time.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
               <div className="relative group">
                  <span className="material-symbols-outlined absolute left-5 top-1/2 -translate-y-1/2 text-[20px] text-on-surface/30 group-focus-within:text-primary transition-colors">search</span>
                  <input 
                    type="text" 
                    placeholder="Search records..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-white/40 backdrop-blur-md border border-primary/5 rounded-[1.5rem] py-4 pl-14 pr-8 text-sm focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/20 min-w-[280px] lg:min-w-[320px] transition-all font-body"
                  />
               </div>
               <button className="flex items-center gap-3 px-6 py-4 rounded-[1.5rem] bg-white/40 backdrop-blur-md border border-primary/5 hover:border-primary/20 text-on-surface/60 hover:text-primary transition-all font-bold font-headline text-sm">
                 <span className="material-symbols-outlined text-[20px]">filter_list</span>
                 Filter
               </button>
            </div>
          </header>

          {/* Records Section */}
          <div className="space-y-10">
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Historical Records</span>
              <div className="h-px w-full bg-primary/5"></div>
            </div>

            {loading ? (
              <div className="py-32 flex flex-col items-center gap-6">
                <motion.div 
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center text-primary/20"
                >
                  <span className="material-symbols-outlined text-[40px]">history</span>
                </motion.div>
                <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] opacity-40">Consulting Archive...</p>
              </div>
            ) : filteredHistory.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 pb-24">
                {filteredHistory.map((session, idx) => (
                  <HistorySessionCard 
                    key={session.id} 
                    session={session} 
                    index={idx} 
                  />
                ))}
              </div>
            ) : (
              <div className="py-32 flex flex-col items-center text-center gap-8 bg-surface-container-highest/20 rounded-[3rem] border border-dashed border-primary/10">
                <div className="w-24 h-24 rounded-full bg-primary/5 flex items-center justify-center text-primary/20">
                  <span className="material-symbols-outlined text-[48px]">folder_off</span>
                </div>
                <div className="space-y-3">
                  <h3 className="text-3xl font-bold font-headline tracking-tight">Archive Empty</h3>
                  <p className="text-on-surface/40 font-body max-w-sm mx-auto">
                    Your temporal journey hasn't begun yet. Configure your first test to start building your record.
                  </p>
                </div>
                <Link 
                  href="/test-config"
                  className="px-8 py-4 bg-primary text-white rounded-2xl font-bold font-headline shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
                >
                  New Test Session
                </Link>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="pt-12 pb-8 border-t border-primary/5 flex flex-col md:flex-row justify-between items-center gap-6">
             <p className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em]">
               © 2024 EXAMBUDDY AI. THE SCHOLARLY ATELIER.
             </p>
             <div className="flex gap-8">
               {['Privacy', 'Terms', 'Support'].map(link => (
                 <Link key={link} href="#" className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em] hover:text-primary transition-colors">{link}</Link>
               ))}
             </div>
          </footer>
        </div>
      </main>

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
              className="absolute right-0 top-0 bottom-0 w-80 bg-white p-8 flex flex-col gap-8 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
               <div className="flex justify-between items-center">
                 <span className="font-black font-headline text-xl">Menu</span>
                 <button onClick={() => setIsMobileMenuOpen(false)} className="material-symbols-outlined">close</button>
               </div>
               <nav className="flex flex-col gap-2">
                 <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" active={pathname === '/dashboard'} />
                 <SidebarLink href="/progress" icon="monitoring" label="My Progress" active={pathname === '/progress'} />
                 <SidebarLink href="/history" icon="history" label="Exam History" active={pathname === '/history'} />
                 <SidebarLink href="/settings" icon="settings" label="Settings" active={pathname === '/settings'} />
               </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
