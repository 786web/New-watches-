import {
  Check,
  ExternalLink,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { motion } from 'motion/react';
import { MouseEvent, useState } from 'react';
import {
  buildQuickWhatsAppWatchLink,
  formatPKR,
  ReviewRecord,
  WatchProduct,
} from '../data/store';
import { WatchImage } from './WatchImage';

interface ProductDetailModalProps {
  watch: WatchProduct | null;
  whatsappNumber: string;
  reviews: ReviewRecord[];
  onClose: () => void;
  onAddToCart: (watch: WatchProduct, color: string, quantity: number) => void;
  onBuyNow: (watch: WatchProduct, color: string, quantity: number) => void;
}

export function ProductDetailModal({
  watch,
  whatsappNumber,
  reviews,
  onClose,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(
    watch?.colors[0] ?? 'Standard',
  );
  const [quantity, setQuantity] = useState(1);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  if (!watch) return null;

  const images = watch.images.length > 0 ? watch.images : [''];
  const activeImage = images[selectedImageIdx] ?? images[0];
  const inStock = watch.stock > 0;
  const watchReviews = reviews.filter((r) => r.productId === watch.id);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 12 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-5xl bg-[#FFFFFF] border border-[#111111]/10 rounded-3xl overflow-hidden shadow-2xl my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-20 w-10 h-10 flex items-center justify-center rounded-full bg-white/95 border border-[#111111]/10 text-[#111111] hover:bg-[#F8F7F3] transition-colors shadow-sm"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left: Gallery & Zoom */}
          <div className="lg:col-span-6 bg-[#F8F7F3] p-5 sm:p-7 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-[#111111]/8">
            <div
              onClick={() => setIsZoomed((z) => !z)}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setIsZoomed(false)}
              className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#111111] cursor-zoom-in group"
            >
              <div
                style={{
                  transform: isZoomed ? 'scale(1.85)' : 'scale(1)',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
                className="w-full h-full transition-transform duration-200 ease-out"
              >
                <WatchImage
                  src={activeImage}
                  alt={watch.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/90 text-[#111111] text-[11px] font-medium px-3 py-1.5 rounded-full shadow-sm pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isZoomed ? 'Click to reset' : 'Click to zoom'}</span>
              </span>
            </div>

            {/* Multiple Image Thumbnails */}
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedImageIdx(idx);
                      setIsZoomed(false);
                    }}
                    aria-label={`View image ${idx + 1} of ${watch.name}`}
                    className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                      selectedImageIdx === idx
                        ? 'border-[#C6A66B] shadow-sm'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <WatchImage
                      src={imgUrl}
                      alt={`${watch.name} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Verified Watch Reviews preview */}
            {watchReviews.length > 0 && (
              <div className="pt-3 border-t border-[#111111]/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5C5C] mb-2">
                  Verified Collector Reviews ({watchReviews.length})
                </p>
                <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                  {watchReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white rounded-xl p-3 border border-[#111111]/8 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#111111]">
                          {rev.authorName}
                        </span>
                        <span className="text-[#8E703B] font-medium">
                          {rev.rating.toFixed(1)} ★
                        </span>
                      </div>
                      <p className="text-[#5C5C5C] mt-1">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Purchase & Technical Specifications */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#707070]">
                <span className="font-medium text-[#8E703B]">{watch.category}</span>
                <span aria-hidden="true">·</span>
                <span>SKU {watch.sku}</span>
                <span aria-hidden="true">·</span>
                <span className={inStock ? 'text-[#111111] font-medium' : 'text-red-600'}>
                  {inStock ? `In Stock (${watch.stock} available)` : 'Out of Stock'}
                </span>
              </div>

              <h2
                id="pdp-title"
                className="font-serif text-3xl sm:text-4xl font-semibold text-[#111111] mt-2 tracking-tight"
              >
                {watch.name}
              </h2>

              <div className="mt-3 flex flex-wrap items-baseline gap-3">
                <span className="text-2xl font-semibold text-[#111111] tabular-nums">
                  {formatPKR(watch.price)}
                </span>
                {watch.compareAtPrice > watch.price && (
                  <>
                    <span className="text-sm text-[#777777] line-through tabular-nums">
                      {formatPKR(watch.compareAtPrice)}
                    </span>
                    <span className="text-xs font-semibold text-[#8E703B]">
                      {watch.discountPercent}% Off
                    </span>
                  </>
                )}
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-[#5C5C5C] tabular-nums">
                  <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                  <span>{watch.rating.toFixed(1)}</span>
                </span>
              </div>

              <p className="mt-4 text-sm text-[#5C5C5C] leading-relaxed">
                {watch.description}
              </p>

              {/* Color Selection */}
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5C5C] mb-2.5">
                  Finish &amp; Strap: <span className="text-[#111111]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {watch.colors.map((color) => {
                    const active = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-[#F8F7F3] text-[#111111] border-[#111111]/12 hover:border-[#C6A66B]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-[#C6A66B]" />}
                        <span>{color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specifications Grid */}
              <div className="mt-6 pt-5 border-t border-[#111111]/10">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#5C5C5C] mb-3">
                  Specifications
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                  <div>
                    <dt className="text-[#777777]">Case Diameter</dt>
                    <dd className="text-[#111111] font-medium mt-0.5 tabular-nums">
                      {watch.specs.caseDiameter}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#777777]">Water Resistance</dt>
                    <dd className="text-[#111111] font-medium mt-0.5">
                      {watch.specs.waterResistance}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#777777]">Movement</dt>
                    <dd className="text-[#111111] font-medium mt-0.5">
                      {watch.specs.movement}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#777777]">Crystal</dt>
                    <dd className="text-[#111111] font-medium mt-0.5">
                      {watch.specs.crystal}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#777777]">Material &amp; Bracelet</dt>
                    <dd className="text-[#111111] font-medium mt-0.5">
                      {watch.specs.caseMaterial} · {watch.specs.strap}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Purchase Actions */}
            <div className="pt-5 border-t border-[#111111]/10 space-y-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#111111]/15 rounded-full bg-[#F8F7F3] h-11 px-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white text-[#111111]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, watch.stock), q + 1))
                    }
                    aria-label="Increase quantity"
                    className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white text-[#111111]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => {
                    onAddToCart(watch, selectedColor, quantity);
                    onClose();
                  }}
                  className="flex-1 h-11 bg-[#111111] hover:bg-[#292929] disabled:opacity-40 text-white font-medium text-sm px-5 rounded-full transition-colors whitespace-nowrap"
                >
                  Add to Cart · {formatPKR(watch.price * quantity)}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => {
                    onBuyNow(watch, selectedColor, quantity);
                    onClose();
                  }}
                  className="h-11 bg-[#C6A66B] hover:bg-[#B49459] disabled:opacity-40 text-[#111111] font-semibold text-xs sm:text-sm rounded-full transition-colors whitespace-nowrap"
                >
                  Buy Now
                </button>
                <a
                  href={buildQuickWhatsAppWatchLink(
                    whatsappNumber,
                    watch,
                    selectedColor,
                    quantity,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 inline-flex items-center justify-center gap-2 border border-[#111111]/15 hover:border-[#111111] text-[#111111] font-medium text-xs sm:text-sm rounded-full transition-colors whitespace-nowrap"
                >
                  <span>WhatsApp Order</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-[#5C5C5C]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#8E703B]" />
                  Free Nationwide Delivery
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#8E703B]" />
                  12-Month Movement Warranty
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
