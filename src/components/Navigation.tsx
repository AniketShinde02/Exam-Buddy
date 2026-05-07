"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';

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

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  return (
    <>
      {/* Sidebar - Desktop */}
      <aside className="w-80 bg-white/80 backdrop-blur-3xl border-r border-primary/5 p-8 hidden lg:flex flex-col gap-8 fixed inset-y-0 left-0 z-40 shrink-0">
        <div className="flex items-center gap-4 px-2 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-xl shadow-primary/20">
            <span className="material-symbols-outlined text-[28px]">auto_stories</span>
          </div>
          <div className="space-y-0.5">
            <span className="text-xl font-black font-headline tracking-tighter text-on-surface">ExamBuddy</span>
            <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.2em] opacity-40">ExamBuddy</p>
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

      {/* Mobile Header */}
      <header className="lg:hidden bg-white/80 backdrop-blur-lg border-b border-primary/5 p-4 flex justify-between items-center sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/10">
            <span className="material-symbols-outlined text-[20px]">auto_stories</span>
          </div>
          <span className="font-bold font-headline tracking-tighter text-on-surface">ExamBuddy</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary"
        >
          <span className="material-symbols-outlined">{isMobileMenuOpen ? 'close' : 'menu'}</span>
        </button>
      </header>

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
    </>
  );
}
