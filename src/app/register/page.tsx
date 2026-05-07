"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { motion } from 'framer-motion';

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [classLevel, setClassLevel] = useState('10');
  const [board, setBoard] = useState('CBSE');

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || "Failed to sign in with Google");
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      // 1. Register via API (which auto-confirms email)
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          class_level: classLevel,
          board: board,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Registration failed');
      }

      // 2. Automatically sign in after successful registration
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }

  };

  return (
    <div className="bg-[#fffcf9] text-[#1a1512] font-sans min-h-screen flex flex-col justify-center items-center p-4 overflow-hidden relative py-12">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-1/4 -right-1/4 w-[600px] h-[600px] bg-[#f8e7d8] rounded-full opacity-30 blur-[120px]"></div>
        <div className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] bg-[#e8d5c4] rounded-full opacity-20 blur-[120px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(#8a5100_0.5px,transparent_0.5px)] [background-size:24px_24px] opacity-[0.03]"></div>
      </div>

      <main className="w-full max-w-lg relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="group inline-flex flex-col items-center">
            <div className="w-14 h-14 bg-[#8a5100] rounded-2xl flex items-center justify-center mb-4 shadow-[0_15px_30px_-5px_rgba(138,81,0,0.3)] group-hover:scale-105 transition-all duration-500 group-hover:rotate-3">
              <span className="text-white font-serif text-3xl italic">E</span>
            </div>
            <h1 className="font-serif font-bold text-4xl text-[#2d1f14] tracking-tight mb-2">ExamBuddy</h1>
            <p className="text-[#8c7a6b] font-medium text-sm tracking-[0.2em] uppercase">Academic Enrolment Portal</p>
          </Link>
        </div>

        {/* Auth Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/80 backdrop-blur-xl border border-[#f1dfd1] rounded-[2.5rem] p-10 shadow-[0_40px_80px_-15px_rgba(45,31,20,0.12)]"
        >
          {/* Tabs */}
          <div className="flex p-1.5 mb-10 bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl relative">
            <Link 
              href="/login"
              className="flex-1 py-3 text-center text-sm font-bold transition-all rounded-xl z-10 text-[#8c7a6b] hover:text-[#2d1f14]"
            >
              Log In
            </Link>
            <button 
              className="flex-1 py-3 text-center text-sm font-bold transition-all rounded-xl z-10 bg-white text-[#8a5100] shadow-sm"
            >
              Register
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-2xl text-sm font-medium mb-8 bg-red-50 text-red-600 border border-red-100 flex items-start gap-3">
              <span className="material-symbols-outlined text-sm mt-0.5">error</span>
              {error}
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleRegister} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b] ml-1">Full Name</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b] group-focus-within:text-[#8a5100] transition-colors">
                    <span className="material-symbols-outlined text-[20px]">person</span>
                  </div>
                  <input 
                    required
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Scholar Name"
                    className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] placeholder:text-[#8c7a6b]/50 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b] ml-1">Academic Level</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b] group-focus-within:text-[#8a5100] transition-colors pointer-events-none">
                    <span className="material-symbols-outlined text-[20px]">school</span>
                  </div>
                  <select 
                    value={classLevel}
                    onChange={(e) => setClassLevel(e.target.value)}
                    className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] font-medium appearance-none"
                  >
                    {[5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                      <option key={num} value={num.toString()}>Grade {num}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b] ml-1">Email Identifier</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b] group-focus-within:text-[#8a5100] transition-colors">
                  <span className="material-symbols-outlined text-[20px]">mail</span>
                </div>
                <input 
                  required
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="scholar@institution.edu"
                  className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] placeholder:text-[#8c7a6b]/50 font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b] ml-1">Create Password</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b] group-focus-within:text-[#8a5100] transition-colors">
                    <span className="material-symbols-outlined text-[20px]">lock_open</span>
                  </div>
                  <input 
                    required
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] placeholder:text-[#8c7a6b]/50 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b] ml-1">Verify Password</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b] group-focus-within:text-[#8a5100] transition-colors">
                    <span className="material-symbols-outlined text-[20px]">lock_reset</span>
                  </div>
                  <input 
                    required
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] placeholder:text-[#8c7a6b]/50 font-medium"
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#8a5100] text-white font-bold py-5 px-6 rounded-2xl hover:bg-[#704200] active:scale-[0.98] transition-all shadow-[0_15px_30px_-5px_rgba(138,81,0,0.3)] flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? "Creating Credentials..." : "Initiate Enrolment"}
            </button>

            <div className="relative flex items-center py-4">
              <div className="flex-grow border-t border-[#f1dfd1]"></div>
              <span className="flex-shrink-0 mx-4 text-[#8c7a6b] font-bold text-[9px] uppercase tracking-[0.3em]">External Auth</span>
              <div className="flex-grow border-t border-[#f1dfd1]"></div>
            </div>

            <button 
              type="button" 
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full border border-[#f1dfd1] bg-white text-[#2d1f14] font-bold py-4 px-6 rounded-2xl hover:bg-[#fcf8f5] transition-all flex items-center justify-center gap-4 active:scale-[0.98] disabled:opacity-50"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
              </svg>
              Google Gateway
            </button>
          </form>
        </motion.div>

        <p className="text-center text-[#8c7a6b] text-xs mt-10">
          Already verified? <Link href="/login" className="text-[#8a5100] font-bold hover:underline">Access ExamBuddy</Link>
        </p>
      </main>
    </div>
  );
}

