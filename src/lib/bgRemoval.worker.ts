/// <reference lib="webworker" />
import { removeBackground } from '@imgly/background-removal';

export interface WorkerRequest {
  id: number;
  blob: Blob;
  maxDimension: number;
  model: 'isnet_quint8' | 'isnet_fp16';
}

export type WorkerResponse =
  | { id: number; type: 'progress'; stage: string; percent: number }
  | { id: number; type: 'done'; blob: Blob }
  | { id: number; type: 'error'; message: string };

function formatProgressStage(key: string): string {
  if (key.includes('fetch:')) {
    if (key.includes('model')) return 'Loading AI model (first run only)...';
    if (key.includes('wasm')) return 'Loading runtime...';
    return 'Preparing model assets...';
  }
  if (key.includes('compute:inference')) return 'Removing background...';
  if (key.includes('compute:mask')) return 'Refining edges...';
  return 'Removing background...';
}

async function resizeIfNeeded(file: Blob, maxDimension: number): Promise<Blob> {
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;

  if (width <= maxDimension && height <= maxDimension) {
    bitmap.close();
    return file;
  }

  const scale = maxDimension / Math.max(width, height);
  const targetW = Math.round(width * scale);
  const targetH = Math.round(height * scale);

  const canvas = new OffscreenCanvas(targetW, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();
  return canvas.convertToBlob({ type: 'image/png', quality: 0.92 });
}

async function trimTransparentMargins(blob: Blob): Promise<Blob> {
  if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
    return blob;
  }

  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;

  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    return blob;
  }

  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const imgData = ctx.getImageData(0, 0, width, height);
  const pixels = new Uint32Array(imgData.data.buffer);

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  // Fast Uint32 alpha scan (little-endian: alpha is top byte >>> 24)
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      if ((pixels[rowOffset + x] >>> 24) > 16) {
        found = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found || maxX <= minX || maxY <= minY) return blob;

  const contentW = maxX - minX + 1;
  const contentH = maxY - minY + 1;
  const pad = Math.round(Math.max(contentW, contentH) * 0.03);

  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, contentW + pad * 2);
  const cropH = Math.min(height - cropY, contentH + pad * 2);

  if (cropW >= width * 0.94 && cropH >= height * 0.94) return blob;

  const outCanvas = new OffscreenCanvas(cropW, cropH);
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return blob;

  outCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return outCanvas.convertToBlob({ type: 'image/png', quality: 0.92 });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, blob, maxDimension, model } = event.data;

  const post = (msg: WorkerResponse) => {
    self.postMessage(msg);
  };

  try {
    post({ id, type: 'progress', stage: 'Preparing image...', percent: 5 });
    const prepared = await resizeIfNeeded(blob, maxDimension);

    const cutoutBlob = await removeBackground(prepared, {
      model,
      device: 'cpu',
      proxyToWorker: false,
      output: {
        format: 'image/png',
        quality: 0.9,
      },
      progress: (key: string, current: number, total: number) => {
        const ratio = total > 0 ? Math.min(1, current / total) : 0;
        const percent = key.includes('fetch:')
          ? Math.round(10 + ratio * 45)
          : Math.round(55 + ratio * 38);
        post({
          id,
          type: 'progress',
          stage: formatProgressStage(key),
          percent: Math.min(95, percent),
        });
      },
    });

    post({ id, type: 'progress', stage: 'Cropping edges...', percent: 97 });
    const trimmed = await trimTransparentMargins(cutoutBlob);
    post({ id, type: 'done', blob: trimmed });
  } catch (err) {
    post({
      id,
      type: 'error',
      message: err instanceof Error ? err.message : 'Background removal failed.',
    });
  }
};
