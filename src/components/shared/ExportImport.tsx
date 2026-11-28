"use client";

import * as React from "react";
import { Download, Upload, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGeoStore } from "@/store/useGeoStore";
import { useTranslation } from "@/hooks/useTranslation";

interface ExportImportProps {
  className?: string;
}

export function ExportImport({ className }: ExportImportProps) {
  const exportData = useGeoStore((state) => state.exportData);
  const importData = useGeoStore((state) => state.importData);
  const { t } = useTranslation();

  const [isExporting, setIsExporting] = React.useState(false);
  const [isImporting, setIsImporting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const feedbackTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showFeedback = React.useCallback(
    (type: "success" | "error", message: string, duration = 4000) => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
      setFeedback({ type, message });
      feedbackTimeoutRef.current = setTimeout(() => {
        setFeedback(null);
      }, duration);
    },
    []
  );

  React.useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, []);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      setFeedback(null);
      const json = await exportData();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const now = new Date().toISOString().slice(0, 10);
      const a = document.createElement("a");
      a.href = url;
      a.download = `japtrip-backup-${now}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showFeedback("success", t("exportImport.exportSuccess"), 4000);
    } catch (err) {
      console.error("Export error:", err);
      showFeedback("error", t("exportImport.exportError"), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportClick = () => {
    setFeedback(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      const text = await file.text();
      await importData(text);
      showFeedback("success", t("exportImport.importSuccess"), 5000);
    } catch (err: unknown) {
      console.error("Import error:", err);
      const msg = err instanceof Error ? err.message : t("exportImport.importErrorFallback");
      showFeedback(
        "error",
        t("exportImport.importErrorDetail", { message: msg }),
        5000
      );
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className={className}>
      <div className="relative inline-flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={isExporting || isImporting}
          className="gap-1.5 text-xs text-slate-700 hover:text-slate-900 border-slate-300 dark:text-slate-200 dark:hover:text-white dark:border-slate-700"
          title={t("exportImport.exportTitle")}
        >
          {isExporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          )}
          <span>{t("exportImport.exportLabel")}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleImportClick}
          disabled={isExporting || isImporting}
          className="gap-1.5 text-xs text-slate-700 hover:text-slate-900 border-slate-300 dark:text-slate-200 dark:hover:text-white dark:border-slate-700"
          title={t("exportImport.importTitle")}
        >
          {isImporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          )}
          <span>{t("exportImport.importLabel")}</span>
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />

        {feedback && (
          <div
            role="status"
            className={`absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 w-max max-w-xs flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border shadow-lg transition-all ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800"
                : "bg-red-50 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-800"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>
    </div>
  );
}