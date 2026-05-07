"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/useUser';
import { supabase } from '@/lib/supabase';
import Navigation from '@/components/Navigation';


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
function SidebarLink({ href, icon, label, active }: { href: string, icon: string, label: string, active?: boolean }) {
  return (
    <Link href={href} className={cn(
      "flex items-center gap-4 px-6 py-4 rounded-2xl transition-all font-headline font-bold uppercase tracking-widest text-[10px]",
      active ? "bg-primary text-white shadow-lg shadow-primary/20" : "text-on-surface/40 hover:bg-primary/5 hover:text-primary"
    )}>
      <span className="material-symbols-outlined text-[20px]">{icon}</span>
      {label}
    </Link>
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
          <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] animate-pulse">Knowledge Base</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#fff8f5] text-on-surface selection:bg-primary/10 selection:text-primary flex overflow-hidden">
      <Navigation />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-80 w-full min-h-0 relative">
        {/* Canvas */}
        <main className="flex-1 relative z-10 p-6 lg:p-10 overflow-y-auto custom-scrollbar">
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
              title="Performance Mastery" 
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
                { q: "Can I download my evaluation reports?", a: "Yes, every evaluation can be printed or saved as a performance report from the history vault." },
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
               © 2024 EXAMBUDDY AI. INTELLIGENCE SYSTEMS.
             </p>
             <div className="flex gap-8">
               {['Privacy', 'Terms', 'Documentation'].map(link => (
                 <Link key={link} href="#" className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em] hover:text-primary transition-colors">{link}</Link>
               ))}
             </div>
          </footer>
        </div>
      </main>
    </div>
  </div>
);
}
