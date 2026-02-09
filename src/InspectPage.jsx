import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { runInspection } from './inspectPdf';

export function InspectPage() {
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  async function run() {
    if (!file) return;
    setError(null);
    setReport(null);
    setRunning(true);
    try {
      const result = await runInspection(file);
      setReport(result);
    } catch (err) {
      setError(err?.message || 'Inspection failed');
    } finally {
      setRunning(false);
    }
  }

  function onFile(f) {
    const chosen = f && f.type === 'application/pdf' ? f : null;
    setFile(chosen);
    setError(null);
    setReport(null);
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

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <header className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-background-dark/80 backdrop-blur-md sticky top-0 z-50 px-6 md:px-20 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">shield_lock</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Redact<span className="text-primary">o</span></h2>
        </Link>
        <Link to="/" className="text-sm font-medium hover:text-primary transition-colors">Home</Link>
      </header>

      <main className="flex-1 px-6 py-10 max-w-2xl mx-auto w-full">
        <h1 className="text-2xl font-bold mb-2">PDF Inspector</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-8">
          See what is inside a PDF: text, fonts, images, metadata, annotations, and revision history. Read-only; the file is never changed.
        </p>

        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors mb-6 ${dragOver ? 'border-primary/50 bg-primary/5' : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50'}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={() => setDragOver(false)}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          <span className="material-symbols-outlined text-4xl text-slate-400 dark:text-slate-500 mb-2 block">description</span>
          {file ? (
            <p className="text-slate-700 dark:text-slate-200 font-medium">{file.name}</p>
          ) : (
            <p className="text-slate-500 dark:text-slate-400">Drop a PDF here or click to choose</p>
          )}
        </div>

        <button
          type="button"
          onClick={run}
          disabled={!file || running}
          className="w-full h-14 bg-primary text-white rounded-lg font-bold text-lg hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none transition-all mb-8"
        >
          {running ? 'Inspecting…' : 'Run inspection'}
        </button>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            {error}
          </div>
        )}

        {report && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-4">Inspection report</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">Pages: {report.pages}</p>

            <div className="space-y-5">
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Text</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{report.text.summary}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Fonts</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{report.fonts.summary}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Images</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{report.images.summary}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Metadata</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{report.metadata.summary}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Annotations</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{report.annotations.summary}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Revisions</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{report.revisions.summary}</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
