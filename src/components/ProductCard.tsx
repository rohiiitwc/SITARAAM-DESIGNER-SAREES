import { Link } from 'react-router-dom';
import { Heart, Eye, ShoppingBag, ArrowUpRight } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../lib/api';
import { useStore } from '../context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const wishlisted = isWishlisted(product.id);
  const primaryImg = product.images[0] || '/images/saree-kanjivaram-maroon.jpg';
  const secondaryImg = product.images[1] || primaryImg;

  return (
    <article className="group flex flex-col bg-[#FFF8EA] rounded-2xl overflow-hidden border border-[#C6A15B]/25 hover:border-[#C6A15B]/70 shadow-[0_6px_24px_-12px_rgba(56,37,29,0.18)] hover:shadow-[0_18px_36px_-14px_rgba(100,27,46,0.22)] transition-all duration-500">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#F8F1E5]">
        <Link to={`/saree/${product.slug}`} className="block w-full h-full">
          <img
            src={primaryImg}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          {secondaryImg !== primaryImg && (
            <img
              src={secondaryImg}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#38251D]/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        </Link>

        <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5">
          {product.is_new_arrival && (
            <span className="px-3 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.18em] bg-[#234B38]/90 backdrop-blur-sm text-[#FFF8EA] shadow-sm">
              New Arrival
            </span>
          )}
          {product.discount_percent > 0 && (
            <span className="px-3 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.15em] bg-[#800020]/90 backdrop-blur-sm text-[#FFF8EA] shadow-sm">
              {product.discount_percent}% Off
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`absolute top-3.5 right-3.5 p-2.5 rounded-full backdrop-blur-md shadow-sm transition-all duration-300 ${
            wishlisted
              ? 'bg-[#641B2E] text-[#FFF8EA] scale-105'
              : 'bg-[#FFF8EA]/85 text-[#38251D] hover:bg-[#641B2E] hover:text-[#FFF8EA]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>

        <div className="absolute inset-x-3.5 bottom-3.5 flex items-center gap-2 translate-y-2 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 transition-all duration-300">
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#641B2E]/95 backdrop-blur-md text-[#FFF8EA] text-xs font-medium tracking-wide hover:bg-[#800020] disabled:opacity-50 shadow-md transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C6A15B]" />
            Add to Bag
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="p-2.5 rounded-full bg-[#FFF8EA]/95 backdrop-blur-md text-[#38251D] hover:bg-[#C6A15B] hover:text-[#38251D] shadow-md transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {product.stock <= 0 && (
          <div className="absolute inset-x-0 bottom-0 bg-[#38251D]/85 text-[#FFF8EA] text-center py-2 text-[11px] uppercase tracking-[0.2em]">
            Sold Out
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-[#641B2E]/75 font-medium mb-1.5">
            <span>{product.fabric}</span>
            <span>{product.color}</span>
          </div>
          <Link to={`/saree/${product.slug}`} className="group/title inline-flex items-start justify-between gap-2 w-full">
            <h3 className="font-serif text-base sm:text-lg font-medium text-[#38251D] group-hover/title:text-[#641B2E] transition-colors line-clamp-2 leading-snug">
              {product.name}
            </h3>
            <ArrowUpRight className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1 opacity-60 group-hover/title:opacity-100 transition-opacity" />
          </Link>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#C6A15B]/20">
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-semibold text-[#641B2E]">
              {formatINR(product.price)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-xs text-[#38251D]/45 line-through">
                {formatINR(product.original_price)}
              </span>
            )}
          </div>
          <Link
            to={`/saree/${product.slug}`}
            className="text-[11px] uppercase tracking-wider font-medium text-[#38251D]/75 hover:text-[#641B2E]"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
