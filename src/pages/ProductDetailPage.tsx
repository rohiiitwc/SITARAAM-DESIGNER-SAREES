import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Heart, ShoppingBag, Zap, Minus, Plus, CheckCircle2, ZoomIn } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted, recentlyViewed, recordViewed } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setSelectedImage(0);
    setQty(1);

    apiFetch<{ product: Product; related: Product[] }>(`/api/products/${slug}`)
      .then((res) => {
        if (active) {
          setProduct(res.product);
          setRelated(res.related);
          recordViewed(res.product);
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, recordViewed]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-[3/4] bg-[#F8F1E5] rounded-xl animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 bg-[#F8F1E5] rounded animate-pulse" />
            <div className="h-6 w-1/3 bg-[#F8F1E5] rounded animate-pulse" />
            <div className="h-32 bg-[#F8F1E5] rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#38251D]">Saree Not Found</h1>
        <Link to="/sarees" className="inline-block px-6 py-3 rounded bg-[#641B2E] text-[#FFF8EA] text-sm">
          Return to Saree Collection
        </Link>
      </div>
    );
  }

  const images = product.images.length > 0 ? product.images : ['/images/saree-kanjivaram-maroon.jpg'];
  const wishlisted = isWishlisted(product.id);
  const recentOthers = recentlyViewed.filter((p) => p.id !== product.id).slice(0, 4);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#38251D]/70 flex items-center gap-2">
        <Link to="/" className="hover:text-[#641B2E]">Home</Link>
        <span>/</span>
        <Link to="/sarees" className="hover:text-[#641B2E]">Sarees</Link>
        <span>/</span>
        <span className="text-[#641B2E] font-medium">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="space-y-4">
          <div
            onMouseEnter={() => setZoomActive(true)}
            onMouseLeave={() => setZoomActive(false)}
            onMouseMove={handleMouseMove}
            className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#F8F1E5] border border-[#C6A15B]/40 cursor-zoom-in"
          >
            <img
              src={images[selectedImage]}
              alt={product.name}
              style={
                zoomActive
                  ? { transform: 'scale(1.85)', transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` }
                  : undefined
              }
              className="w-full h-full object-cover transition-transform duration-200"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#38251D]/75 text-[#FFF8EA] text-[11px]">
              <ZoomIn className="w-3.5 h-3.5" /> Hover to Zoom
            </span>
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  className={`w-20 h-24 rounded-lg overflow-hidden border-2 shrink-0 ${
                    selectedImage === i ? 'border-[#641B2E]' : 'border-[#C6A15B]/30 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">
              {product.category_name || product.fabric}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D] mt-1">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-semibold text-[#641B2E]">{formatINR(product.price)}</span>
              {product.original_price && product.original_price > product.price && (
                <span className="text-lg line-through text-[#38251D]/50">{formatINR(product.original_price)}</span>
              )}
              {product.discount_percent > 0 && (
                <span className="px-2.5 py-1 rounded bg-[#234B38]/10 text-[#234B38] text-xs font-semibold">
                  {product.discount_percent}% Off
                </span>
              )}
            </div>
            <p className="text-xs text-[#38251D]/65 mt-1">Inclusive of all taxes</p>
          </div>

          {product.offers && (
            <div className="p-3.5 rounded-lg bg-[#F8F1E5] border border-[#C6A15B]/40 text-xs text-[#38251D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#234B38] shrink-0" />
              <span>{product.offers}</span>
            </div>
          )}

          <p className="text-sm sm:text-base text-[#38251D]/85 leading-relaxed">{product.description}</p>

          {/* Availability & Quantity */}
          <div className="space-y-4 pt-2 border-t border-[#C6A15B]/25">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#38251D]/75">Availability:</span>
              <span className={`font-semibold ${product.stock > 0 ? 'text-[#234B38]' : 'text-[#800020]'}`}>
                {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Currently Sold Out'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-[#C6A15B]/60 rounded bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 hover:bg-[#F8F1E5]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 hover:bg-[#F8F1E5]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, qty)}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020] disabled:opacity-50 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Bag
              </button>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => {
                  addToCart(product, qty);
                  navigate('/checkout');
                }}
                className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded bg-[#C6A15B] text-[#38251D] text-sm font-semibold hover:bg-[#d8b46e] disabled:opacity-50 transition-colors"
              >
                <Zap className="w-4 h-4" /> Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Add to Wishlist"
                className="p-3.5 rounded border border-[#C6A15B] text-[#641B2E] hover:bg-[#F8F1E5]"
              >
                <Heart className={`w-5 h-5 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Saree Specifications */}
          <div className="bg-[#F8F1E5] rounded-xl p-5 border border-[#C6A15B]/35 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#641B2E]">Saree Specifications</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
              <div>
                <dt className="text-xs text-[#38251D]/60">Fabric</dt>
                <dd className="font-medium">{product.fabric}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#38251D]/60">Colour</dt>
                <dd className="font-medium">{product.color}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#38251D]/60">Saree Length</dt>
                <dd className="font-medium">{product.saree_length}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#38251D]/60">Occasion</dt>
                <dd className="font-medium">{product.occasion}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#38251D]/60">Blouse Details</dt>
                <dd className="font-medium">{product.blouse_details}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#38251D]/60">Care Instructions</dt>
                <dd className="font-medium">{product.care_instructions}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Related Sarees */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-[#C6A15B]/25">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#38251D] mb-6">
            You May Also Cherish
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentOthers.length > 0 && (
        <section className="pt-8 border-t border-[#C6A15B]/25">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#38251D] mb-6">
            Recently Viewed Sarees
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentOthers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
