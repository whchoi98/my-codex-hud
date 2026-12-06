import { freemem, totalmem } from 'node:os';

/** A sample from the machine displaying the HUD, not from the recorded Codex process. */
export function readHostMemory() {
  try {
    const totalBytes = totalmem();
    const freeBytes = freemem();
    if (Number.isSafeInteger(totalBytes) && totalBytes > 0
      && Number.isSafeInteger(freeBytes) && freeBytes >= 0 && freeBytes <= totalBytes) {
      return { usedBytes: totalBytes - freeBytes, totalBytes };
    }
  } catch { /* The OS can deny a memory query. */ }
  return null;
}
