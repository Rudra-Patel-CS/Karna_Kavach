/**
 * KarnaKavach — ML Service
 *
 * Fetches model status, metrics, and triggers retraining via the Express backend.
 * Also reads/writes model version records to Firestore ml_models collection.
 */

import { MLStatus, ModelVersion } from "../types";

// ── Backend API calls (Express → Python) ─────────────────────────────────────

/** Fetch current ML model status from the Node backend */
export async function fetchMLStatus(): Promise<MLStatus | null> {
  try {
    const res = await fetch("/api/ml-status");
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export interface DatasetUploadResult {
  success: boolean;
  filename?: string;
  is_zip?: boolean;
  csv_files_count?: number;
  csv_files?: string[];
  skipped_files?: string[];
  rows?: number;
  n_phishing?: number;
  n_legitimate?: number;
  dups_removed?: number;
  capped?: boolean;
  max_rows?: number;
  error?: string;
}

const DIRECT_UPLOAD_LIMIT = 4 * 1024 * 1024; // Vercel request-body ceiling ~4.5 MB
const CHUNK_SIZE = 3.5 * 1024 * 1024;

function newUploadId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, "");
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

async function readJson(res: Response): Promise<any> {
  return res.json().catch(() => ({}));
}

/**
 * Upload a custom CSV or multi-CSV ZIP dataset for training.
 *
 * Small files go as one raw binary request. Large files (e.g. a 78 MB ZIP)
 * are split into <4 MB chunks so Vercel's request-body limit is never hit;
 * the server reassembles and preprocesses them after the final chunk.
 */
export async function uploadTrainingDataset(
  file: File,
  onProgress?: (percent: number, label: string) => void
): Promise<DatasetUploadResult> {
  try {
    if (file.size === 0) {
      return { success: false, error: "The selected file is empty." };
    }

    if (file.size <= DIRECT_UPLOAD_LIMIT) {
      onProgress?.(5, "Uploading dataset...");
      const res = await fetch(
        `/api/ml-upload-dataset?filename=${encodeURIComponent(file.name)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: file,
        }
      );
      const data = await readJson(res);
      if (!res.ok) {
        if (res.status === 413) {
          return {
            success: false,
            error:
              "Upload is too large for this server. Compress the ZIP, split it into smaller archives, or connect a persistent backend with API_BACKEND_URL.",
          };
        }
        return { success: false, error: data.error || `Upload failed (${res.status}).` };
      }
      onProgress?.(100, "Dataset ready");
      return data;
    }

    // Chunked path for large archives (78 MB and up).
    const uploadId = newUploadId();
    const total = Math.ceil(file.size / CHUNK_SIZE);
    const filename = encodeURIComponent(file.name);

    for (let index = 0; index < total; index++) {
      const start = index * CHUNK_SIZE;
      const chunk = file.slice(start, Math.min(start + CHUNK_SIZE, file.size));
      const res = await fetch(
        `/api/ml-upload-chunk?uploadId=${uploadId}&index=${index}&total=${total}&filename=${filename}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: chunk,
        }
      );
      if (!res.ok) {
        const data = await readJson(res);
        return {
          success: false,
          error:
            data.error ||
            `Chunk ${index + 1}/${total} failed (${res.status}). Keep this tab open and retry.`,
        };
      }
      const percent = Math.round(((index + 1) / total) * 90);
      onProgress?.(percent, `Uploading chunk ${index + 1}/${total}...`);
    }

    onProgress?.(94, "Reassembling and preprocessing dataset...");
    const res = await fetch("/api/ml-upload-finalize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uploadId, total, filename: file.name }),
    });
    const data = await readJson(res);
    if (!res.ok || !data.success) {
      return {
        success: false,
        error:
          data.error ||
          "Could not reassemble the upload. The server may have restarted; please try again.",
      };
    }
    onProgress?.(100, "Dataset ready");
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message ?? "Network error while uploading dataset." };
  }
}

/** Remove previously uploaded dataset */
export async function clearUploadedDataset(): Promise<void> {
  try {
    await fetch("/api/ml-upload-dataset", { method: "DELETE" });
  } catch { /* non-critical */ }
}

/**
 * Trigger model retraining via SSE stream.
 * Returns an EventSource-style async iterator.
 * onLog is called for each progress line; onComplete for final metrics.
 */
export async function triggerRetraining(
  onLog: (msg: string) => void,
  onComplete: (metrics: any) => void,
  onError: (err: string) => void,
  options?: { useUploaded?: boolean; mode?: "merge" | "replace" }
): Promise<void> {
  try {
    const res = await fetch("/api/ml-retrain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options ?? {}),
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.error || `Retraining failed (${res.status}).`);
    }

    if (!res.body) {
      onError("No response stream from server.");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    let pending = "";
    let terminalEvent = false;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      pending += decoder.decode(value, { stream: true });
      const chunks = pending.split("\n");
      pending = chunks.pop() || "";
      const lines = chunks.filter((l) => l.startsWith("data: "));

      for (const line of lines) {
        try {
          const event = JSON.parse(line.replace("data: ", ""));
          if (event.type === "log") {
            onLog(event.message ?? "");
          } else if (event.type === "complete") {
            terminalEvent = true;
            onComplete(event.metrics ?? {});
          } else if (event.type === "error") {
            terminalEvent = true;
            onError(event.error ?? "Retraining failed.");
          }
        } catch {
          // partial chunk — ignore
        }
      }
    }
    if (!terminalEvent) onError("Training stream ended before completion. Check backend logs.");
  } catch (err: any) {
    onError(err?.message ?? "Network error during retraining.");
  }
}

/** Save auto-retrain threshold preference */
export async function saveAutoRetrainSetting(threshold: number | null): Promise<void> {
  try {
    await fetch("/api/ml-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoRetrainThreshold: threshold }),
    });
  } catch { /* non-critical */ }
}
