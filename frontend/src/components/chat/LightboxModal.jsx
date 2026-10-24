import { X } from "lucide-react";

export default function LightboxModal({ src, onClose }) {
  if (!src) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 select-none cursor-zoom-out"
    >
      <div className="absolute top-5 right-5 text-white hover:text-white glass-surface p-2.5 rounded-full cursor-pointer transition border border-white/20 btn-spring shadow-lg">
        <X className="h-6 w-6" />
      </div>
      <img
        src={src}
        alt="Expanded view"
        className="max-w-full max-h-[85vh] rounded-3xl shadow-2xl object-contain border border-white/20 animate-in zoom-in-95 duration-200"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
