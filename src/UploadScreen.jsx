import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';

const API = '/api';

export function UploadScreen({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setLoading(true);
    const form = new FormData();
    form.append('pdf', file);
    try {
      const res = await fetch(`${API}/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail ? `${data.error}: ${data.detail}` : (data.error || 'Upload failed'));
      onUploaded(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function onFile(f) {
    const chosen = f && f.type === 'application/pdf' ? f : null;
    setFile(chosen);
    setError(null);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    onFile(e.dataTransfer.files?.[0]);
  }

  function handleDragOver(e) {
    e.preventDefault();
    setDragOver(true);
  }

  function handleDragLeave() {
    setDragOver(false);
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* Header — same as homepage */}
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-background-dark/80 backdrop-blur-md sticky top-0 z-50 px-6 md:px-20 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">shield_lock</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Redact<span className="text-primary">o</span></h2>
        </Link>
        <nav className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-sm font-medium hover:text-primary transition-colors">Back to home</Link>
        </nav>
        <div className="flex items-center gap-4">
          <Link to="/" className="px-4 py-2 text-sm font-semibold hover:text-primary transition-colors">Home</Link>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 md:py-20">
        <div className="w-full max-w-lg">
          <div className="group relative flex flex-col items-center p-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="w-20 h-20 mb-6 flex items-center justify-center rounded-full bg-primary/10 text-primary">
              <span className="material-symbols-outlined text-5xl">visibility_off</span>
            </div>
            <h3 className="text-2xl font-bold mb-3">Redact PDF</h3>
            <p className="text-center text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
              Upload a PDF to redact by drawing boxes on each page. Export returns an image-only PDF.
            </p>
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`flex flex-col items-center justify-center w-full aspect-[16/6] border-2 border-dashed rounded-xl cursor-pointer transition-colors bg-slate-50 dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 hover:border-primary/50 group-hover:border-primary/50 ${dragOver ? 'border-primary/50 bg-primary/5' : ''}`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => onFile(e.target.files?.[0] ?? null)}
                  disabled={loading}
                  className="sr-only"
                  aria-hidden
                />
                {file ? (
                  <div className="flex flex-col items-center gap-1 text-primary">
                    <span className="material-symbols-outlined text-3xl">description</span>
                    <span className="text-sm font-medium truncate max-w-[90%]">{file.name}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-400 dark:text-slate-500">
                    <span className="material-symbols-outlined text-3xl">upload_file</span>
                    <span className="text-xs font-medium uppercase tracking-wider">Drop PDF or click to select</span>
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={!file || loading}
                className="w-full h-14 bg-primary text-white rounded-lg font-bold text-lg hover:brightness-110 shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Uploading…' : 'Upload PDF'}
              </button>
            </form>
            {error && <p className="text-red-500 dark:text-red-400 text-sm mt-4 text-center">{error}</p>}
          </div>
        </div>
      </main>

      {/* Footer — same as homepage */}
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
