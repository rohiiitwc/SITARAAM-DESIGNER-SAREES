import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export function WishlistPage() {
  const { wishlist } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-[#C6A15B]/30 pb-5">
        <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">Saved Drapes</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D] mt-1">My Wishlist</h1>
      </div>

      {wishlist.length === 0 ? (
        <div className="text-center py-16 bg-[#F8F1E5] rounded-xl border border-[#C6A15B]/30 space-y-4">
          <Heart className="w-10 h-10 mx-auto text-[#641B2E]" />
          <p className="font-serif text-2xl text-[#38251D]">Your wishlist is empty.</p>
          <Link to="/sarees" className="inline-block px-6 py-3 rounded bg-[#641B2E] text-[#FFF8EA] text-sm">
            Discover Sarees
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
