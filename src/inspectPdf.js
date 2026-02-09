/**
 * Read-only PDF inspection: reports what content exists (text, fonts, images, metadata, annotations, revisions).
 * Never modifies the file. Observation only.
 */

import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

function setWorkerSrc() {
  if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions?.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
  }
}

/** Count startxref occurrences in raw bytes (indicates revision/save count). */
function countRevisions(bytes) {
  const s = 'startxref';
  let count = 0;
  const len = s.length;
  for (let i = 0; i <= bytes.length - len; i++) {
    let match = true;
    for (let j = 0; j < len; j++) if (bytes[i + j] !== s.charCodeAt(j)) { match = false; break; }
    if (match) count++;
  }
  return count;
}

/** Scan raw PDF for text operators (BT, Tj, TJ, ', ") to report presence. */
function hasTextOperators(bytes) {
  const patterns = [['\nBT\n', 3], ['\nBT\r', 3], ['\nBT ', 3], [' Tj\n', 3], [' TJ\n', 3]];
  const buf = new TextDecoder('latin1').decode(bytes);
  if (/\nBT[\s\r\n]/.test(buf)) return true;
  if (/[\s]Tj[\s\r\n]/.test(buf)) return true;
  if (/[\s]TJ[\s\r\n]/.test(buf)) return true;
  return false;
}

/** Run full inspection using pdfjs + raw scan. Returns structured report (facts only). */
export async function runInspection(file) {
  setWorkerSrc();
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const report = {
    pages: 0,
    text: { present: false, pageList: [], summary: '' },
    fonts: { count: 0, summary: '' },
    images: { count: 0, pageList: [], summary: '' },
    metadata: { author: '', creator: '', producer: '', created: '', modified: '', hasXmp: false, summary: '' },
    annotations: { count: 0, links: 0, hasJs: false, pageList: [], summary: '' },
    revisions: { count: 1, summary: '' },
  };

  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  report.pages = pdf.numPages;

  const textPages = [];
  const imagePages = new Set();
  const annotPages = new Set();
  let totalImages = 0;
  let totalAnnots = 0;
  let linkCount = 0;
  let hasJs = false;
  const fontIds = new Set();

  for (let i = 1; i <= report.pages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    if (textContent?.items?.length) {
      textPages.push(i);
    }
    const opList = await page.getOperatorList();
    const paintImageOp = pdfjsLib.OPS?.paintImageXObject ?? 85;
    const paintImageRepeatOp = pdfjsLib.OPS?.paintImageXObjectRepeat ?? 88;
    if (opList?.fnArray) {
      for (let j = 0; j < opList.fnArray.length; j++) {
        const op = opList.fnArray[j];
        if (op === paintImageOp || op === paintImageRepeatOp) {
          totalImages++;
          imagePages.add(i);
        }
      }
    }
    const annots = await page.getAnnotations();
    if (annots?.length) {
      totalAnnots += annots.length;
      annotPages.add(i);
      for (const a of annots) {
        if (a?.subtype === 'Link' || a?.action === 'URI') linkCount++;
      }
    }
    try {
      const jsActions = await page.getJSActions();
      if (jsActions && Object.keys(jsActions).length) hasJs = true;
    } catch (_) {}
  }

  report.text.present = textPages.length > 0 || hasTextOperators(bytes);
  report.text.pageList = textPages;
  report.text.summary = textPages.length
    ? `Text detected on pages: ${textPages.join(', ')}`
    : hasTextOperators(bytes)
      ? 'Text operators detected in document (page breakdown not available)'
      : 'No text operators detected';

  const metadata = await pdf.getMetadata();
  const info = metadata?.info || {};
  report.metadata.author = info.Author ?? info.Creator ?? '';
  report.metadata.creator = info.Creator ?? '';
  report.metadata.producer = info.Producer ?? '';
  report.metadata.created = info.CreationDate ?? '';
  report.metadata.modified = info.ModDate ?? '';
  const metaObj = metadata?.metadata;
  report.metadata.hasXmp = !!(metaObj && (typeof metaObj.get === 'function' ? metaObj.get('dc:creator') : metaObj['dc:creator']));

  const metaParts = [];
  if (report.metadata.author) metaParts.push(`Author: ${report.metadata.author}`);
  if (report.metadata.creator) metaParts.push(`Creator: ${report.metadata.creator}`);
  if (report.metadata.producer) metaParts.push(`Producer: ${report.metadata.producer}`);
  if (report.metadata.created) metaParts.push(`Created: ${report.metadata.created}`);
  if (report.metadata.modified) metaParts.push(`Modified: ${report.metadata.modified}`);
  if (report.metadata.hasXmp) metaParts.push('XMP metadata present');
  report.metadata.summary = metaParts.length ? metaParts.join('; ') : 'No document metadata found';

  report.images.count = totalImages;
  report.images.pageList = [...imagePages].sort((a, b) => a - b);
  report.images.summary = imagePages.size
    ? totalImages === 1
      ? `1 image on page ${report.images.pageList[0]}`
      : `Images on pages: ${report.images.pageList.join(', ')} (${totalImages} total)`
    : 'No images detected';

  report.annotations.count = totalAnnots;
  report.annotations.links = linkCount;
  report.annotations.hasJs = hasJs;
  report.annotations.pageList = [...annotPages].sort((a, b) => a - b);
  const annotParts = [];
  if (totalAnnots) annotParts.push(`Annotations on pages: ${report.annotations.pageList.join(', ')}`);
  if (linkCount) annotParts.push(`${linkCount} link(s) found`);
  if (hasJs) annotParts.push('JavaScript actions present');
  report.annotations.summary = annotParts.length ? annotParts.join('. ') : 'No interactive elements detected';

  const revCount = countRevisions(bytes);
  report.revisions.count = Math.max(1, revCount);
  report.revisions.summary =
    revCount <= 1 ? 'Single revision PDF' : `Multiple incremental updates detected (${revCount} revisions)`;

  const buf = new TextDecoder('latin1').decode(bytes);
  const fontMatches = buf.match(/\/Font\s/g);
  report.fonts.count = fontMatches ? fontMatches.length : 0;
  report.fonts.summary =
    report.fonts.count === 0
      ? 'No font objects detected'
      : `${report.fonts.count} font reference(s) detected`;

  await pdf.destroy();
  return report;
}
