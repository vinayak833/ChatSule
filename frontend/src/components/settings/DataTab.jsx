import React from "react";
import { Download } from "lucide-react";

export default function DataTab({
  autoDownload,
  setAutoDownload,
  getAuthHeader,
  showToast,
  handleClearCache,
  handleExportHistory
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Data & Storage Settings</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Audit in-app caching controls, media downloads, and export options</p>
      </div>

      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-5">
        {/* Media Auto Download */}
        <div className="flex items-center justify-between pb-4 border-b border-white/20 dark:border-white/10">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Auto-Download Media Attachments</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">When disabled, click or tap incoming images/files to load them on demand</div>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !autoDownload;
              setAutoDownload(next);
              fetch("/api/settings/data", {
                method: "PATCH",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({ autoDownloadMedia: next })
              });
              showToast(`Auto download ${next ? "enabled" : "disabled"}`);
            }}
            className={`w-12 h-6.5 rounded-full transition-all relative flex items-center cursor-pointer btn-spring shadow-inner ${
              autoDownload ? "bg-gradient-to-r from-blue-600 to-indigo-600" : "bg-slate-300 dark:bg-slate-700"
            }`}
          >
            <span className={`h-5 w-5 rounded-full bg-white shadow-md absolute transition-all duration-200 ${autoDownload ? "right-1" : "left-1"}`} />
          </button>
        </div>

        {/* Clean Local Cache */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
          <div className="pr-2">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Clear Client-Side Storage & Cache</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Purge all offline storage, image placeholders & reset temporary sessions</div>
          </div>
          <button
            type="button"
            onClick={handleClearCache}
            className="text-xs font-bold px-4.5 py-2 rounded-xl glass-surface border border-white/30 dark:border-white/10 hover:bg-white/60 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 transition cursor-pointer btn-spring shadow-xs"
          >
            Empty Cache
          </button>
        </div>
      </div>

      {/* Export Data Panel */}
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <Download className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Download Chat History (JSON Export)</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">
              Compile and download a comprehensive JSON bundle of all your messages, room participants, and attachments
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportHistory}
          className="w-full py-3 btn-cobalt btn-spring text-white text-xs font-bold rounded-xl transition shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Download Chat History Package</span>
        </button>
      </div>
    </div>
  );
}
