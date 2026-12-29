import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

const FABRICS = ['All', 'Silk', 'Banarasi Silk', 'Pattu Silk', 'Soft Silk', 'Cotton', 'Silk Blend'];
const COLORS = ['All', 'Deep Maroon', 'Royal Burgundy', 'Deep Green', 'Ivory Cream', 'Antique Gold', 'Terracotta Rust'];
const OCCASIONS = [
  'All',
  'Wedding',
  'Bridal',
  'Festive',
  'Function Wear',
  'Party',
  'Occasional',
  'Daily Wear',
  'Travel Wear',
  'Everyday',
  'Traditional',
];

export function CatalogPage() {
  const { categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const fabric = searchParams.get('fabric') || 'All';
  const color = searchParams.get('color') || 'All';
  const occasion = searchParams.get('occasion') || 'All';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const isNew = searchParams.get('new') === 'true';
  const isBestSeller = searchParams.get('bestseller') === 'true';

  const [sliderPrice, setSliderPrice] = useState<number>(maxPrice ? Number(maxPrice) : 20000);

  useEffect(() => {
    setSliderPrice(maxPrice ? Number(maxPrice) : 20000);
  }, [maxPrice]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const current = maxPrice ? Number(maxPrice) : 20000;
      if (sliderPrice !== current) {
        const next = new URLSearchParams(searchParams);
        if (sliderPrice >= 20000) {
          next.delete('maxPrice');
        } else {
          next.set('maxPrice', String(sliderPrice));
        }
        setSearchParams(next, { replace: true });
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [sliderPrice, maxPrice, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const clearAll = () => setSearchParams({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category && category !== 'all') params.set('category', category);
    if (fabric && fabric !== 'All') params.set('fabric', fabric);
    if (color && color !== 'All') params.set('color', color);
    if (occasion && occasion !== 'All') params.set('occasion', occasion);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort) params.set('sort', sort);
    if (isNew) params.set('isNewArrival', 'true');
    if (isBestSeller) params.set('isBestSeller', 'true');

    apiFetch<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, fabric, color, occasion, maxPrice, sort, isNew, isBestSeller]);

  const activeCategory = categories.find((c) => c.slug === category);

  const sectionBanner = isNew
    ? {
        eyebrow: 'Just Arrived · Fresh From the Loom',
        title: 'New Arrival Sarees',
        subtitle: 'Discover our newest Kanjivaram, Banarasi, Soft Silk, and Handloom Cotton drapes.',
        image: '/images/saree-festive-peacock.jpg',
      }
    : isBestSeller
    ? {
        eyebrow: 'Most Cherished · Boutique Favorites',
        title: 'Best-Selling Sarees',
        subtitle: 'Timeless weaves loved for weddings, receptions, and auspicious celebrations.',
        image: '/images/saree-wedding-bridal.jpg',
      }
    : activeCategory
    ? {
        eyebrow: 'SITARAAM CATEGORY',
        title: activeCategory.name,
        subtitle: activeCategory.description || 'Curated traditional Indian sarees for timeless elegance.',
        image: activeCategory.image_url,
      }
    : {
        eyebrow: 'SITARAAM COLLECTION',
        title: 'Traditional Indian Sarees',
        subtitle: 'Curated exclusively around pure Indian saree weaves, heritage borders, and festive elegance.',
        image: '/images/saree-kanjivaram-maroon.jpg',
      };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Editorial Section Visual Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#641B2E] via-[#4d1423] to-[#38251D] text-[#FFF8EA] p-6 sm:p-8 mb-6 border border-[#C6A15B]/45 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C6A15B] font-semibold">
              {sectionBanner.eyebrow}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#FFF8EA]">
              {sectionBanner.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#F8F1E5]/80 font-light">
              {sectionBanner.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block w-20 h-24 arch-frame overflow-hidden border border-[#C6A15B]/70 shadow-lg">
              <img
                src={sectionBanner.image}
                alt={sectionBanner.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#C6A15B] bg-[#FFF8EA] text-[#38251D] text-xs font-semibold"
              >
                <SlidersHorizontal className="w-4 h-4" /> Filters
              </button>

              <label htmlFor="sort-select" className="sr-only">
                Sort sarees
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="px-4 py-2.5 rounded-full bg-[#FFF8EA] border border-[#C6A15B] text-xs sm:text-sm text-[#38251D] font-medium focus:outline-none"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="popularity">Sort: Popularity</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-8">
        {/* Filters Sidebar — stays fixed on desktop while product grid scrolls */}
        <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block lg:sticky lg:top-32 lg:self-start lg:max-h-[calc(100vh-9.5rem)] lg:overflow-y-auto space-y-6 bg-[#F8F1E5] p-5 rounded-xl border border-[#C6A15B]/35 h-fit`}>
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Refine Sarees</h2>
            <button type="button" onClick={clearAll} className="text-xs text-[#800020] hover:underline">
              Reset All
            </button>
          </div>

          {/* Search */}
          <div>
            <label htmlFor="catalog-search" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#38251D]/50" />
              <input
                id="catalog-search"
                type="search"
                value={q}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder="Weave, colour, name..."
                className="w-full pl-9 pr-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Saree Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => updateParam('category', e.target.value)}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            >
              <option value="all">All Saree Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Fabric */}
          <div>
            <label htmlFor="filter-fabric" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Fabric
            </label>
            <select
              id="filter-fabric"
              value={fabric}
              onChange={(e) => updateParam('fabric', e.target.value)}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            >
              {FABRICS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Colour */}
          <div>
            <label htmlFor="filter-color" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Colour
            </label>
            <select
              id="filter-color"
              value={color}
              onChange={(e) => updateParam('color', e.target.value)}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            >
              {COLORS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Occasion */}
          <div>
            <label htmlFor="filter-occasion" className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Occasion
            </label>
            <select
              id="filter-occasion"
              value={occasion}
              onChange={(e) => updateParam('occasion', e.target.value)}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            >
              {OCCASIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          {/* Max Price */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider mb-2.5">
              <label htmlFor="filter-price">Maximum Price</label>
              <span className="text-[#641B2E]">
                {sliderPrice < 20000 ? `₹${sliderPrice.toLocaleString('en-IN')}` : 'Any'}
              </span>
            </div>
            <input
              id="filter-price"
              type="range"
              min={1500}
              max={20000}
              step={500}
              value={sliderPrice}
              onChange={(e) => setSliderPrice(Number(e.target.value))}
              style={
                {
                  '--range-progress': `${((sliderPrice - 1500) / (20000 - 1500)) * 100}%`,
                } as React.CSSProperties
              }
              className="sitaraam-range w-full cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[#38251D]/55 mt-1.5">
              <span>₹1,500</span>
              <span>₹20,000+</span>
            </div>
          </div>
        </aside>

        {/* Product Grid — independent scroll area on desktop */}
        <div className="lg:col-span-3 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto lg:pr-2">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[3/4] rounded-lg bg-[#F8F1E5] animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 bg-[#F8F1E5] rounded-xl border border-[#C6A15B]/30 space-y-4">
              <p className="font-serif text-2xl text-[#38251D]">No sarees match your current filters.</p>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm"
              >
                <X className="w-4 h-4" /> Clear Filters
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs text-[#38251D]/65 mb-4">Showing {products.length} curated sarees</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
