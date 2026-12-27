import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Heart, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';

export function QuickViewDialog() {
  const { quickViewProduct, setQuickViewProduct, addToCart, toggleWishlist, isWishlisted } = useStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (quickViewProduct) {
      setQty(1);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [quickViewProduct]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => setQuickViewProduct(null);
    const handleClick = (e: MouseEvent) => {
      if (e.target === dialog) dialog.close();
    };
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('click', handleClick);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleClick);
    };
  }, [setQuickViewProduct]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="quickview-title"
      className="m-auto w-[94vw] max-w-3xl rounded-xl bg-[#FFF8EA] text-[#38251D] p-0 shadow-2xl border border-[#C6A15B]/50"
    >
      {quickViewProduct && (
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative bg-[#F8F1E5] aspect-[3/4] md:aspect-auto">
            <img
              src={quickViewProduct.images[0] || '/images/saree-kanjivaram-maroon.jpg'}
              alt={quickViewProduct.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#641B2E] font-medium">
                    {quickViewProduct.fabric} • {quickViewProduct.occasion}
                  </p>
                  <h2 id="quickview-title" className="font-serif text-2xl font-semibold text-[#38251D] mt-1">
                    {quickViewProduct.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  autoFocus
                  aria-label="Close quick view"
                  className="p-1.5 rounded-full hover:bg-[#F8F1E5] text-[#38251D]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-[#641B2E]">{formatINR(quickViewProduct.price)}</span>
                {quickViewProduct.original_price && quickViewProduct.original_price > quickViewProduct.price && (
                  <span className="text-sm line-through text-[#38251D]/50">
                    {formatINR(quickViewProduct.original_price)}
                  </span>
                )}
                {quickViewProduct.discount_percent > 0 && (
                  <span className="text-xs font-semibold text-[#234B38] bg-[#234B38]/10 px-2 py-0.5 rounded">
                    Save {quickViewProduct.discount_percent}%
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm text-[#38251D]/85 leading-relaxed line-clamp-4">
                {quickViewProduct.description}
              </p>

              <dl className="mt-4 space-y-1.5 text-xs border-t border-[#C6A15B]/25 pt-3">
                <div className="flex justify-between">
                  <dt className="text-[#38251D]/65">Colour:</dt>
                  <dd className="font-medium">{quickViewProduct.color}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#38251D]/65">Length:</dt>
                  <dd className="font-medium">{quickViewProduct.saree_length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#38251D]/65">Availability:</dt>
                  <dd className={`font-medium ${quickViewProduct.stock > 0 ? 'text-[#234B38]' : 'text-[#800020]'}`}>
                    {quickViewProduct.stock > 0 ? `In Stock (${quickViewProduct.stock})` : 'Out of Stock'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#C6A15B]/60 rounded bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-2 hover:bg-[#F8F1E5]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 text-sm font-medium">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(quickViewProduct.stock || 1, q + 1))}
                    aria-label="Increase quantity"
                    className="p-2 hover:bg-[#F8F1E5]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={quickViewProduct.stock <= 0}
                  onClick={() => {
                    addToCart(quickViewProduct, qty);
                    dialogRef.current?.close();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020] disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(quickViewProduct)}
                  aria-label="Toggle wishlist"
                  className="p-2.5 rounded border border-[#C6A15B] text-[#641B2E] hover:bg-[#F8F1E5]"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted(quickViewProduct.id) ? 'fill-current' : ''}`} />
                </button>
              </div>

              <Link
                to={`/saree/${quickViewProduct.slug}`}
                onClick={() => dialogRef.current?.close()}
                className="block w-full text-center py-2 text-xs font-medium uppercase tracking-wider text-[#641B2E] hover:underline"
              >
                View Full Saree Details →
              </Link>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
