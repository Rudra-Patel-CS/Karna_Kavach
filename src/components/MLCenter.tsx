import React, { useState, useEffect, useRef } from "react";
import { Brain, RotateCcw, Upload, FileSpreadsheet, X, ChevronDown, ChevronUp, Check,
  AlertTriangle, Loader2, Activity, BarChart3,
  History, Star, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { MLStatus, ModelVersion, TrainingJob } from "../types";
import {
  fetchMLStatus,
  triggerRetraining,
  uploadTrainingDataset,
  clearUploadedDataset,
} from "../services/mlService";
import { getModelVersions, saveModelVersion } from "../services/modelVersionService";

interface MLCenterProps { userId: string; }

export default function MLCenter({ userId }: MLCenterProps) {
  const [mlStatus, setMlStatus] = useState<MLStatus | null>(null);
  const [versions, setVersions] = useState<ModelVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showVersions, setShowVersions] = useState(false);

  // Dataset upload state
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    rows: number;
    isZip?: boolean;
    csvFilesCount?: number;
    nPhishing?: number;
    nLegitimate?: number;
    dupsRemoved?: number;
    capped?: boolean;
    maxRows?: number;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ percent: number; label: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [trainMode, setTrainMode] = useState<"merge" | "replace">("merge");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [job, setJob] = useState<TrainingJob>({
    status: "idle", startedAt: null, completedAt: null,
    durationMs: null, logs: [], error: null, resultVersion: null,
  });
  const logsRef = useRef<HTMLDivElement>(null);

  const refresh = async () => {
    setLoading(true);
    const [status, versionList] = await Promise.all([
      fetchMLStatus(),
      getModelVersions(),
    ]);
    setMlStatus(status);
    setVersions(versionList);
    setLoading(false);
  };

  useEffect(() => { refresh(); }, [userId]);
  useEffect(() => { logsRef.current?.scrollIntoView({ behavior: "smooth" }); }, [job.logs]);

  const handleDatasetFile = async (file: File) => {
    setUploadError(null);
    const lower = file.name.toLowerCase();
    const isZip = lower.endsWith(".zip");
    const isCsv = lower.endsWith(".csv");

    if (!isCsv && !isZip) {
      setUploadError("Please select a valid .csv file or a .zip archive containing .csv files.");
      return;
    }

    setUploading(true);
    setUploadProgress(null);
    try {
      const res = await uploadTrainingDataset(file, (percent, label) =>
        setUploadProgress({ percent, label })
      );

      if (!res.success) {
        setUploadError(res.error || "Failed to upload dataset.");
        setUploadedFile(null);
      } else {
        setUploadedFile({
          name: res.filename || file.name,
          rows: res.rows || 0,
          isZip: res.is_zip,
          csvFilesCount: res.csv_files_count,
          nPhishing: res.n_phishing,
          nLegitimate: res.n_legitimate,
          dupsRemoved: res.dups_removed,
          capped: res.capped,
          maxRows: res.max_rows,
        });
      }
    } catch (err: any) {
      setUploadError(err?.message || "Failed to read dataset file.");
      setUploadedFile(null);
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleClearUpload = async () => {
    await clearUploadedDataset();
    setUploadedFile(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRetrain = async () => {
    const start = Date.now();
    setJob({ status: "running", startedAt: new Date().toISOString(),
      completedAt: null, durationMs: null,
      logs: [uploadedFile
        ? `[START] Initiating retraining with uploaded dataset (${uploadedFile.name}, mode: ${trainMode})...`
        : "[START] Initiating retraining pipeline..."],
      error: null, resultVersion: null });

    await triggerRetraining(
      (msg) => setJob((j) => ({ ...j, logs: [...j.logs, msg] })),
      async (metrics) => {
        const ms = Date.now() - start;
        await saveModelVersion(metrics, uploadedFile?.rows ?? 0);
        await refresh();
        setJob((j) => ({
          ...j, status: "completed", completedAt: new Date().toISOString(),
          durationMs: ms, logs: [...j.logs, `[DONE] Model v${metrics.version} ready. Duration: ${(ms / 1000).toFixed(1)}s`],
        }));
      },
      (err) => setJob((j) => ({
        ...j, status: "failed", error: err,
        logs: [...j.logs, `[ERROR] ${err}`],
      })),
      uploadedFile ? { useUploaded: true, mode: trainMode } : undefined
    );
  };

  const activeVersion = versions.find((v) => v.active) ?? versions[0] ?? null;
  const metrics = activeVersion ?? (mlStatus?.metrics ? {
    accuracy: mlStatus.metrics.accuracy, precision: mlStatus.metrics.precision,
    recall: mlStatus.metrics.recall, f1Score: mlStatus.metrics.f1_score,
    rocAuc: mlStatus.metrics.roc_auc, confusionMatrix: mlStatus.metrics.confusion_matrix,
    datasetSize: mlStatus.metrics.dataset_size, nLegitimate: mlStatus.metrics.n_legitimate,
    nPhishing: mlStatus.metrics.n_phishing,
  } : null) as any;

  const metricCards = metrics ? [
    { label: "Accuracy",  value: `${(metrics.accuracy  * 100).toFixed(1)}%`, color: metrics.accuracy  >= 0.9 ? "text-emerald-400" : "text-amber-400" },
    { label: "Precision", value: `${(metrics.precision * 100).toFixed(1)}%`, color: "text-primary-fixed-dim" },
    { label: "Recall",    value: `${(metrics.recall    * 100).toFixed(1)}%`, color: "text-primary-fixed-dim" },
    { label: "F1-Score",  value: `${(metrics.f1Score   * 100).toFixed(1)}%`, color: "text-primary-fixed-dim" },
    { label: "ROC-AUC",   value: `${(metrics.rocAuc    * 100).toFixed(1)}%`, color: metrics.rocAuc    >= 0.95 ? "text-emerald-400" : "text-amber-400" },
  ] : [];

  return (
    <div className="space-y-6">
      {mlStatus?.persistent_training === false && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
          Email and URL scanning are available. Shared model retraining needs the persistent backend to be connected. You can still save and export your feedback through Firebase.
        </p>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="w-5 h-5 text-signal" />
          <div>
            <h2 className="font-display font-black text-xs uppercase tracking-widest text-signal">Machine Learning Center</h2>
            <p className="text-[11px] text-on-surface-variant mt-0.5">Monitor, retrain, and manage your phishing detection model.</p>
          </div>
        </div>
        <button onClick={refresh} disabled={loading}
          className="p-2 rounded-lg border border-outline-variant/30 hover:border-signal/40 text-outline-variant hover:text-signal transition-all disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-outline-variant">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">Loading ML Center...</span>
        </div>
      ) : (
        <div className="space-y-6">

          {/* ── Model Info + Training Metrics ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Model Info Panel */}
            <div id="tour-mlcenter-status" className="glass-panel p-6 rounded-3xl border border-signal/20 flex flex-col gap-4">
              <h3 className="font-display font-black text-[10px] uppercase tracking-widest text-signal flex items-center gap-2">
                <Activity className="w-4 h-4" /> Model Information
              </h3>
              <div className="space-y-3">
                {[
                  { label: "Active Version",   value: activeVersion?.version ?? mlStatus?.version_label ?? "v1" },
                  { label: "Model Type",        value: activeVersion?.modelType ?? "TF-IDF + Logistic Regression" },
                  { label: "Training Dataset",  value: `${(mlStatus?.dataset_size ?? 0).toLocaleString()} samples` },
                  { label: "Last Retrained",    value: mlStatus?.last_trained
                    ? new Date(mlStatus.last_trained).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                    : "Never" },
                  { label: "Model Status",      value: "Active", highlight: true },
                ].map(({ label, value, highlight }) => (
                  <div key={label} className="flex justify-between items-center py-1.5 border-b border-outline-variant/10 last:border-0">
                    <span className="text-xs text-on-surface-variant">{label}</span>
                    <span className={`font-mono text-xs font-bold truncate max-w-[160px] ${highlight ? "text-emerald-400" : "text-on-surface"}`}>{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Training Metrics Panel */}
            <div className="glass-panel p-6 rounded-3xl border border-signal/20 flex flex-col gap-4">
              <h3 className="font-display font-black text-[10px] uppercase tracking-widest text-signal flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> Training Metrics
              </h3>
              {metricCards.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {metricCards.map(({ label, value, color }) => (
                      <div key={label} className="bg-surface-container-low rounded-xl p-3 border border-outline-variant/15 text-center">
                        <div className={`font-display font-black text-xl ${color}`}>{value}</div>
                        <div className="text-[9px] uppercase tracking-wider text-outline-variant font-bold mt-0.5">{label}</div>
                      </div>
                    ))}
                  </div>
                  {metrics?.confusionMatrix?.length === 2 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-outline-variant font-bold mb-2">Confusion Matrix</p>
                      <div className="grid grid-cols-2 gap-1 w-fit font-mono text-xs">
                        {[
                          { v: metrics.confusionMatrix[0][0], label: "True Legit",    c: "emerald" },
                          { v: metrics.confusionMatrix[0][1], label: "False Phish",   c: "rose" },
                          { v: metrics.confusionMatrix[1][0], label: "Missed Phish",  c: "amber" },
                          { v: metrics.confusionMatrix[1][1], label: "True Phish",    c: "emerald" },
                        ].map(({ v, label, c }) => (
                          <div key={label} className={`bg-${c}-500/15 border border-${c}-500/30 text-${c}-400 rounded px-3 py-2 text-center`}>
                            <div className="font-black text-lg">{v}</div>
                            <div className="text-[8px] uppercase tracking-wider opacity-70">{label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-outline-variant text-center py-6">No metrics available yet. Retrain the model to generate metrics.</p>
              )}
            </div>
          </div>

          {/* ── Upload Training Dataset ── */}
          <div id="tour-mlcenter-upload" className="glass-panel p-6 rounded-3xl border border-signal/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-[10px] uppercase tracking-widest text-signal flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Upload Training Dataset (CSV or ZIP)
                </h3>
                <p className="text-[11px] text-on-surface-variant mt-1">
                  Upload a <span className="font-mono text-on-surface">.csv</span> file or a <span className="font-mono text-on-surface">.zip</span> archive containing multiple CSV files (<span className="font-mono">sender, subject, body, label</span>).
                </p>
              </div>
              {uploadedFile && (
                <button
                  type="button"
                  onClick={handleClearUpload}
                  className="p-2 rounded-lg border border-outline-variant/30 hover:border-rose-500/40 text-outline-variant hover:text-rose-400 transition-all"
                  title="Remove uploaded dataset"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.zip,text/csv,application/zip,application/x-zip-compressed"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleDatasetFile(file);
              }}
            />

            {!uploadedFile ? (
              <div
                onClick={() => mlStatus?.persistent_training !== false && fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (mlStatus?.persistent_training === false) return;
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleDatasetFile(file);
                }}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                  dragActive
                    ? "border-signal bg-signal/10"
                    : "border-outline-variant/30 hover:border-signal/50 hover:bg-surface-container-low/50"
                } ${mlStatus?.persistent_training === false ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {uploading ? (
                  <div className="flex flex-col items-center gap-2.5 text-signal text-xs font-bold">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {uploadProgress?.label || "Uploading, extracting & preprocessing..."}
                    </div>
                    <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-signal/15">
                      <div
                        className="h-full rounded-full bg-signal transition-all duration-300"
                        style={{ width: `${uploadProgress?.percent ?? 5}%` }}
                      />
                    </div>
                    {uploadProgress && (
                      <span className="font-mono text-[10px] text-outline-variant">
                        {uploadProgress.percent}%
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <FileSpreadsheet className="w-7 h-7 text-signal/80" />
                    <p className="text-xs font-bold text-on-surface">
                      Click to select or drag &amp; drop a <span className="text-signal">.CSV</span> or <span className="text-signal">.ZIP</span> dataset
                    </p>
                    <p className="text-[10px] text-outline-variant font-mono">
                      Supports single CSV or ZIP with multiple CSVs • Required: label + body/subject
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-emerald-300 font-mono">{uploadedFile.name}</p>
                      <p className="text-[10px] text-emerald-400/80 font-mono">
                        {uploadedFile.isZip && uploadedFile.csvFilesCount
                          ? `${uploadedFile.csvFilesCount} CSV files merged • `
                          : ""}
                        {uploadedFile.rows.toLocaleString()} valid rows
                        {uploadedFile.nPhishing !== undefined && uploadedFile.nLegitimate !== undefined
                          ? ` (${uploadedFile.nLegitimate} legit, ${uploadedFile.nPhishing} phishing)`
                          : ""}
                      </p>
                      {uploadedFile.capped && (
                        <p className="mt-1 text-[10px] text-amber-300/90 font-mono">
                          Sampled to {uploadedFile.rows.toLocaleString()} rows
                          {uploadedFile.maxRows ? ` (cap ${uploadedFile.maxRows.toLocaleString()})` : ""} for stable training.
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                    Ready
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setTrainMode("merge")}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold uppercase tracking-wider text-left flex items-center justify-between transition-all ${
                      trainMode === "merge"
                        ? "border-signal bg-signal/15 text-signal"
                        : "border-outline-variant/25 text-on-surface-variant hover:border-signal/40"
                    }`}
                  >
                    <span>Merge with Base Dataset</span>
                    {trainMode === "merge" && <Check className="w-3.5 h-3.5 text-signal" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrainMode("replace")}
                    className={`py-2 px-3 rounded-xl border text-[11px] font-bold uppercase tracking-wider text-left flex items-center justify-between transition-all ${
                      trainMode === "replace"
                        ? "border-signal bg-signal/15 text-signal"
                        : "border-outline-variant/25 text-on-surface-variant hover:border-signal/40"
                    }`}
                  >
                    <span>Train Only on Uploaded Data</span>
                    {trainMode === "replace" && <Check className="w-3.5 h-3.5 text-signal" />}
                  </button>
                </div>
              </div>
            )}

            {uploadError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {uploadError}
              </div>
            )}
          </div>

          {/* ── Retrain Model ── */}
          <div id="tour-mlcenter-retrain" className="glass-panel p-6 rounded-3xl border border-signal/25 flex flex-col gap-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display font-black text-[10px] uppercase tracking-widest text-signal flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" /> Retrain Model
                </h3>
                <p className="text-[11px] text-on-surface-variant mt-1">
                  {uploadedFile
                    ? trainMode === "replace"
                      ? `Trains a fresh TF-IDF + Logistic Regression model exclusively on "${uploadedFile.name}" and updates active artifacts.`
                      : `Merges "${uploadedFile.name}" with the base dataset, removes duplicates, balances classes, and trains a new versioned model.`
                    : "Trains a new versioned TF-IDF + Logistic Regression model on the current dataset and saves metrics to Firestore."}
                </p>
              </div>
              <button onClick={handleRetrain} disabled={job.status === "running" || mlStatus?.persistent_training === false} type="button"
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-display font-black text-xs tracking-widest uppercase transition-all shrink-0 ${
                  job.status === "running"  ? "bg-signal/20 border border-signal/30 text-signal cursor-wait"
                  : job.status === "completed" ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25"
                  : job.status === "failed"    ? "bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25"
                  : "bg-signal hover:bg-signal text-white shadow-[0_0_15px_rgba(239,179,95,0.3)]"
                }`}>
                {job.status === "running"   ? <><span className="w-4 h-4 border-2 border-signal border-t-transparent rounded-full animate-spin" /> Training...</>
                 : job.status === "completed" ? <><Check className="w-4 h-4" /> Done!</>
                 : job.status === "failed"    ? <><AlertTriangle className="w-4 h-4" /> Retry</>
                 : <><RotateCcw className="w-4 h-4" /> Retrain Model</>}
              </button>
            </div>

            {/* Training status bar */}
            {job.startedAt && (
              <div className="flex items-center gap-4 text-[10px] font-mono text-outline-variant">
                {job.startedAt && <span>Started: {new Date(job.startedAt).toLocaleTimeString()}</span>}
                {job.completedAt && <span>Completed: {new Date(job.completedAt).toLocaleTimeString()}</span>}
                {job.durationMs && <span className="text-primary-fixed-dim font-bold">Duration: {(job.durationMs / 1000).toFixed(1)}s</span>}
              </div>
            )}

            {/* Live log terminal */}
            {job.logs.length > 0 && (
              <div className="bg-black/40 rounded-xl border border-outline-variant/20 p-4 font-mono text-[11px] max-h-48 overflow-y-auto space-y-0.5">
                {job.logs.map((log, i) => (
                  <div key={i} className={`leading-relaxed ${
                    log.includes("[ERROR]") ? "text-rose-400"
                    : log.includes("[DONE]") ? "text-emerald-300 font-bold"
                    : log.includes("[START]") ? "text-signal"
                    : "text-emerald-500/80"
                  }`}>{log}</div>
                ))}
                <div ref={logsRef} />
              </div>
            )}
          </div>

          {/* ── Model Version History ── */}
          <div className="glass-panel p-6 rounded-3xl border border-signal/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-[10px] uppercase tracking-widest text-signal flex items-center gap-2">
                <History className="w-4 h-4" /> Model Version History
              </h3>
              <button onClick={() => setShowVersions((v) => !v)} type="button"
                className="text-outline-variant hover:text-signal transition-colors">
                {showVersions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {versions.length === 0 ? (
              <p className="text-[11px] text-outline-variant text-center py-4">No model versions recorded yet. Train a model to start version history.</p>
            ) : (
              <>
                {/* Active version summary */}
                {activeVersion && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-signal/10 border border-signal/20">
                    <div className="flex items-center gap-3">
                      <Star className="w-4 h-4 text-signal" />
                      <div>
                        <span className="font-mono font-black text-sm text-signal">{activeVersion.version}</span>
                        <span className="text-[10px] text-outline-variant ml-2">Active</span>
                      </div>
                    </div>
                    <div className="flex gap-4 text-[10px] font-mono">
                      <span className="text-emerald-400">{(activeVersion.accuracy * 100).toFixed(1)}% acc</span>
                      <span className="text-outline-variant">{activeVersion.datasetSize.toLocaleString()} samples</span>
                    </div>
                  </div>
                )}

                <AnimatePresence>
                  {showVersions && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }} className="overflow-hidden space-y-2">
                      {versions.map((v) => (
                        <div key={v.id}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                            v.active ? "bg-signal/5 border-signal/20" : "bg-surface-container-low border-outline-variant/15"
                          }`}>
                          <div className="flex items-center gap-3">
                            {v.active && <Star className="w-3.5 h-3.5 text-signal shrink-0" />}
                            <div>
                              <span className="font-mono font-bold text-xs text-on-surface">{v.version}</span>
                              <p className="text-[9px] text-outline-variant mt-0.5">
                                {new Date(v.trainedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-4 text-[10px] font-mono text-outline-variant">
                            <span className={v.accuracy >= 0.9 ? "text-emerald-400" : "text-amber-400"}>{(v.accuracy * 100).toFixed(1)}%</span>
                            <span>F1: {(v.f1Score * 100).toFixed(1)}%</span>
                            <span>{v.datasetSize.toLocaleString()} samples</span>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
