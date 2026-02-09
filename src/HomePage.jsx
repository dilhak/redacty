import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-background-dark/80 backdrop-blur-md sticky top-0 z-50 px-6 md:px-20 py-6">
        <div className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">shield_lock</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Redact<span className="text-primary">o</span></h2>
        </div>
        <nav className="hidden md:flex items-center gap-8">
          <Link to="/how-it-works" className="text-sm font-medium hover:text-primary transition-colors">How it works</Link>
        </nav>
        <div className="flex items-center gap-4">
          <button type="button" className="px-4 py-2 text-sm font-semibold hover:text-primary transition-colors">Login</button>
          <button type="button" className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-bold shadow-lg shadow-primary/20 hover:brightness-110 transition-all">Sign Up Free</button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 md:py-20">
        <div className="max-w-3xl text-center mb-16">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
            Secure Your Documents <br />
            <span className="text-primary">Without Leaving the Browser</span>
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            Professional-grade privacy tools for redacting sensitive PII and inspecting hidden document metadata.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl">
          {/* Redact Card */}
          <div className="group relative flex flex-col items-center p-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl transition-all hover:-translate-y-1 hover:shadow-2xl hover:border-primary/30">
            <div className="w-20 h-20 mb-6 flex items-center justify-center rounded-full bg-primary/10 text-primary">
              <span className="material-symbols-outlined text-5xl">visibility_off</span>
            </div>
            <h3 className="text-2xl font-bold mb-3">Redact PDF</h3>
            <p className="text-center text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
              Permanently black out or remove text and images. Scrub sensitive PII, names, and financial data for safe sharing.
            </p>
            <div className="w-full flex flex-col gap-4">
              <Link
                to="/redact"
                className="w-full h-14 bg-primary text-white rounded-lg font-bold text-lg hover:brightness-110 shadow-lg shadow-primary/20 transition-all flex items-center justify-center"
              >
                Start Redacting
              </Link>
            </div>
          </div>

          {/* Inspect Card */}
          <div className="group relative flex flex-col items-center p-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl transition-all hover:-translate-y-1 hover:shadow-2xl hover:border-primary/30">
            <div className="w-20 h-20 mb-6 flex items-center justify-center rounded-full bg-primary/10 text-primary">
              <span className="material-symbols-outlined text-5xl">search_insights</span>
            </div>
            <h3 className="text-2xl font-bold mb-3">Inspect PDF</h3>
            <p className="text-center text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
              See what is inside a PDF: text, fonts, images, metadata, annotations, and revision history. Read-only.
            </p>
            <div className="w-full flex flex-col gap-4">
              <Link
                to="/inspect"
                className="w-full h-14 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-lg font-bold text-lg hover:opacity-90 transition-all flex items-center justify-center"
              >
                Start Inspection
              </Link>
            </div>
          </div>
        </div>

        {/* Trust Badge */}
        <div className="mt-20 flex flex-col items-center gap-6 text-center">
          <div className="flex items-center gap-3 px-4 py-2 bg-green-500/10 text-green-600 dark:text-green-400 rounded-full text-sm font-semibold border border-green-500/20">
            <span className="material-symbols-outlined text-lg">verified_user</span>
            100% Client-Side Processing. Your data never leaves your computer.
          </div>
          <div className="flex flex-wrap justify-center gap-8 opacity-40 grayscale contrast-125">
            <span className="text-xl font-bold">FINANCE CORP</span>
            <span className="text-xl font-bold">LEGAL ASSOCIATES</span>
            <span className="text-xl font-bold">TECH VENTURES</span>
            <span className="text-xl font-bold">HEALTH SECURE</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">shield_lock</span>
            <span className="font-bold">Redacto</span>
          </div>
          <div className="flex gap-8 text-sm font-medium text-slate-500">
            <Link to="/privacy" className="hover:text-primary">Privacy Policy</Link>
          </div>
          <div className="text-sm text-slate-400">
            © 2024 Redacto. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
