import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { pdf } from 'pdf-to-img';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

const UPLOAD_DIR = path.join(__dirname, '..', 'tmp', 'uploads');
const RENDER_DIR = path.join(__dirname, '..', 'tmp', 'renders');
const REDACTED_DIR = path.join(__dirname, '..', 'tmp', 'redacted');
const DPI = 300;

app.use(cors({ origin: true }));
app.use(express.json({ limit: '10mb' }));

await fs.mkdir(UPLOAD_DIR, { recursive: true });
await fs.mkdir(RENDER_DIR, { recursive: true });
await fs.mkdir(REDACTED_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const sessionId = uuidv4();
    req.sessionId = sessionId;
    cb(null, `${sessionId}.pdf`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new Error('Only PDF allowed'), false);
    cb(null, true);
  },
});

function sessionUploadPath(sessionId) {
  return path.join(UPLOAD_DIR, `${sessionId}.pdf`);
}
function sessionRenderDir(sessionId) {
  return path.join(RENDER_DIR, sessionId);
}
function sessionRedactedDir(sessionId) {
  return path.join(REDACTED_DIR, sessionId);
}

app.post('/api/upload', upload.single('pdf'), async (req, res) => {
  const sessionId = req.sessionId;
  if (!sessionId || !req.file) return res.status(400).json({ error: 'No file' });
  const pdfPath = req.file.path;
  const renderDir = sessionRenderDir(sessionId);
  await fs.mkdir(renderDir, { recursive: true });

  try {
    const scale = DPI / 72;
    const document = await pdf(pdfPath, { scale });
    const results = [];
    let pageIndex = 0;
    for await (const imageBuffer of document) {
      const filename = `page.${pageIndex + 1}.png`;
      const outPath = path.join(renderDir, filename);
      await fs.writeFile(outPath, imageBuffer);
      const meta = await sharp(imageBuffer).metadata();
      results.push({
        pageIndex,
        width: meta.width,
        height: meta.height,
        dpi: DPI,
        imageUrl: `/api/session/${sessionId}/page/${pageIndex}`,
      });
      pageIndex++;
    }
    res.json({
      sessionId,
      pageCount: results.length,
      pages: results,
    });
  } catch (e) {
    await cleanupSession(sessionId);
    console.error('PDF render failed:', e.message);
    res.status(500).json({ error: 'Failed to render PDF', detail: e.message });
  }
});

app.get('/api/session/:id/page/:index', async (req, res) => {
  const { id: sessionId, index } = req.params;
  const pageIndex = parseInt(index, 10);
  if (Number.isNaN(pageIndex) || pageIndex < 0) return res.status(400).send();
  const renderDir = sessionRenderDir(sessionId);
  const ext = '.png';
  const pagePath = path.join(renderDir, `page.${pageIndex + 1}${ext}`);
  try {
    await fs.access(pagePath);
    res.type('image/png');
    res.sendFile(path.resolve(pagePath));
  } catch {
    res.status(404).send();
  }
});

app.post('/api/session/:id/redact', async (req, res) => {
  const sessionId = req.params.id;
  const { redactions = [], metadata: reqMetadata = {} } = req.body;
  const producer = (reqMetadata.producer && String(reqMetadata.producer).includes('Redacto'))
    ? String(reqMetadata.producer).trim()
    : 'Redacto';
  const pdfMetadata = {
    title: reqMetadata.title ? String(reqMetadata.title).trim() : undefined,
    author: reqMetadata.author ? String(reqMetadata.author).trim() : undefined,
    producer,
  };
  const pdfPath = sessionUploadPath(sessionId);
  const renderDir = sessionRenderDir(sessionId);
  const redactedDir = sessionRedactedDir(sessionId);
  try {
    await fs.access(pdfPath);
  } catch {
    return res.status(404).json({ error: 'Session not found' });
  }
  await fs.mkdir(redactedDir, { recursive: true });

  const redactionsByPage = new Map();
  for (const r of redactions) {
    const idx = parseInt(r.pageIndex, 10);
    if (Number.isNaN(idx)) continue;
    if (!redactionsByPage.has(idx)) redactionsByPage.set(idx, []);
    redactionsByPage.get(idx).push({
      x: Math.floor(Number(r.x) || 0),
      y: Math.floor(Number(r.y) || 0),
      width: Math.floor(Number(r.width) || 0),
      height: Math.floor(Number(r.height) || 0),
    });
  }

  const pageFiles = await fs.readdir(renderDir);
  const pageImages = pageFiles.filter((f) => f.endsWith('.png')).sort((a, b) => {
    const na = parseInt(path.basename(a, '.png').replace('page.', ''), 10) || 0;
    const nb = parseInt(path.basename(b, '.png').replace('page.', ''), 10) || 0;
    return na - nb;
  });

  const redactedPaths = [];
  for (let i = 0; i < pageImages.length; i++) {
    const srcPath = path.join(renderDir, pageImages[i]);
    const outPath = path.join(redactedDir, `page_${i}.png`);
    const srcBuf = await fs.readFile(srcPath);
    const meta = await sharp(srcBuf).metadata();
    const imgW = meta.width || 0;
    const imgH = meta.height || 0;
    const channels = meta.channels || 3;
    const boxes = (redactionsByPage.get(i) || [])
      .filter((b) => b.width > 0 && b.height > 0)
      .map((b) => {
        const x = Math.max(0, Math.min(b.x, imgW - 1));
        const y = Math.max(0, Math.min(b.y, imgH - 1));
        const w = Math.min(b.width, imgW - x);
        const h = Math.min(b.height, imgH - y);
        return { x, y, width: w, height: h };
      })
      .filter((b) => b.width > 0 && b.height > 0);

    let pngBuf;
    if (boxes.length === 0) {
      pngBuf = await sharp(srcBuf).png({ compressionLevel: 9 }).toBuffer();
    } else {
      const raw = await sharp(srcBuf).ensureAlpha().raw().toBuffer();
      const stride = imgW * 4;
      for (const b of boxes) {
        for (let row = 0; row < b.height; row++) {
          let offset = (b.y + row) * stride + b.x * 4;
          for (let col = 0; col < b.width; col++) {
            raw[offset] = 0;
            raw[offset + 1] = 0;
            raw[offset + 2] = 0;
            raw[offset + 3] = 255;
            offset += 4;
          }
        }
      }
      pngBuf = await sharp(raw, { raw: { width: imgW, height: imgH, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
    }
    await fs.writeFile(outPath, pngBuf);
    redactedPaths.push(outPath);
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setProducer(pdfMetadata.producer);
  if (pdfMetadata.title) pdfDoc.setTitle(pdfMetadata.title);
  if (pdfMetadata.author) pdfDoc.setAuthor(pdfMetadata.author);
  for (const imgPath of redactedPaths) {
    const imgBuf = await fs.readFile(imgPath);
    const meta = await sharp(imgPath).metadata();
    const w = meta.width || 1;
    const h = meta.height || 1;
    const page = pdfDoc.addPage([w * 72 / DPI, h * 72 / DPI]);
    const jpegBuf = await sharp(imgBuf).flatten({ background: { r: 255, g: 255, b: 255 } }).jpeg({ quality: 85 }).toBuffer();
    const jpegImage = await pdfDoc.embedJpg(jpegBuf);
    page.drawImage(jpegImage, { x: 0, y: 0, width: w * 72 / DPI, height: h * 72 / DPI });
  }

  const pdfBytes = await pdfDoc.save();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="redacted.pdf"');
  res.send(Buffer.from(pdfBytes));

  setImmediate(() => cleanupSession(sessionId).catch(() => {}));
});

async function cleanupSession(sessionId) {
  const paths = [
    sessionUploadPath(sessionId),
    sessionRenderDir(sessionId),
    sessionRedactedDir(sessionId),
  ];
  for (const p of paths) {
    try {
      const stat = await fs.stat(p);
      if (stat.isDirectory()) await fs.rm(p, { recursive: true });
      else await fs.unlink(p);
    } catch {}
  }
}

app.listen(PORT, () => console.log(`Server http://localhost:${PORT}`));
