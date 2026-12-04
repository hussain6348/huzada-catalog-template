import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, X, ZoomIn, Check } from 'lucide-react';

interface ImageFrameAdjusterModalProps {
  file: File | null;
  queuePosition?: { current: number; total: number };
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

const EXPORT_WIDTH = 960;
const EXPORT_HEIGHT = 1200; // Exact 4:5 portrait display ratio

export function ImageFrameAdjusterModal({
  file,
  queuePosition,
  onCancel,
  onConfirm,
}: ImageFrameAdjusterModalProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; originX: number; originY: number } | null>(null);

  const [imageUrl, setImageUrl] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({ w: 280, h: 350 });
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isExporting, setIsExporting] = useState<boolean>(false);

  useEffect(() => {
    if (!file) {
      setImageUrl('');
      setNaturalSize(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ w: rect.width, h: rect.height });
      }
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
  }, [file]);

  if (!file) return null;

  const baseScale =
    naturalSize && naturalSize.w > 0 && naturalSize.h > 0
      ? Math.max(frameSize.w / naturalSize.w, frameSize.h / naturalSize.h)
      : 1;
  const effectiveScale = baseScale * zoom;

  const clampOffset = (nextX: number, nextY: number, scaleValue: number) => {
    if (!naturalSize) return { x: 0, y: 0 };
    const maxX = Math.max(0, (naturalSize.w * scaleValue - frameSize.w) / 2);
    const maxY = Math.max(0, (naturalSize.h * scaleValue - frameSize.h) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZoom);
    const nextScale = baseScale * clampedZoom;
    setOffset((prev) => clampOffset(prev.x, prev.y, nextScale));
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(clampOffset(dragStartRef.current.originX + dx, dragStartRef.current.originY + dy, effectiveScale));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handleConfirm = async () => {
    if (!imgRef.current || !naturalSize || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_WIDTH;
      canvas.height = EXPORT_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onConfirm(file);
        return;
      }

      const ratioToExport = EXPORT_WIDTH / frameSize.w;
      const drawW = naturalSize.w * effectiveScale * ratioToExport;
      const drawH = naturalSize.h * effectiveScale * ratioToExport;
      const drawX = (EXPORT_WIDTH - drawW) / 2 + offset.x * ratioToExport;
      const drawY = (EXPORT_HEIGHT - drawH) / 2 + offset.y * ratioToExport;

      ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
      );
      if (!blob) {
        onConfirm(file);
        return;
      }

      const baseName = file.name.replace(/\.[^.]+$/, '') || 'card-image';
      const croppedFile = new File([blob], `${baseName}.jpg`, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      onConfirm(croppedFile);
    } finally {
      setIsExporting(false);
    }
  };

  const renderedW = naturalSize ? naturalSize.w * effectiveScale : frameSize.w;
  const renderedH = naturalSize ? naturalSize.h * effectiveScale : frameSize.h;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-zinc-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              Adjust Card Image (4:5 Frame)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Drag to position and zoom to match the storefront card frame
              {queuePosition && queuePosition.total > 1
                ? ` · Image ${queuePosition.current} of ${queuePosition.total}`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
            aria-label="Cancel image adjustment"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center gap-4 bg-zinc-50">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative w-full max-w-[280px] aspect-[4/5] overflow-hidden rounded-xl border-2 border-zinc-900/80 bg-zinc-900 shadow-inner touch-none select-none cursor-grab active:cursor-grabbing"
          >
            {imageUrl && (
              <img
                ref={imgRef}
                src={imageUrl}
                alt={file.name}
                draggable={false}
                onLoad={(e) => {
                  const target = e.currentTarget;
                  setNaturalSize({
                    w: target.naturalWidth || 1,
                    h: target.naturalHeight || 1,
                  });
                }}
                style={{
                  width: `${renderedW}px`,
                  height: `${renderedH}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
              />
            )}
          </div>

          <div className="w-full max-w-[280px] flex items-center gap-3">
            <ZoomIn className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              aria-label="Zoom image"
              className="w-full accent-zinc-900 cursor-pointer"
            />
            <span className="text-[11px] font-mono text-zinc-600 w-10 text-right shrink-0">
              {zoom.toFixed(2)}x
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 cursor-pointer"
              title="Reset position and zoom"
              aria-label="Reset position and zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-200 flex items-center justify-end gap-2 bg-white">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!naturalSize || isExporting}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Applying...' : 'Confirm & Upload'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
