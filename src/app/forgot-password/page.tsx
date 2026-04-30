"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { motion } from 'framer-motion';

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [email, setEmail] = useState('');

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      });

      if (resetError) {
        setError(resetError.message);
      } else {
        setMessage("Verification link sent! Please check your inbox to reset your password.");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#fffcf9] text-[#1a1512] font-sans min-h-screen flex flex-col justify-center items-center p-4 overflow-hidden relative">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-1/4 -right-1/4 w-[600px] h-[600px] bg-[#f8e7d8] rounded-full opacity-30 blur-[120px]"></div>
        <div className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] bg-[#e8d5c4] rounded-full opacity-20 blur-[120px]"></div>
      </div>

      <main className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="group inline-flex flex-col items-center">
            <div className="w-12 h-12 bg-[#8a5100] rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-105 transition-transform duration-300">
              <span className="text-white font-serif text-2xl italic">S</span>
            </div>
            <h1 className="font-serif font-bold text-3xl text-[#2d1f14] tracking-tight mb-2">Scholarly Atelier</h1>
            <p className="text-[#8c7a6b] font-medium text-sm tracking-wide uppercase">Password Recovery System</p>
          </Link>
        </div>

        {/* Auth Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/80 backdrop-blur-xl border border-[#f1dfd1] rounded-3xl p-8 shadow-[0_30px_60px_-15px_rgba(45,31,20,0.1)]"
        >
          <div className="mb-8">
            <Link 
              href="/login" 
              className="inline-flex items-center gap-2 text-[#8a5100] hover:text-[#b06800] text-sm font-semibold mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>
            <h2 className="text-xl font-bold text-[#2d1f14]">Reset your password</h2>
            <p className="text-[#8c7a6b] text-sm mt-2">Enter your email and we'll send you a secure link to reset your credentials.</p>
          </div>

          {error && (
            <div className="p-4 rounded-xl text-sm font-medium mb-6 bg-red-50 text-red-600 border border-red-100 flex items-start gap-3">
              <span className="material-symbols-outlined text-sm mt-0.5">error</span>
              {error}
            </div>
          )}

          {message && (
            <div className="p-4 rounded-xl text-sm font-medium mb-6 bg-green-50 text-green-700 border border-green-100 flex items-start gap-3">
              <span className="material-symbols-outlined text-sm mt-0.5">check_circle</span>
              {message}
            </div>
          )}

          <form onSubmit={handleResetPassword} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b] ml-1">Work Email Address</label>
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

            <button 
              type="submit" 
              disabled={loading || !!message}
              className="w-full bg-[#8a5100] text-white font-bold py-4 px-6 rounded-2xl hover:bg-[#704200] active:scale-[0.98] transition-all shadow-[0_10px_20px_-5px_rgba(138,81,0,0.3)] flex items-center justify-center gap-3 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-[20px]">send</span>
              )}
              {loading ? "Processing..." : "Send Reset Link"}
            </button>
          </form>
        </motion.div>

        <p className="text-center text-[#8c7a6b] text-xs mt-8">
          Need help? Contact <a href="mailto:support@scholarlyatelier.com" className="text-[#8a5100] font-bold hover:underline">Support Team</a>
        </p>
      </main>
    </div>
  );
}
