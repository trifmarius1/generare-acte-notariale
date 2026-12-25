import type { Worker } from 'tesseract.js';

export interface OcrProgress {
  progress: number; // 0..100
  status: string;
}

let workerPromise: Promise<Worker> | null = null;
let progressHandler: ((info: OcrProgress) => void) | null = null;

function translateStatus(rawStatus: string): string {
  const s = rawStatus.toLowerCase();
  if (s.includes('loading tesseract')) return 'Se pregătește citirea buletinului…';
  if (s.includes('initializing tesseract')) return 'Se pregătește recunoașterea…';
  if (s.includes('loading language')) return 'Se încarcă dicționarul românesc…';
  if (s.includes('initializing api')) return 'Se analizează fotografia buletinului…';
  if (s.includes('recognizing text')) return 'Se citesc datele de pe buletin…';
  return 'Procesare locală în curs…';
}

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    const { createWorker } = await import('tesseract.js');
    workerPromise = createWorker('ron', 1, {
      workerPath: `${import.meta.env.BASE_URL}tesseract/worker.min.js`,
      corePath: `${import.meta.env.BASE_URL}tesseract-core`,
      langPath: `${import.meta.env.BASE_URL}tessdata`,
      gzip: true,
      workerBlobURL: false,
      logger: (m: { status?: string; progress?: number }) => {
        if (progressHandler) {
          progressHandler({
            progress: Math.round((m.progress ?? 0) * 100),
            status: translateStatus(m.status ?? ''),
          });
        }
      },
    }).catch((err: unknown) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/**
 * Recunoaștere optică 100% locală în browser (Tesseract.js încărcat lazy).
 * Imaginea C.I. nu părăsește niciodată dispozitivul notarului.
 */
export async function recognizeImageFile(
  file: File,
  onProgress?: (info: OcrProgress) => void,
): Promise<string> {
  progressHandler = onProgress ?? null;
  onProgress?.({ progress: 5, status: 'Se pregătește imaginea…' });
  try {
    const worker = await getWorker();
    const res = await worker.recognize(file);
    onProgress?.({ progress: 100, status: 'Recunoaștere finalizată.' });
    return res.data.text ?? '';
  } finally {
    progressHandler = null;
  }
}

export async function terminateOcrWorker(): Promise<void> {
  if (workerPromise) {
    try {
      const worker = await workerPromise;
      await worker.terminate();
    } catch {
      // ignoră eroarea la închidere
    } finally {
      workerPromise = null;
    }
  }
}
