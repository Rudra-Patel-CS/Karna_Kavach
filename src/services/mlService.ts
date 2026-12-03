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
  error?: string;
}

/**
 * Upload a custom CSV or multi-CSV ZIP dataset for training.
 *
 * The file is streamed as raw bytes (not base64 JSON): base64 inflates the
 * payload by ~33% and used to trip Express/Vercel body limits with 413s.
 */
export async function uploadTrainingDataset(file: File): Promise<DatasetUploadResult> {
  try {
    const res = await fetch(
      `/api/ml-upload-dataset?filename=${encodeURIComponent(file.name)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
      }
    );
    const data = await res.json().catch(() => ({}));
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
