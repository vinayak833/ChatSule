import React, { useState, useRef, useEffect } from "react";
import { X, ZoomIn, ZoomOut, Move } from "lucide-react";

export default function ImageCropperModal({ isOpen, imageSrc, onCancel, onConfirm, isProcessing }) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [isOpen, imageSrc]);

  if (!isOpen) return null;

  const CROP_CIRCLE_SIZE = 200;

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      const touch = e.touches[0];
      setDragStart({ x: touch.clientX - offset.x, y: touch.clientY - offset.y });
    }
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setOffset({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y
    });
  };

  const handleConfirm = async () => {
    if (!imageRef.current) return;

    try {
      const imageEl = imageRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext("2d");

      if (!ctx) return;

      const rect = imageEl.getBoundingClientRect();
      const imgRenderedWidth = rect.width;
      const imgRenderedHeight = rect.height;

      // Scale factor mapping visual representation to high-res canvas
      const scale = 400 / CROP_CIRCLE_SIZE;

      const canvasCenterX = 200;
      const canvasCenterY = 200;

      const drawWidth = imgRenderedWidth * zoom * scale;
      const drawHeight = imgRenderedHeight * zoom * scale;

      const drawX = canvasCenterX + (offset.x * scale) - (drawWidth / 2);
      const drawY = canvasCenterY + (offset.y * scale) - (drawHeight / 2);

      // Draw background white in case transparent image
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 400, 400);

      ctx.drawImage(imageEl, drawX, drawY, drawWidth, drawHeight);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const croppedFile = new File([blob], "cropped_avatar.jpg", {
              type: "image/jpeg"
            });
            onConfirm(croppedFile);
          }
        },
        "image/jpeg",
        0.9
      );
    } catch (err) {
      console.error("Error cropping image:", err);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="glass-surface rounded-3xl max-w-sm w-full border border-white/40 dark:border-white/10 p-6 shadow-2xl flex flex-col gap-5 select-none backdrop-blur-2xl animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl text-white shadow-sm shadow-indigo-500/30">
              <Move className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Crop Profile Photo</h3>
          </div>
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800 rounded-xl transition btn-spring"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Viewport Box */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUpOrLeave}
          className="relative w-full h-64 bg-slate-950 dark:bg-black rounded-2xl overflow-hidden cursor-move flex items-center justify-center border border-white/20 dark:border-white/10 shadow-inner"
        >
          <img
            ref={imageRef}
            src={imageSrc}
            alt="Source to Crop"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              maxHeight: "100%",
              maxWidth: "100%",
              objectFit: "contain"
            }}
            className="pointer-events-none transition-transform duration-75 ease-out select-none"
          />

          {/* Mask overlay with circle cutout */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              style={{ width: `${CROP_CIRCLE_SIZE}px`, height: `${CROP_CIRCLE_SIZE}px` }}
              className="rounded-full border-2 border-indigo-500/80 shadow-[0_0_0_9999px_rgba(15,23,42,0.7)]"
            />
          </div>
        </div>

        {/* Instruction label */}
        <div className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-medium">
          Drag photo to center • Use slider below to zoom
        </div>

        {/* Zoom controls */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom(Math.max(1, zoom - 0.2))}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition btn-spring"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-indigo-600 h-1 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer appearance-none"
            />
            <button
              type="button"
              onClick={() => setZoom(Math.min(3, zoom + 0.2))}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition btn-spring"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>
          <div className="flex justify-between text-[9px] font-mono text-slate-400 dark:text-slate-500">
            <span>1x (Actual Size)</span>
            <span>{Math.round(zoom * 100)}%</span>
            <span>3x (Max Zoom)</span>
          </div>
        </div>

        {/* Dynamic even action buttons */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="px-4 py-2.5 glass-surface border border-white/20 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition disabled:opacity-50 btn-spring hover:bg-white/50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isProcessing}
            className="px-4 py-2.5 btn-cobalt btn-spring disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-500/20 transition flex items-center justify-center gap-1.5"
          >
            {isProcessing ? (
              <>
                <div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Crop & Save</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
