import type { WorkerRequest, WorkerResponse } from './bgRemoval.worker';

export interface BgRemovalProgress {
  stage: string;
  percent: number;
}

const MAX_INPUT_DIMENSION = 896;

let sharedWorker: Worker | null = null;
let jobCounter = 0;

function getWorker(): Worker {
  if (!sharedWorker) {
    sharedWorker = new Worker(new URL('./bgRemoval.worker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return sharedWorker;
}

/**
 * Terminates any in-flight background removal immediately (e.g. if user cancels or replaces image).
 */
export function cancelBackgroundRemoval(): void {
  if (sharedWorker) {
    sharedWorker.terminate();
    sharedWorker = null;
  }
}

/**
 * Runs background removal completely off the main UI thread inside a dedicated Web Worker
 * so typing, scrolling, and clicking stay smooth and responsive.
 */
export function removeImageBackground(
  imageFile: Blob,
  onProgress?: (progress: BgRemovalProgress) => void
): Promise<Blob> {
  // Fallback only if browser has no Web Worker support
  if (typeof Worker === 'undefined') {
    return (async () => {
      const { removeBackground } = await import('@imgly/background-removal');
      return removeBackground(imageFile, {
        model: 'isnet_quint8',
        output: { format: 'image/png', quality: 0.9 },
      });
    })();
  }

  return new Promise<Blob>((resolve, reject) => {
    const id = ++jobCounter;
    const worker = getWorker();

    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    };

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (!msg || msg.id !== id) return;

      if (msg.type === 'progress') {
        onProgress?.({ stage: msg.stage, percent: msg.percent });
      } else if (msg.type === 'done') {
        cleanup();
        onProgress?.({ stage: 'Background removed!', percent: 100 });
        resolve(msg.blob);
      } else if (msg.type === 'error') {
        cleanup();
        reject(new Error(msg.message));
      }
    };

    const handleError = (err: ErrorEvent) => {
      cleanup();
      // Reset broken worker so next attempt gets a fresh instance
      cancelBackgroundRemoval();
      reject(new Error(err.message || 'Background removal worker crashed.'));
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const request: WorkerRequest = {
      id,
      blob: imageFile,
      maxDimension: MAX_INPUT_DIMENSION,
      model: 'isnet_quint8',
    };

    worker.postMessage(request);
  });
}
