import { useState, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API = '/api';

export function RedactViewer({ session, onClose, warningText }) {
  const { sessionId, pageCount, pages } = session;
  const [currentPage, setCurrentPage] = useState(0);
  const [redactions, setRedactions] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportMetadata, setExportMetadata] = useState({ title: '', author: '', producer: 'Redacto' });
  const [drag, setDrag] = useState(null);
  const [pageInput, setPageInput] = useState(String(currentPage + 1));
  const [redactionColor, setRedactionColor] = useState('black');
  const [isRedacting, setIsRedacting] = useState(false);
  const containerRef = useRef(null);
  const overlayRef = useRef(null);

  const page = pages[currentPage];
  const pageRedactions = redactions.filter((r) => r.pageIndex === currentPage);

  useEffect(() => {
    setPageInput(String(currentPage + 1));
  }, [currentPage]);

  const toImageCoords = useCallback(
    (clientX, clientY) => {
      if (!containerRef.current || !page) return null;
      const rect = containerRef.current.getBoundingClientRect();
      const scaleX = page.width / rect.width;
      const scaleY = page.height / rect.height;
      const scale = Math.min(scaleX, scaleY);
      const offsetX = (rect.width - page.width / scale) / 2;
      const offsetY = (rect.height - page.height / scale) / 2;
      const x = (clientX - rect.left - offsetX) * scale;
      const y = (clientY - rect.top - offsetY) * scale;
      if (x < 0 || x > page.width || y < 0 || y > page.height) return null;
      return { x: Math.round(x), y: Math.round(y) };
    },
    [page]
  );

  const handlePointerDown = useCallback(
    (e) => {
      if (!isRedacting) return;
      const pt = toImageCoords(e.clientX, e.clientY);
      if (pt) setDrag({ start: pt, current: pt });
    },
    [toImageCoords, isRedacting]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!drag) return;
      const pt = toImageCoords(e.clientX, e.clientY) || drag.current;
      setDrag((d) => (d ? { ...d, current: pt } : null));
    },
    [drag, toImageCoords]
  );

  const handlePointerUp = useCallback(() => {
    if (!drag) return;
    const { start, current } = drag;
    const x = Math.min(start.x, current.x);
    const y = Math.min(start.y, current.y);
    const width = Math.abs(current.x - start.x);
    const height = Math.abs(current.y - start.y);
    setDrag(null);
    if (width < 4 || height < 4) return;
    setRedactions((prev) => [...prev, { pageIndex: currentPage, x, y, width, height, color: redactionColor }]);
  }, [drag, currentPage, redactionColor]);

  useEffect(() => {
    const onUp = () => setDrag(null);
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setCurrentPage((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setCurrentPage((p) => Math.min(pageCount - 1, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, pageCount]);

  const undo = () => {
    const idx = redactions.map((r) => r.pageIndex).lastIndexOf(currentPage);
    if (idx === -1) return;
    setRedactions((prev) => prev.slice(0, idx).concat(prev.slice(idx + 1)));
  };

  const clearPage = () => setRedactions((prev) => prev.filter((r) => r.pageIndex !== currentPage));

  const hasUndo = redactions.some((r) => r.pageIndex === currentPage);
  const hasPageRedactions = redactions.some((r) => r.pageIndex === currentPage);

  function openExportModal() {
    setExportMetadata((m) => ({ ...m, producer: m.producer || 'Redacto' }));
    setShowExportModal(true);
  }

  async function confirmExport() {
    const producer = (exportMetadata.producer || '').trim() || 'Redacto';
    if (!/Redacto/i.test(producer)) {
      alert('Producer must contain "Redacto".');
      return;
    }
    setShowExportModal(false);
    setExporting(true);
    try {
      const res = await fetch(`${API}/session/${sessionId}/redact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          redactions: redactions.map(({ pageIndex, x, y, width, height, color }) => ({ pageIndex, x, y, width, height, color: color || 'black' })),
          metadata: {
            title: (exportMetadata.title || '').trim() || undefined,
            author: (exportMetadata.author || '').trim() || undefined,
            producer: producer || 'Redacto',
          },
        }),
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'redacted.pdf';
      a.click();
      URL.revokeObjectURL(url);
      setExportDone(true);
      setTimeout(() => setExportDone(false), 3000);
    } catch (err) {
      alert(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  }

  if (!page) return <p>No pages.</p>;

  const scale = Math.min(800 / page.width, 800 / page.height, 1);
  const displayWidth = page.width * scale;
  const displayHeight = page.height * scale;

  function applyPageJump() {
    const n = parseInt(pageInput, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= pageCount) {
      setCurrentPage(n - 1);
    } else {
      setPageInput(String(currentPage + 1));
    }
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
          <button type="button" onClick={onClose} className="text-sm font-medium hover:text-primary transition-colors">
            Back to upload
          </button>
        </nav>
        <div className="flex items-center gap-4">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold hover:text-primary transition-colors">
            Home
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 px-6 py-8 md:py-10 flex flex-col items-center">
        {warningText && (
          <div className="mb-6 w-full max-w-4xl flex items-center gap-3 px-4 py-3 bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-lg border border-amber-500/20 text-sm font-medium">
            <span className="material-symbols-outlined text-lg shrink-0">info</span>
            {warningText}
          </div>
        )}

        <div className="w-full max-w-4xl flex flex-col items-center">
          <div className="flex flex-wrap items-center justify-center gap-3 mb-4 w-full">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              Back
            </button>
            <span className="text-slate-500 dark:text-slate-400 text-sm py-2">Page {currentPage + 1} of {pageCount}</span>
            <input
              type="number"
              min={1}
              max={pageCount}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={applyPageJump}
              onKeyDown={(e) => e.key === 'Enter' && applyPageJump()}
              aria-label="Page number"
              className="w-14 py-2 px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm text-center"
            />
            {currentPage > 0 && (
              <button type="button" onClick={() => setCurrentPage((p) => p - 1)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                Previous
              </button>
            )}
            {currentPage < pageCount - 1 && (
              <button type="button" onClick={() => setCurrentPage((p) => p + 1)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                Next
              </button>
            )}
            <button type="button" onClick={() => { setIsRedacting(true); containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${isRedacting ? 'border-2 border-primary bg-primary/10 text-primary' : 'bg-primary text-white shadow-lg shadow-primary/20 hover:brightness-110'}`}>
              {isRedacting ? 'Redact (on)' : 'Redact'}
            </button>
            {isRedacting && (
              <button type="button" onClick={() => setIsRedacting(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                Stop redacting
              </button>
            )}
            {hasUndo && (
              <button type="button" onClick={undo} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                Undo redaction
              </button>
            )}
            {hasPageRedactions && (
              <button type="button" onClick={clearPage} className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                Clear this page
              </button>
            )}
            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400 text-sm">Redaction color:</span>
              {['black', 'red', 'white'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setRedactionColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${redactionColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-slate-300 dark:border-slate-600'}`}
                  style={{ background: c === 'black' ? '#1e293b' : c === 'red' ? '#dc2626' : '#f8fafc' }}
                  title={c}
                  aria-label={`Redaction color ${c}`}
                />
              ))}
            </div>
            <button type="button" onClick={openExportModal} disabled={exporting} className="px-5 py-2 rounded-lg bg-primary text-white text-sm font-bold shadow-lg shadow-primary/20 hover:brightness-110 disabled:opacity-50 transition-all">
              {exporting ? 'Exporting…' : exportDone ? 'Download started!' : 'Export PDF'}
            </button>
          </div>

          <p className="text-slate-600 dark:text-slate-400 text-sm mb-4 text-center">
            {isRedacting ? 'Draw a box over text to redact (click and drag). Use ← → to change page, Esc to go back.' : <>Click <strong>Redact</strong> above to turn on redaction, then draw boxes on the document.</>}
          </p>

          <div
            ref={containerRef}
            className={`viewer-canvas-wrap inline-block bg-slate-100 dark:bg-slate-800 overflow-hidden select-none rounded-xl shadow-md ${drag ? 'drawing' : ''}`}
            style={{
              position: 'relative',
              width: displayWidth,
              height: displayHeight,
              maxWidth: '100%',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
            <img
              src={`${API}/session/${sessionId}/page/${currentPage}`}
              alt={`Page ${currentPage + 1}`}
              width={displayWidth}
              height={displayHeight}
              style={{ display: 'block', pointerEvents: 'none' }}
              draggable={false}
            />
            <canvas
              ref={overlayRef}
              width={displayWidth}
              height={displayHeight}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: displayWidth,
                height: displayHeight,
                pointerEvents: 'none',
              }}
            />
          </div>

          <OverlayDraw
            canvasRef={overlayRef}
            pageRedactions={pageRedactions}
            drag={drag}
            currentColor={redactionColor}
            scale={scale}
            displayWidth={displayWidth}
            displayHeight={displayHeight}
          />
        </div>
      </main>

      {/* Export modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowExportModal(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-2">Export PDF</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-4">
              Set metadata for the exported file. Producer must contain &quot;Redacto&quot;.
            </p>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 mt-3">Title</label>
            <input
              type="text"
              value={exportMetadata.title}
              onChange={(e) => setExportMetadata((m) => ({ ...m, title: e.target.value }))}
              placeholder="Document title"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm mb-2"
            />
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 mt-2">Author</label>
            <input
              type="text"
              value={exportMetadata.author}
              onChange={(e) => setExportMetadata((m) => ({ ...m, author: e.target.value }))}
              placeholder="Author"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm mb-2"
            />
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 mt-2">
              Producer <span className="text-red-500">(must include &quot;Redacto&quot;)</span>
            </label>
            <input
              type="text"
              value={exportMetadata.producer}
              onChange={(e) => setExportMetadata((m) => ({ ...m, producer: e.target.value }))}
              placeholder="Redacto"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm"
            />
            <div className="flex gap-3 mt-6">
              <button type="button" onClick={() => setShowExportModal(false)} className="flex-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                Cancel
              </button>
              <button type="button" onClick={confirmExport} className="flex-1 px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:brightness-110 transition-all">
                Export
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer — same as homepage */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 px-6 mt-auto">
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

const REDACTION_COLORS = {
  black: { fill: 'rgba(30,41,59,0.9)', stroke: '#fff' },
  red: { fill: 'rgba(220,38,38,0.9)', stroke: '#fff' },
  white: { fill: 'rgba(248,250,252,0.95)', stroke: '#64748b' },
};

function OverlayDraw({ canvasRef, pageRedactions, drag, currentColor, scale, displayWidth, displayHeight }) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, displayWidth, displayHeight);
    ctx.lineWidth = 2;
    for (const r of pageRedactions) {
      const c = REDACTION_COLORS[r.color || 'black'];
      ctx.fillStyle = c.fill;
      ctx.strokeStyle = c.stroke;
      ctx.fillRect(r.x * scale, r.y * scale, r.width * scale, r.height * scale);
      ctx.strokeRect(r.x * scale, r.y * scale, r.width * scale, r.height * scale);
    }
    if (drag) {
      const c = REDACTION_COLORS[currentColor || 'black'];
      ctx.fillStyle = c.fill;
      ctx.strokeStyle = c.stroke;
      const x = Math.min(drag.start.x, drag.current.x) * scale;
      const y = Math.min(drag.start.y, drag.current.y) * scale;
      const w = Math.abs(drag.current.x - drag.start.x) * scale;
      const h = Math.abs(drag.current.y - drag.start.y) * scale;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }
  }, [canvasRef, pageRedactions, drag, currentColor, scale, displayWidth, displayHeight]);

  return null;
}
