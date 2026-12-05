import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Product } from '../lib/types';
import {
  ArrowLeft,
  Plus,
  Minus,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Package,
  Truck,
} from 'lucide-react';
import { clientConfig } from '../config/client';
import { getProductPrimaryImage, resolveImageUrl, handleImageError } from '../lib/products';

export interface ProductModalProps {
  product: Product | null;
  isOpen: boolean;
  currencySymbol?: string;
  onClose: () => void;
  onAddToCart?: (product: Product, quantity?: number) => void;
  onOpenLightbox?: (product: Product, index?: number) => void;
}

export function ProductModal({
  product,
  isOpen,
  currencySymbol,
  onClose,
  onAddToCart,
  onOpenLightbox,
}: ProductModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  // Reset image index, quantity, and scroll position whenever a new product is opened
  useEffect(() => {
    if (product) {
      setSelectedImgIdx(0);
      setQuantity(1);
      setIsAdded(false);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }
  }, [product?.id]);

  // Lock background body scroll while detail view is active
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Keyboard navigation: Escape closes
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const primaryImg = getProductPrimaryImage(product);
  const rawImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images.filter(Boolean).map((img) => resolveImageUrl(img))
      : [primaryImg];
  const images = rawImages.length > 0 ? rawImages : [primaryImg];

  const currentImg = images[selectedImgIdx] || primaryImg;
  const effectiveCurrency = product.currencySymbol || currencySymbol || clientConfig.currencySymbol || '$';
  const totalPrice = (product.price || 0) * quantity;

  const handlePrevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImgIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedImgIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleAddToCart = () => {
    if (!onAddToCart) return;
    setIsAdded(true);
    onAddToCart(product, quantity);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 450);
  };

  const handleExpandPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onOpenLightbox) {
      onOpenLightbox(product, selectedImgIdx);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('huzada_open_lightbox', {
          detail: { product, index: selectedImgIdx },
        })
      );
    }
  };

  const modalContent = (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 overflow-y-auto font-sans bg-[var(--theme-bg)] text-[var(--theme-text)] animate-in fade-in duration-200"
    >
      {/* Clean Single Sticky Top Bar */}
      <header
        className="sticky top-0 z-20 backdrop-blur-md border-b px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--theme-bg) 92%, transparent)',
          borderColor: 'color-mix(in srgb, var(--theme-text) 10%, transparent)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--theme-text)] hover:text-[var(--theme-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Store</span>
        </button>

        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--theme-text-muted)] truncate max-w-[45%]">
          {product.category || 'Product'}
        </span>
      </header>

      {/* Main Full-Page Shopify-Style Split Layout */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Sticky Clean Media Stage */}
          <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-3">
            <div
              onClick={handleExpandPhoto}
              className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-[var(--theme-surface-subtle)] border border-[var(--theme-border)] shadow-md cursor-pointer"
              title="Click or tap to inspect full screen"
            >
              <img
                src={currentImg}
                alt={product.name}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                onError={handleImageError}
              />

              {/* Carousel Controls */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImg}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white shadow-md flex items-center justify-center transition-all cursor-pointer z-10"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImg}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white shadow-md flex items-center justify-center transition-all cursor-pointer z-10"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Subtle Non-Overlapping Caption Strip */}
            <div className="flex items-center justify-between px-1 text-xs text-[var(--theme-text-muted)]">
              <button
                type="button"
                onClick={handleExpandPhoto}
                className="inline-flex items-center gap-1.5 hover:text-[var(--theme-primary)] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span>Click or tap image to inspect full screen</span>
              </button>
              {images.length > 1 && (
                <span className="font-mono text-[11px] tabular-nums">
                  {selectedImgIdx + 1} / {images.length}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto py-1 no-scrollbar">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImgIdx(idx)}
                    className={`w-16 h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                      selectedImgIdx === idx
                        ? 'border-[var(--theme-primary)] opacity-100'
                        : 'border-[var(--theme-border)] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: High-Conversion Vertical Hierarchy */}
          <div className="lg:col-span-6 space-y-5">
            {/* 1. Title */}
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[var(--theme-text)] font-editorial tracking-tight break-words leading-snug">
              {product.name}
            </h1>

            {/* 2. Status / Category Pill */}
            <div className="flex flex-wrap items-center gap-2">
              {product.badge && (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--theme-spice) 12%, transparent)',
                    borderColor: 'color-mix(in srgb, var(--theme-spice) 28%, transparent)',
                    color: 'var(--theme-spice)',
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--theme-spice)' }}
                  />
                  <span>{product.badge}</span>
                </span>
              )}
              <span
                className="px-3 py-1 text-[11px] font-mono font-bold uppercase tracking-wider rounded-full border text-[var(--theme-primary)]"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--theme-primary) 10%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--theme-primary) 22%, transparent)',
                }}
              >
                {product.category || 'General'}
              </span>
            </div>

            {/* 3. Prominent Price Row */}
            <div
              className="inline-flex flex-col px-5 py-3.5 rounded-2xl max-w-full"
              style={{
                background: 'linear-gradient(135deg, color-mix(in srgb, var(--theme-primary) 18%, var(--theme-surface)), color-mix(in srgb, var(--theme-spice, var(--theme-primary)) 12%, var(--theme-surface)))',
                border: '1px solid color-mix(in srgb, var(--theme-primary) 45%, transparent)',
                boxShadow: '0 6px 20px -4px color-mix(in srgb, var(--theme-primary) 28%, transparent)',
              }}
            >
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[var(--theme-primary)] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--theme-primary)] shrink-0" aria-hidden="true" />
                Unit Price
              </span>
              <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                <span className="text-2xl sm:text-4xl font-black tracking-tight text-[var(--theme-text)] tabular-nums font-mono">
                  {effectiveCurrency} {product.price.toLocaleString()}
                </span>
                {quantity > 1 && (
                  <span className="text-xs sm:text-sm font-mono font-bold text-[var(--theme-primary)] tabular-nums">
                    (Total: {effectiveCurrency} {totalPrice.toLocaleString()})
                  </span>
                )}
              </div>
            </div>

            {/* 4. Action Row (Quantity Stepper + Add to Bag right below price) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <div className="flex items-center justify-center gap-2 bg-[var(--theme-surface-subtle)] p-1.5 rounded-xl border border-[var(--theme-border)] shadow-xs">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-8 h-8 rounded-lg bg-[var(--theme-surface)] hover:bg-[var(--theme-surface-subtle)] text-[var(--theme-text)] border border-[var(--theme-border)] flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-90"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold font-mono tabular-nums text-[var(--theme-text)]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  className="w-8 h-8 rounded-lg bg-[var(--theme-surface)] hover:bg-[var(--theme-surface-subtle)] text-[var(--theme-text)] border border-[var(--theme-border)] flex items-center justify-center transition-all cursor-pointer active:scale-90"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {onAddToCart && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isAdded}
                  className="flex-1 bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-on-primary)] text-sm sm:text-base font-bold px-6 py-3.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99] disabled:opacity-90"
                >
                  {isAdded ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Added to Bag!</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Add to Bag</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="sm:w-auto px-5 py-3.5 rounded-xl font-semibold text-xs sm:text-sm text-[var(--theme-text)] bg-[var(--theme-surface-subtle)] hover:brightness-95 transition-colors cursor-pointer"
              >
                Back to Store
              </button>
            </div>

            {/* 5. Clean Fulfillment / Delivery Info Card */}
            <div className="rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 shrink-0 text-[var(--theme-primary)]" />
                <div>
                  <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--theme-text-muted)]">
                    Fulfillment &amp; Delivery
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[var(--theme-text)]">
                    Prompt Dispatch &amp; Order Confirmation
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--theme-primary)] font-medium">
                <Package className="w-4 h-4 shrink-0" />
                <span>In Stock</span>
              </div>
            </div>

            {/* 6. Full Untruncated Description */}
            <div className="space-y-2 pt-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--theme-text)] opacity-65">
                Product Description
              </h2>
              <p className="text-sm sm:text-base text-[var(--theme-text)] leading-relaxed p-5 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] whitespace-pre-line">
                {product.description || 'Quality product tailored to your standards with prompt fulfillment.'}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}

export default ProductModal;
