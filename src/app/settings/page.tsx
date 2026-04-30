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

function SettingCard({ 
  title, 
  description, 
  icon,
  children 
}: { 
  title: string, 
  description: string, 
  icon: string,
  children: React.ReactNode 
}) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/40 backdrop-blur-md rounded-[2.5rem] border border-primary/5 p-8 lg:p-10 flex flex-col md:flex-row md:items-center justify-between gap-8 hover:border-primary/20 transition-all group shadow-sm"
    >
      <div className="flex items-center gap-8">
        <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center text-primary border border-primary/10 shrink-0">
          <span className="material-symbols-outlined text-[32px]">{icon}</span>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold text-on-surface tracking-tight font-headline">{title}</h3>
          <p className="text-on-surface/40 text-sm font-medium font-body leading-relaxed max-w-md">
            {description}
          </p>
        </div>
      </div>
      <div className="shrink-0">
        {children}
      </div>
    </motion.div>
  );
}

// --- Main Component ---

export default function Settings() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, loading: userLoading } = useUser();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Settings state
  const [fullName, setFullName] = useState('');
  const [notifications, setNotifications] = useState(true);
  const [aiMode, setAiMode] = useState('Standard');

  useEffect(() => {
    if (!userLoading && !user) router.push('/login');
    if (profile) {
      setFullName(profile.full_name || '');
    }
  }, [user, userLoading, profile, router]);

  const handleSignOut = async () => {
    localStorage.removeItem('fake_user_id');
    window.dispatchEvent(new Event('auth-change'));
    router.push('/');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: fullName })
        .eq('id', user?.id);
      
      if (error) throw error;
      // Success toast or feedback would go here
    } catch (err) {
      console.error('Error updating profile:', err);
    } finally {
      setSaving(false);
    }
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
          <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.4em] animate-pulse">Consulting Atelier</p>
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
            <p className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.2em] opacity-40">Private Research Studio</p>
          </div>
        </div>
        
        <nav className="flex-1 flex flex-col gap-2">
          <SidebarLink href="/dashboard" icon="dashboard" label="Dashboard" />
          <SidebarLink href="/progress" icon="monitoring" label="My Progress" />
          <SidebarLink href="/history" icon="history" label="Exam History" />
          <div className="h-px bg-primary/5 my-6 mx-2"></div>
          <SidebarLink href="/settings" icon="settings" label="Settings" active />
          <SidebarLink href="/help" icon="help_center" label="Help Center" />
        </nav>

        <div className="mt-auto pt-6 flex flex-col gap-4">
          <div className="px-6 py-4 bg-primary/5 rounded-2xl border border-primary/10">
            <p className="text-[8px] font-black font-headline text-primary/30 uppercase tracking-[0.3em] mb-1">Session Identity</p>
            <p className="text-[10px] font-mono text-primary/60 truncate font-medium">
              {user?.id || 'UNAUTHENTICATED'}
            </p>
          </div>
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
        <div className="max-w-4xl mx-auto space-y-16">
          
          {/* Header Section */}
          <header className="space-y-4">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3 px-4 py-1.5 rounded-full bg-primary/5 border border-primary/10 w-fit"
            >
              <span className="material-symbols-outlined text-[14px] text-primary">tune</span>
              <span className="text-[10px] font-bold font-headline text-primary uppercase tracking-[0.3em]">Personal Atelier</span>
            </motion.div>
            <h1 className="text-5xl lg:text-6xl font-bold text-on-surface tracking-tighter font-headline leading-tight">Preferences</h1>
            <p className="text-on-surface/50 text-xl font-medium max-w-2xl font-body leading-relaxed">
              Tailor your cognitive environment. Adjust the synthesis parameters and system behavior to match your scholarly goals.
            </p>
          </header>

          {/* Settings Sections */}
          <div className="space-y-8 pb-24">
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Profile Configuration</span>
              <div className="h-px w-full bg-primary/5"></div>
            </div>

            <SettingCard 
              title="Full Name" 
              description="Your academic identity across the platform. This will be used in certificates and reports."
              icon="person"
            >
              <div className="flex gap-4">
                <input 
                  type="text" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-white/50 border border-primary/10 rounded-xl px-6 py-4 text-sm focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/20 min-w-[240px] transition-all font-body"
                  placeholder="Scholar Name"
                />
                <button 
                  onClick={handleSave}
                  disabled={saving || fullName === profile?.full_name}
                  className="px-8 py-4 bg-primary text-white rounded-xl font-bold font-headline text-sm shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-30 disabled:hover:scale-100"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </SettingCard>

            <div className="flex items-center gap-4 pt-8">
              <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Synthesis Parameters</span>
              <div className="h-px w-full bg-primary/5"></div>
            </div>

            <SettingCard 
              title="AI Difficulty Mode" 
              description="Set the default cognitive challenge for AI-generated assessments."
              icon="psychology"
            >
              <div className="flex p-1.5 bg-primary/5 rounded-2xl border border-primary/10">
                {['Standard', 'Moderate', 'Elite'].map((mode) => (
                  <button 
                    key={mode}
                    onClick={() => setAiMode(mode)}
                    className={cn(
                      "px-6 py-3 rounded-xl text-xs font-bold font-headline uppercase tracking-wider transition-all",
                      aiMode === mode ? "bg-white text-primary shadow-sm" : "text-on-surface/40 hover:text-primary"
                    )}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </SettingCard>

            <SettingCard 
              title="Push Notifications" 
              description="Receive temporal alerts for scheduled assessments and mastery updates."
              icon="notifications_active"
            >
              <button 
                onClick={() => setNotifications(!notifications)}
                className={cn(
                  "w-14 h-8 rounded-full transition-all duration-300 relative",
                  notifications ? "bg-primary" : "bg-on-surface/10"
                )}
              >
                <motion.div 
                  animate={{ x: notifications ? 26 : 4 }}
                  className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-sm"
                />
              </button>
            </SettingCard>

            <div className="flex items-center gap-4 pt-8">
              <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">System Security</span>
              <div className="h-px w-full bg-primary/5"></div>
            </div>

            <SettingCard 
              title="Account Deletion" 
              description="Permanently purge your academic records and profile data from the archive."
              icon="delete_forever"
            >
              <button className="px-8 py-4 border border-red-200 text-red-600 rounded-xl font-bold font-headline text-sm hover:bg-red-50 transition-all">
                Purge Data
              </button>
            </SettingCard>

            <div className="flex items-center gap-4 pt-8">
              <span className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.4em] shrink-0">Development Support</span>
              <div className="h-px w-full bg-primary/5"></div>
            </div>

            <SettingCard 
              title="System Identifier" 
              description="Your unique cryptographic identifier in the Scholarly ecosystem. Share this only with trusted administrators."
              icon="fingerprint"
            >
              <div className="flex items-center gap-3 bg-primary/5 px-4 py-3 rounded-xl border border-primary/10">
                <code className="text-[12px] font-mono text-primary font-medium tracking-tight">
                  {user?.id || 'ANONYMOUS_SESSION'}
                </code>
                <button 
                  onClick={() => {
                    if (user?.id) navigator.clipboard.writeText(user.id);
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-primary/10 transition-colors text-primary"
                >
                  <span className="material-symbols-outlined text-[18px]">content_copy</span>
                </button>
              </div>
            </SettingCard>
          </div>

          {/* Footer */}
          <footer className="pt-12 pb-8 border-t border-primary/5 flex flex-col md:flex-row justify-between items-center gap-6">
              <p className="text-[10px] font-bold font-headline text-primary/30 uppercase tracking-[0.3em]">
                © 2026 SCHOLARLY ATELIER. THE PRIVATE RESEARCH STUDIO.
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
