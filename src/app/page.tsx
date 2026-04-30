import React from 'react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="bg-surface text-on-surface font-body antialiased selection:bg-tertiary-container selection:text-on-tertiary-container min-h-screen flex flex-col">
      {/* TopNavBar Shared Component */}
      <header className="bg-[#fff8f4]/60 backdrop-blur-xl docked full-width top-0 sticky z-50 border-b border-white/5 no-shadows glassmorphism-blur-16px w-full">
        <div className="flex justify-between items-center w-full px-8 md:px-12 h-20 max-w-[1440px] mx-auto">
          <Link href="/" className="text-2xl font-extrabold tracking-tighter text-[#8a5100] font-headline">Scholarly Atelier</Link>
          <nav className="hidden md:flex gap-8 items-center">
            <Link className="text-[#827569] font-medium font-headline text-sm hover:text-[#00bdfe] transition-all duration-300 ease-in-out scale-98-on-click transition-transform" href="#">Curriculum</Link>
            <Link className="text-[#827569] font-medium font-headline text-sm hover:text-[#00bdfe] transition-all duration-300 ease-in-out scale-98-on-click transition-transform" href="#">AI Tutor</Link>
            <Link className="text-[#827569] font-medium font-headline text-sm hover:text-[#00bdfe] transition-all duration-300 ease-in-out scale-98-on-click transition-transform" href="#">Practice</Link>
            <Link className="text-[#827569] font-medium font-headline text-sm hover:text-[#00bdfe] transition-all duration-300 ease-in-out scale-98-on-click transition-transform" href="#">Pricing</Link>
          </nav>
          <div className="flex gap-4 items-center">
            <Link href="/login" className="text-[#827569] font-medium font-headline text-sm hover:text-[#00bdfe] transition-all duration-300 ease-in-out">Log In</Link>
            <Link href="/register" className="text-orange-500 font-headline font-semibold tracking-tight text-sm hover:text-[#00bdfe] transition-all duration-300 ease-in-out scale-98-on-click transition-transform">Start Learning</Link>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="max-w-[1440px] mx-auto px-8 md:px-12 py-20 lg:py-32 flex flex-col lg:flex-row items-center gap-16 relative overflow-hidden">
          <div className="w-full lg:w-1/2 flex flex-col gap-8 z-10">
            <div className="flex flex-col gap-4">
              <span className="font-label label-md text-tertiary">The Scholarly Atelier</span>
              <h1 className="font-headline text-display-lg font-bold text-on-surface">
                Practice Smarter.<br />Score Higher.
              </h1>
            </div>
            <p className="font-body text-lg md:text-xl text-on-surface-variant max-w-xl leading-relaxed">
              Elevate your academic preparation with our elite AI engine. Experience bespoke, dynamically generated exam papers and instantaneous, NLP-driven answer evaluation that refines your mastery with surgical precision.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <Link href="/register" className="gradient-btn text-on-primary font-headline font-semibold text-sm px-8 py-4 rounded-md hover:opacity-90 transition-opacity">
                Start Learning
              </Link>
              <button className="border border-outline-variant/30 bg-surface-container-lowest text-primary font-headline font-semibold text-sm px-8 py-4 rounded-md hover:bg-surface-container-low transition-colors">
                See How It Works
              </button>
            </div>
          </div>
          <div className="w-full lg:w-1/2 relative h-[500px] flex justify-end">
            {/* Intentional Asymmetry & Layering */}
            <div className="absolute right-0 top-10 w-3/4 h-[400px] bg-surface-container-high rounded-xl -z-10 transform translate-x-4 translate-y-4"></div>
            <img 
              alt="Student studying with advanced technology interface" 
              className="w-4/5 h-[450px] object-cover rounded-xl glass-panel relative z-10" 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAK3YdrJNLW84f9F0QnDYxHSoIXc_2rhCqmfJYAj1S9iUwgPWgKicKFikuzvXE-WihCCzqcbnwXUZA9g9YpvB2vRWGyJje8crEcrxdczhNbE9MfT7TAxj55cNa9kg-5zxZflWPiot_bNDz08RDZ9NOeQt69V2bF83ARu7kXX-5i2xtRlpNU84bZNK1s61Tbq6vHqLh9FsBQj2Tj2lj6pEyxU9nEbKzBE6PzLcD3SHgfky8YV8DzbmxI8KbY_6THxSAUJOLoEzdnnTS2" 
            />
          </div>
        </section>

        {/* Features Section */}
        <section className="bg-surface-container-low py-24">
          <div className="max-w-[1440px] mx-auto px-8 md:px-12 flex flex-col gap-16">
            <div className="flex flex-col gap-2 max-w-2xl">
              <h2 className="font-headline text-4xl font-bold tracking-tight text-on-surface">The Intelligence Engine</h2>
              <p className="font-body text-on-surface-variant text-lg">Curated tools designed to transcend traditional rote learning.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Feature Card 1 */}
              <div className="bg-surface-container-lowest pt-8 pb-8 pl-6 pr-12 rounded-xl glass-panel group hover:bg-surface-bright transition-colors duration-300">
                <div className="w-12 h-12 bg-surface-container-low rounded-lg flex items-center justify-center mb-6 text-tertiary">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: '"FILL" 1' }}>neurology</span>
                </div>
                <h3 className="font-headline text-xl font-bold text-on-surface mb-3">Question Generation</h3>
                <p className="font-body text-on-surface-variant leading-relaxed text-sm">
                  Dynamic synthesis of complex problem sets tailored to your specific cognitive gaps, ensuring no two practice sessions are ever identical.
                </p>
              </div>
              {/* Feature Card 2 */}
              <div className="bg-surface-container-lowest pt-8 pb-8 pl-6 pr-12 rounded-xl glass-panel group hover:bg-surface-bright transition-colors duration-300 mt-0 md:mt-8">
                <div className="w-12 h-12 bg-surface-container-low rounded-lg flex items-center justify-center mb-6 text-tertiary">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: '"FILL" 1' }}>plagiarism</span>
                </div>
                <h3 className="font-headline text-xl font-bold text-on-surface mb-3">Answer Evaluation</h3>
                <p className="font-body text-on-surface-variant leading-relaxed text-sm">
                  Sophisticated linguistic models dissect your subjective responses, offering granular critique on syntax, core concepts, and deductive logic.
                </p>
              </div>
              {/* Feature Card 3 */}
              <div className="bg-surface-container-lowest pt-8 pb-8 pl-6 pr-12 rounded-xl glass-panel group hover:bg-surface-bright transition-colors duration-300 mt-0 md:mt-16">
                <div className="w-12 h-12 bg-surface-container-low rounded-lg flex items-center justify-center mb-6 text-tertiary">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: '"FILL" 1' }}>monitoring</span>
                </div>
                <h3 className="font-headline text-xl font-bold text-on-surface mb-3">Score Predictor</h3>
                <p className="font-body text-on-surface-variant leading-relaxed text-sm">
                  Predictive analytics benchmark your progressive data against historical institutional standards to accurately forecast your final examination percentile.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Subjects & Classes Section */}
        <section className="max-w-[1440px] mx-auto px-8 md:px-12 py-24 flex flex-col gap-16">
          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-4xl font-bold tracking-tight text-on-surface">Curated Disciplines</h2>
            <p className="font-body text-on-surface-variant text-lg">Comprehensive mastery across core academic pillars.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Subject Card: Mathematics */}
            <div className="relative bg-surface-container-high p-10 rounded-xl overflow-hidden min-h-[300px] flex flex-col justify-end group">
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10"></div>
              <img 
                alt="Mathematics" 
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCClRjc9DBhSUszR2QYGa8Ia6rbge2KniyAeRs0-s-X73eJaRMv3kegrJlgB7suIalRmlaSu9BvSv7W2KAy5QUSCZqX3BXmFn_1CukdUKlsEaUlSaBVKsJvU8ltxCV8rsuIHTbvp9QAqcOQidcQqk9MaKMM1TIz8TqoL6XD_TknpIZdpQCCspfo6KiVqloChQJ_SzpGA5RFLAgP0PMddhqi3WgKXVfcuq7Khl8OMWaAXT1bttf0Yxxzvt0EEooDWSb_TERBFjW5VbHY" 
              />
              <div className="relative z-20">
                <span className="bg-tertiary-container text-on-tertiary-container font-label text-xs uppercase tracking-widest px-3 py-1 rounded-sm mb-4 inline-block">Analytical Core</span>
                <h3 className="font-headline text-3xl font-bold text-white">Mathematics</h3>
              </div>
            </div>
            {/* Subject Card: Science */}
            <div className="relative bg-surface-container-highest p-10 rounded-xl overflow-hidden min-h-[300px] flex flex-col justify-end group">
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10"></div>
              <img 
                alt="Science" 
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-in-out" 
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAk_bCQWcRFfVu9qJzvymnA0O5snqKyMAnENIkQ_H8H_G8Ib6Bu-_hqcPigkRvYaUKUxBJHlFms69j6SVgepmpO5ByyPaw9oW-1eaikG0wgOKbI5l_QYX3h79NzPLFS7NDAA9GQVL1LNJ65z65mFAxHTYIylelD2O-c2EM_fjcEClOuQMbZm4dOQeB_kM9aeIXoAayEnU-XUa5XuSh1IRWnEPPRcKaV40Ra_H5_9DtVcoM0mQ01fjqKz_t1E2PcDzGOmaaIhZGYAXqK" 
              />
              <div className="relative z-20">
                <span className="bg-tertiary-container text-on-tertiary-container font-label text-xs uppercase tracking-widest px-3 py-1 rounded-sm mb-4 inline-block">Empirical Core</span>
                <h3 className="font-headline text-3xl font-bold text-white">Science</h3>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-6 mt-8">
            <h4 className="font-headline text-xl font-semibold text-on-surface">Academic Levels</h4>
            <div className="flex flex-wrap gap-4">
              {['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'].map((level) => (
                <div key={level} className="px-6 py-3 rounded-full bg-surface-container-high text-on-surface-variant font-label label-md hover:bg-surface-container-highest cursor-pointer transition-colors">
                  {level}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer Shared Component */}
      <footer className="bg-[#fff1e6] w-full py-16 px-12 max-w-[1440px] mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="font-headline font-bold text-[#8a5100] text-lg">Scholarly Atelier</div>
        <nav className="flex flex-wrap gap-6 justify-center">
          <Link className="font-label text-xs uppercase tracking-widest text-[#827569] hover:text-[#00bdfe] hover:underline underline-offset-8 opacity-80 hover:opacity-100 transition-opacity" href="#">Privacy</Link>
          <Link className="font-label text-xs uppercase tracking-widest text-[#827569] hover:text-[#00bdfe] hover:underline underline-offset-8 opacity-80 hover:opacity-100 transition-opacity" href="#">Terms</Link>
          <Link className="font-label text-xs uppercase tracking-widest text-[#827569] hover:text-[#00bdfe] hover:underline underline-offset-8 opacity-80 hover:opacity-100 transition-opacity" href="#">Research</Link>
          <Link className="font-label text-xs uppercase tracking-widest text-[#827569] hover:text-[#00bdfe] hover:underline underline-offset-8 opacity-80 hover:opacity-100 transition-opacity" href="#">Institutional Access</Link>
        </nav>
        <div className="text-[#9d6d3b] font-label text-xs uppercase tracking-widest text-center md:text-right max-w-sm">
          © 2026 Scholarly Atelier. The Private Studio for AI-Driven Excellence.
        </div>
      </footer>
    </div>
  );
}
