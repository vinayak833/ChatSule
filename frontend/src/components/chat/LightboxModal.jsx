import { X } from "lucide-react";

export default function LightboxModal({ src, onClose }) {
  if (!src) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in select-none cursor-zoom-out"
    >
      <div className="absolute top-4 right-4 text-white hover:text-slate-300 bg-black/40 p-2 rounded-full cursor-pointer transition">
        <X className="h-6 w-6" />
      </div>
      <img
        src={src}
        alt="Expanded view"
        className="max-w-full max-h-[85vh] rounded-xl shadow-2xl object-contain animate-scale-up"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
