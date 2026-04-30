"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/useUser';
import { supabase } from '@/lib/supabase';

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

function HelpArticle({ 
  title, 
  excerpt, 
  icon 
}: { 
  title: string, 
  excerpt: string, 
  icon: string 
}) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-white/40 backdrop-blur-md rounded-3xl border border-primary/5 p-8 hover:border-primary/20 hover:bg-white transition-all group cursor-pointer shadow-sm"
    >
      <div className="w-12 h-12 rounded-xl bg-primary/5 flex items-center justify-center text-primary mb-6 group-hover:scale-110 transition-transform">
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <h3 className="text-xl font-bold text-on-surface tracking-tight font-headline mb-2">{title}</h3>
      <p className="text-on-surface/40 text-sm font-medium font-body leading-relaxed">
        {excerpt}
      </p>
    </motion.div>
  );
}

// --- Main Component ---

export default function HelpCenter() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: userLoading } = useUser();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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
          <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] animate-pulse">Consulting Archive</p>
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
          <SidebarLink href="/history" icon="history" label="Exam History" />
          <div className="h-px bg-primary/5 my-6 mx-2"></div>
          <SidebarLink href="/settings" icon="settings" label="Settings" />
          <SidebarLink href="/help" icon="help_center" label="Help Center" active />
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
          <header className="text-center space-y-6 max-w-3xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-primary/5 border border-primary/10 w-fit mx-auto"
            >
              <span className="material-symbols-outlined text-[14px] text-primary">live_help</span>
              <span className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.3em]">Knowledge Base</span>
            </motion.div>
            <h1 className="text-6xl lg:text-7xl font-bold text-on-surface tracking-tighter font-headline leading-tight">How can we assist your journey?</h1>
            <div className="relative group max-w-2xl mx-auto pt-4">
              <span className="material-symbols-outlined absolute left-6 top-1/2 -translate-y-1/2 text-on-surface/30 group-focus-within:text-primary transition-colors text-2xl">search</span>
              <input 
                type="text" 
                placeholder="Search for articles, guides, or troubleshooting..." 
                className="w-full pl-16 pr-8 py-6 bg-white border border-primary/5 rounded-[2rem] text-lg focus:outline-none focus:ring-8 focus:ring-primary/5 focus:border-primary/20 shadow-xl shadow-primary/5 transition-all font-body"
              />
            </div>
          </header>

          {/* Categories */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <HelpArticle 
              title="Getting Started" 
              excerpt="Learn the fundamentals of synthesis configuration and how to navigate your scholarly dashboard."
              icon="rocket_launch"
            />
            <HelpArticle 
              title="Cognitive Mastery" 
              excerpt="Understanding how the AI evaluates your performance and tracks your progress across chapters."
              icon="psychology"
            />
            <HelpArticle 
              title="Technical Support" 
              excerpt="Resolving common issues with test generation, data syncing, and account management."
              icon="terminal"
            />
          </div>

          <div className="space-y-10">
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Popular Resources</span>
              <div className="h-px w-full bg-primary/5"></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-24">
              {[
                { q: "How does AI generate the questions?", a: "Our synthesis engine analyzes curriculum patterns and board blueprints to create representative assessments." },
                { q: "Can I download my evaluation reports?", a: "Yes, every evaluation can be printed or saved as a cognitive dossier from the history vault." },
                { q: "What are Elite mode assessments?", a: "Elite mode focuses on high-order thinking skills and complex problem-solving patterns." },
                { q: "How is my progress score calculated?", a: "Scores are weighted based on consistency, difficulty level, and chapter-wise accuracy." }
              ].map((faq, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="p-8 rounded-[2rem] bg-surface-container-highest/20 border border-primary/5 space-y-3"
                >
                  <h4 className="text-xl font-bold font-headline tracking-tight text-on-surface">{faq.q}</h4>
                  <p className="text-on-surface/40 font-medium font-body leading-relaxed">{faq.a}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Contact Section */}
          <div className="bg-primary rounded-[3rem] p-12 lg:p-20 text-center space-y-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>
            
            <div className="relative z-10 space-y-6">
              <h2 className="text-4xl lg:text-5xl font-bold text-white tracking-tighter font-headline">Still have inquiries?</h2>
              <p className="text-white/60 text-xl font-medium max-w-xl mx-auto font-body">
                Our support team is ready to assist you with deeper technical complexities or account inquiries.
              </p>
              <button className="px-12 py-5 bg-white text-primary rounded-2xl font-bold font-headline shadow-2xl hover:scale-105 active:scale-95 transition-all">
                Initiate Support Ticket
              </button>
            </div>
          </div>

          {/* Footer */}
          <footer className="pt-12 pb-8 border-t border-primary/5 flex flex-col md:flex-row justify-between items-center gap-6">
             <p className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em]">
               © 2024 EXAMBUDDY AI. THE SCHOLARLY ATELIER.
             </p>
             <div className="flex gap-8">
               {['Privacy', 'Terms', 'Documentation'].map(link => (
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
