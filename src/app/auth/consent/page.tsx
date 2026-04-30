"use client";

import React, { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';

/**
 * Consent Content
 * Handles secondary OAuth consent redirects or terms verification.
 */
function ConsentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  useEffect(() => {
    // If we have a code or error, this might be a misconfigured callback.
    // Redirect to the actual callback handler.
    if (searchParams.get('code') || searchParams.get('error')) {
      const params = searchParams.toString();
      router.replace(`/auth/callback?${params}`);
      return;
    }

    // Otherwise, wait a moment and send to dashboard
    const timer = setTimeout(() => {
      router.push('/dashboard');
    }, 3000);

    return () => clearTimeout(timer);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen bg-[#fffcf9] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#8a5100]/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#8a5100]/3 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white/80 backdrop-blur-xl border border-[#f1dfd1] rounded-[2.5rem] p-10 shadow-[0_40px_80px_-15px_rgba(45,31,20,0.12)] text-center relative z-10"
      >
        <div className="w-20 h-20 bg-[#8a5100]/10 rounded-3xl flex items-center justify-center mx-auto mb-8 relative">
          <ShieldCheck className="w-10 h-10 text-[#8a5100]" />
          <motion.div 
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-white flex items-center justify-center"
          >
            <CheckCircle2 className="w-3 h-3 text-white" />
          </motion.div>
        </div>

        <h1 className="font-serif text-3xl font-bold text-[#2d1f14] mb-4">Granting Access</h1>
        <p className="text-[#8c7a6b] mb-8 leading-relaxed">
          The Scholarly Atelier is finalizing your secure session. We are verifying academic protocols and establishing your intelligence environment.
        </p>

        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 px-6 py-3 bg-[#fcf8f5] rounded-2xl border border-[#f1dfd1]">
            <Loader2 className="w-4 h-4 text-[#8a5100] animate-spin" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#8a5100]">Synchronizing...</span>
          </div>
          <p className="text-[10px] text-[#8c7a6b] font-medium uppercase tracking-tighter">
            Establishing Secure Handshake with OAuth Provider
          </p>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Consent Page wrapped in Suspense for useSearchParams
 */
export default function ConsentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#fffcf9] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#8a5100] animate-spin" />
      </div>
    }>
      <ConsentContent />
    </Suspense>
  );
}

