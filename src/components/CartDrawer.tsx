import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';

export function CartDrawer() {
  const { cart, cartSubtotal, isCartOpen, setIsCartOpen, updateCartQty, removeFromCart, settings } = useStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();

  const freeThreshold = Number(settings.free_shipping_threshold || 2999);
  const baseDelivery = Number(settings.delivery_charge || 149);
  const deliveryCharge = cartSubtotal === 0 || cartSubtotal >= freeThreshold ? 0 : baseDelivery;
  const finalTotal = cartSubtotal + deliveryCharge;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isCartOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isCartOpen && dialog.open) {
      dialog.close();
    }
  }, [isCartOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => setIsCartOpen(false);
    const onClick = (e: MouseEvent) => {
      if (e.target === dialog) dialog.close();
    };
    dialog.addEventListener('close', onClose);
    dialog.addEventListener('click', onClick);
    return () => {
      dialog.removeEventListener('close', onClose);
      dialog.removeEventListener('click', onClick);
    };
  }, [setIsCartOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      className="m-0 ml-auto h-full max-h-none w-full max-w-md bg-[#FFF8EA] text-[#38251D] p-0 shadow-2xl border-l border-[#C6A15B]/40"
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#641B2E] text-[#FFF8EA]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C6A15B]" />
            <h2 id="cart-drawer-title" className="font-serif text-xl font-medium">
              Your Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            autoFocus
            aria-label="Close shopping bag"
            className="p-1.5 rounded-full hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping banner */}
        {cart.length > 0 && (
          <div className="px-6 py-2.5 bg-[#F8F1E5] border-b border-[#C6A15B]/25 text-xs text-center text-[#38251D]">
            {cartSubtotal >= freeThreshold ? (
              <span className="text-[#234B38] font-medium">✦ You have unlocked Complimentary Insured Shipping!</span>
            ) : (
              <span>
                Add <strong>{formatINR(freeThreshold - cartSubtotal)}</strong> more for complimentary shipping
              </span>
            )}
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#F8F1E5] flex items-center justify-center text-[#641B2E]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-[#38251D]">Your Bag is Empty</h3>
                <p className="text-sm text-[#38251D]/70 mt-1 max-w-xs">
                  Explore our curated Kanjivaram, Banarasi, and Bridal Pattu sarees to find your next heirloom drape.
                </p>
              </div>
              <Link
                to="/sarees"
                onClick={() => dialogRef.current?.close()}
                className="px-6 py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020] transition-colors"
              >
                Explore Sarees
              </Link>
            </div>
          ) : (
            cart.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex gap-4 pb-4 border-b border-[#C6A15B]/25"
              >
                <Link
                  to={`/saree/${product.slug}`}
                  onClick={() => dialogRef.current?.close()}
                  className="w-20 h-26 shrink-0 rounded overflow-hidden bg-[#F8F1E5]"
                >
                  <img
                    src={product.images[0] || '/images/saree-kanjivaram-maroon.jpg'}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/saree/${product.slug}`}
                      onClick={() => dialogRef.current?.close()}
                      className="font-serif text-base font-medium text-[#38251D] hover:text-[#641B2E] line-clamp-2"
                    >
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Remove ${product.name}`}
                      className="text-[#38251D]/50 hover:text-[#800020] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#38251D]/65 mt-0.5">{product.fabric} • {product.color}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#C6A15B]/50 rounded bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 hover:bg-[#F8F1E5]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-medium">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 hover:bg-[#F8F1E5]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-semibold text-sm text-[#641B2E]">
                      {formatINR(product.price * quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout */}
        {cart.length > 0 && (
          <div className="p-6 bg-[#F8F1E5] border-t border-[#C6A15B]/35 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#38251D]/80">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#38251D]/80">
                <span>Delivery Charges</span>
                <span>{deliveryCharge === 0 ? 'Complimentary' : formatINR(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base text-[#641B2E] pt-2 border-t border-[#C6A15B]/30">
                <span>Total Payable</span>
                <span>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                dialogRef.current?.close();
                navigate('/checkout');
              }}
              className="w-full py-3 rounded bg-[#641B2E] text-[#FFF8EA] font-medium text-sm tracking-wide hover:bg-[#800020] transition-colors shadow"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
