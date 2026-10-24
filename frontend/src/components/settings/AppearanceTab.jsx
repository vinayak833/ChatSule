import React from "react";
import { Check } from "lucide-react";

export default function AppearanceTab({
  themePref,
  handleToggleTheme,
  accentColor,
  handleSelectAccent,
  fontSize,
  handleSelectFontSize
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Appearance Preferences</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Personalize visual palettes, spacing and layout font sizing</p>
      </div>

      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-6">
        {/* Theme Mode Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Application UI Theme</label>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: "light", label: "Light Theme" },
              { id: "dark", label: "Dark Theme" },
              { id: "system", label: "System Theme" }
            ].map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleToggleTheme(theme.id)}
                className={`py-2.5 px-3 text-xs font-bold border rounded-xl transition cursor-pointer btn-spring ${
                  themePref === theme.id
                    ? "btn-cobalt text-white shadow-md shadow-indigo-500/20 border-indigo-400/40"
                    : "glass-surface hover:bg-white/50 dark:hover:bg-slate-800/50 border-white/30 dark:border-white/10 text-slate-700 dark:text-slate-300"
                }`}
              >
                {theme.label}
              </button>
            ))}
          </div>
        </div>

        {/* Accent Color Preset Selectors */}
        <div className="space-y-2 pt-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Accent Theme Color</label>
          <div className="flex gap-3">
            {[
              { id: "indigo", bg: "bg-indigo-600" },
              { id: "emerald", bg: "bg-emerald-500" },
              { id: "rose", bg: "bg-rose-500" },
              { id: "amber", bg: "bg-amber-500" },
              { id: "violet", bg: "bg-violet-600" }
            ].map((color) => (
              <button
                key={color.id}
                type="button"
                onClick={() => handleSelectAccent(color.id)}
                className={`h-8 w-8 rounded-full flex items-center justify-center transition cursor-pointer btn-spring ${color.bg} ${
                  accentColor === color.id ? "scale-110 ring-4 ring-indigo-500/30 shadow-md" : "hover:scale-105"
                }`}
              >
                {accentColor === color.id && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
          </div>
        </div>

        {/* Font Size Selectors */}
        <div className="space-y-2 pt-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Text Display Font Size</label>
          <div className="flex gap-2.5">
            {[
              { id: "small", label: "Small" },
              { id: "medium", label: "Medium" },
              { id: "large", label: "Large" }
            ].map((size) => (
              <button
                key={size.id}
                type="button"
                onClick={() => handleSelectFontSize(size.id)}
                className={`px-4 py-2 text-xs font-bold rounded-xl border transition cursor-pointer btn-spring ${
                  fontSize === size.id
                    ? "btn-cobalt text-white shadow-md shadow-indigo-500/20 border-indigo-400/40"
                    : "glass-surface hover:bg-white/50 dark:hover:bg-slate-800/50 border-white/30 dark:border-white/10 text-slate-600 dark:text-slate-300"
                }`}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
