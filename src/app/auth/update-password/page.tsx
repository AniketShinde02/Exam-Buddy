"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password
      });

      if (updateError) {
        setError(updateError.message);
      } else {
        router.push('/login?message=Password updated successfully. Please login.');
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#fffcf9] text-[#1a1512] font-sans min-h-screen flex flex-col justify-center items-center p-4 overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-1/4 -right-1/4 w-[600px] h-[600px] bg-[#f8e7d8] rounded-full opacity-30 blur-[120px]"></div>
        <div className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] bg-[#e8d5c4] rounded-full opacity-20 blur-[120px]"></div>
      </div>

      <main className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-[#8a5100] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-white font-serif text-3xl italic">S</span>
          </div>
          <h1 className="font-serif font-bold text-3xl text-[#2d1f14]">Update Credentials</h1>
          <p className="text-[#8c7a6b] text-sm mt-2">Secure your account with a new master password.</p>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/80 backdrop-blur-xl border border-[#f1dfd1] rounded-3xl p-8 shadow-xl"
        >
          {error && (
            <div className="p-4 rounded-xl text-sm font-medium mb-6 bg-red-50 text-red-600 border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b]">New Password</label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b]">
                  <span className="material-symbols-outlined text-[20px]">lock_open</span>
                </div>
                <input 
                  required
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] font-medium"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#8c7a6b]">Confirm New Password</label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8c7a6b]">
                  <span className="material-symbols-outlined text-[20px]">lock_reset</span>
                </div>
                <input 
                  required
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#fcf8f5] border border-[#f1dfd1] rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-[#8a5100]/5 focus:border-[#8a5100] outline-none transition-all text-[#2d1f14] font-medium"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#8a5100] text-white font-bold py-4 px-6 rounded-2xl hover:bg-[#704200] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
