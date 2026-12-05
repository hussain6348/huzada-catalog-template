import React, { useState, useRef, useEffect } from 'react';
import type { Product, CartItem } from '../lib/types';
import { Plus, Minus, ChevronLeft, ChevronRight } from 'lucide-react';
import { clientConfig } from '../config/client';
import { getProductPrimaryImage, resolveImageUrl, handleImageError } from '../lib/products';
import { optimizeUnsplashUrl, buildUnsplashSrcSet } from '../lib/imageOptimize';

export interface ProductCardProps {
  product: Product;
  inCart?: CartItem;
  currencySymbol?: string;
  onAddToCart: () => void;
  onUpdateQuantity: (delta: number) => void;
  onSelect?: () => void;
  onOpenLightbox?: (product: Product, index?: number) => void;
}

export function ProductCard({
  product,
  inCart,
  currencySymbol,
  onAddToCart,
  onUpdateQuantity,
  onSelect,
  onOpenLightbox,
}: ProductCardProps) {
  const primaryImg = getProductPrimaryImage(product);
  const rawImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images.filter(Boolean).map((img) => resolveImageUrl(img))
      : [primaryImg];
  const images = rawImages.length > 0 ? rawImages : [primaryImg];

  const [activeImgIdx, setActiveImgIdx] = useState(0);

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveImgIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveImgIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  // ─── Apple TV 3D Kinetic Tilt Physics ───────────────────────────────────────
  const tiltRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tiltRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      }
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window === 'undefined') return;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canHover || prefersReducedMotion) return;

    const target = e.currentTarget;
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (tiltRafRef.current !== null) {
      cancelAnimationFrame(tiltRafRef.current);
    }

    tiltRafRef.current = requestAnimationFrame(() => {
      tiltRafRef.current = null;
      const rect = target.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      target.style.setProperty('--mouse-x', `${x}px`);
      target.style.setProperty('--mouse-y', `${y}px`);

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -6;
      const rotateY = ((x - centerX) / centerX) * 6;

      target.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;
    });
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tiltRafRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
    }
    e.currentTarget.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    e.currentTarget.style.setProperty('--mouse-x', `-500px`);
    e.currentTarget.style.setProperty('--mouse-y', `-500px`);
  };

  const currentImg = images[activeImgIdx] || primaryImg;
  const optimizedCardImg = optimizeUnsplashUrl(currentImg, 600, 75);
  const cardSrcSet = buildUnsplashSrcSet(currentImg, [400, 600], 75);
  const effectiveCurrency = product.currencySymbol || currencySymbol || clientConfig.currencySymbol || '$';

  return (
    <div
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${product.name}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="group bg-[var(--theme-surface)] rounded-[var(--theme-radius)] border border-[var(--theme-border)] overflow-hidden flex flex-col h-full hover:border-[var(--theme-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] transition-[transform,box-shadow,border-color] duration-200 ease-out shadow-xs hover:shadow-xl hover:shadow-[color-mix(in_srgb,var(--theme-primary)_12%,transparent)] cursor-pointer text-[var(--theme-text)] spotlight-card card-3d relative select-none"
    >
      {/* Product Image with Hover Zoom & Carousel */}
      <div className="relative aspect-[4/5] sm:aspect-[4/3] overflow-hidden bg-[var(--theme-surface-subtle)] cursor-pointer">
        <img
          src={optimizedCardImg}
          srcSet={cardSrcSet}
          sizes={cardSrcSet ? '(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 25vw' : undefined}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500 ease-out"
          onError={handleImageError}
        />

        {product.badge && (
          <span
            className="card-3d-leaf absolute top-2 left-2 sm:top-3 sm:left-3 backdrop-blur-md text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-[var(--theme-radius-inner)] border shadow-xs z-10 max-w-[calc(100%-3.5rem)] sm:max-w-[calc(100%-4rem)] truncate flex items-center gap-1.5"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--theme-spice) 14%, var(--theme-surface-translucent))',
              borderColor: 'color-mix(in srgb, var(--theme-spice) 35%, transparent)',
              color: 'var(--theme-spice)',
              boxShadow: '0 2px 8px color-mix(in srgb, var(--theme-spice) 18%, transparent)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--theme-spice)' }}
            />
            <span className="truncate">{product.badge}</span>
          </span>
        )}

        {/* Subtle hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-300 pointer-events-none" />

        {/* Multi-Image Controls & Indicators */}
        {images.length > 1 && (
          <>
            <span className="card-3d-leaf absolute top-2 right-2 sm:top-3 sm:right-3 bg-[var(--theme-surface-translucent)] backdrop-blur-md text-[var(--theme-text)] border border-[var(--theme-border)] text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--theme-radius-inner)] z-10 shadow-xs">
              {activeImgIdx + 1}/{images.length}
            </span>

            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="card-3d-leaf absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[var(--theme-surface-translucent)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)] border border-[var(--theme-border)] shadow-md opacity-0 group-hover:opacity-100 transition-[transform,opacity,background-color] flex items-center justify-center cursor-pointer z-10 hover:scale-110 active:scale-95"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="card-3d-leaf absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[var(--theme-surface-translucent)] hover:bg-[var(--theme-surface)] text-[var(--theme-text)] border border-[var(--theme-border)] shadow-md opacity-0 group-hover:opacity-100 transition-[transform,opacity,background-color] flex items-center justify-center cursor-pointer z-10 hover:scale-110 active:scale-95"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <div className="card-3d-leaf absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 z-10 bg-[var(--theme-surface-translucent)] backdrop-blur-md border border-[var(--theme-border)] px-2 py-1 rounded-full shadow-xs">
              {images.map((_, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIdx(i);
                  }}
                  className={`h-1.5 w-3.5 origin-center rounded-full transition-[transform,background-color] cursor-pointer ${
                    activeImgIdx === i ? 'scale-x-100 bg-[var(--theme-primary)]' : 'scale-x-[0.45] bg-[var(--theme-border-strong)] hover:bg-[var(--theme-text-muted)]'
                  }`}
                  aria-label={`View photo ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Content with 3D Leaf Depth */}
      <div className="card-3d-leaf p-3 sm:p-4 flex-1 flex flex-col justify-between bg-[var(--theme-surface)] min-w-0">
        <div className="min-w-0">
          <span className="text-[10px] font-mono text-[var(--theme-primary)] font-semibold uppercase tracking-wider block mb-1 truncate">
            {product.category || 'General'}
          </span>
          <h3 className="font-semibold text-sm sm:text-base text-[var(--theme-text)] group-hover:text-[var(--theme-primary)] transition-colors duration-200 line-clamp-1">
            {product.name}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--theme-text-muted)] line-clamp-2 mt-1 leading-relaxed min-h-[2.25rem]">
            {product.description || 'Quality product tailored to your standards.'}
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-[var(--theme-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-2">
          <div className="min-w-0">
            <span className="text-[10px] text-[var(--theme-text-subtle)] block uppercase font-mono tracking-wider mb-1">Price</span>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-base sm:text-lg font-black tracking-tight text-[var(--theme-text)] tabular-nums font-mono max-w-full truncate"
              style={{
                background: 'linear-gradient(135deg, color-mix(in srgb, var(--theme-primary) 18%, var(--theme-surface)), color-mix(in srgb, var(--theme-spice, var(--theme-primary)) 12%, var(--theme-surface)))',
                border: '1px solid color-mix(in srgb, var(--theme-primary) 42%, transparent)',
                boxShadow: '0 3px 12px -3px color-mix(in srgb, var(--theme-primary) 26%, transparent)',
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-primary)] shrink-0" aria-hidden="true" />
              <span className="truncate">{effectiveCurrency} {product.price.toLocaleString()}</span>
            </span>
          </div>

          <div className="shrink-0">
            {inCart ? (
              <div className="flex items-center gap-1.5 bg-[var(--theme-surface-subtle)] p-1 rounded-[var(--theme-radius-inner)] border border-[var(--theme-border)] shadow-xs">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onUpdateQuantity(-1); }}
                  className="w-6 h-6 rounded-[calc(var(--theme-radius-inner)-2px)] bg-[var(--theme-surface)] hover:bg-[var(--theme-surface-subtle)] text-[var(--theme-text)] border border-[var(--theme-border)] flex items-center justify-center transition-[transform,background-color] cursor-pointer active:scale-90"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-semibold font-mono tabular-nums px-1.5 text-[var(--theme-text)]">
                  {inCart.quantity}
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onUpdateQuantity(1); }}
                  className="w-6 h-6 rounded-[calc(var(--theme-radius-inner)-2px)] bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] flex items-center justify-center transition-[transform,background-color] cursor-pointer active:scale-90"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onAddToCart(); }}
                className="bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] text-xs font-semibold px-3.5 py-2 rounded-[var(--theme-radius-inner)] transition-[transform,background-color,box-shadow] duration-150 cursor-pointer flex items-center gap-1.5 shadow-sm hover:shadow-md active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Bag</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
