import { Link } from 'react-router-dom';

export function PrivacyPolicy() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-background-dark/80 backdrop-blur-md sticky top-0 z-50 px-6 md:px-20 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">shield_lock</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Redact<span className="text-primary">o</span></h2>
        </Link>
        <nav className="hidden md:flex items-center gap-8">
          <Link to="/how-it-works" className="text-sm font-medium hover:text-primary transition-colors">How it works</Link>
          <Link to="/" className="text-sm font-medium hover:text-primary transition-colors">Home</Link>
        </nav>
      </header>

      <main className="flex-1 px-6 py-12 md:py-16 max-w-2xl mx-auto w-full">
        <h1 className="text-3xl font-bold mb-6">Privacy Policy</h1>
        <div className="space-y-6 text-slate-600 dark:text-slate-400 text-sm">
          <p>Last updated: 2024.</p>
          <p>
            Redacto is designed with privacy in mind. When you use the <strong>Inspect</strong> tool, your PDF is processed entirely in your browser. We do not receive or store it.
          </p>
          <p>
            When you use the <strong>Redact</strong> tool, you upload a PDF to our servers so we can generate page images for you to redact. These files and images are used only to provide the service and are not retained after your session ends or after you export your redacted PDF. We do not use your documents for training, analytics, or any purpose other than fulfilling your request.
          </p>
          <p>
            We do not sell your data. We may collect minimal usage data (e.g. that the app was used) for operational and security purposes. If we change this policy, we will update this page.
          </p>
          <p>
            For questions about privacy, contact us through the channels provided in the app.
          </p>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">shield_lock</span>
            <span className="font-bold">Redacto</span>
          </div>
          <div className="flex gap-8 text-sm font-medium text-slate-500">
            <Link to="/privacy" className="text-primary">Privacy Policy</Link>
          </div>
          <div className="text-sm text-slate-400">
            © 2024 Redacto. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
