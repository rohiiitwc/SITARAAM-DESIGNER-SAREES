import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Award, ShieldCheck, HeartHandshake, Star, ArrowRight, Instagram, ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

const HERO_LOOKS = [
  {
    id: 'kanjivaram',
    label: '01 · Kanjivaram',
    title: 'Royal Maroon & Zari',
    subtitle: 'Handpicked temple-border silk drapes',
    image: '/images/hero-saree.jpg',
    to: '/sarees?category=kanjivaram-silk-sarees',
  },
  {
    id: 'banarasi',
    label: '02 · Banarasi',
    title: 'Burgundy Floral Brocade',
    subtitle: 'Timeless North Indian festive weaves',
    image: '/images/saree-banarasi-burgundy.jpg',
    to: '/sarees?category=banarasi-silk-sarees',
  },
  {
    id: 'pattu',
    label: '03 · Bridal Pattu',
    title: 'Emerald Bridal Grace',
    subtitle: 'Auspicious greens & antique gold',
    image: '/images/saree-pattu-green.jpg',
    to: '/sarees?category=pattu-sarees',
  },
];

const TRADITIONAL_COLLECTIONS = [
  {
    title: 'Wedding Collection',
    tag: 'Auspicious',
    description: 'Maroons, deep greens, and antique gold zari weaves crafted for wedding celebrations.',
    image: '/images/saree-kanjivaram-maroon.jpg',
    to: '/sarees?occasion=Wedding',
  },
  {
    title: 'Festive Collection',
    tag: 'Celebration',
    description: 'Luminous drapes in rich jewel tones and celebratory zari for Diwali & Puja.',
    image: '/images/saree-festive-gold.jpg',
    to: '/sarees?category=festive-wear',
  },
  {
    title: 'Bridal Collection',
    tag: 'Heirloom',
    description: 'Bridal Pattu and Banarasi sarees designed for the grandest moments.',
    image: '/images/saree-pattu-green.jpg',
    to: '/sarees?occasion=Bridal',
  },
  {
    title: 'Everyday Elegance',
    tag: 'Breathable',
    description: 'Handloom cotton and feather-light soft silk sarees for effortless daily grace.',
    image: '/images/saree-cotton-rust.jpg',
    to: '/sarees?category=cotton-sarees',
  },
  {
    title: 'Heritage Silk Collection',
    tag: 'Timeless',
    description: 'Classic Kanjivaram and Banarasi silk weaves honoring centuries of Indian artistry.',
    image: '/images/saree-banarasi-burgundy.jpg',
    to: '/sarees?category=kanjivaram-silk-sarees',
  },
];

const WHY_CHOOSE_US = [
  {
    icon: Sparkles,
    title: 'Authentic Traditional Collections',
    desc: 'Exclusively curated traditional Indian sarees celebrating regional weaves, rich textures, and cultural grace.',
  },
  {
    icon: Award,
    title: 'Carefully Selected Designs',
    desc: 'Every saree is thoughtfully chosen for its colour harmony, zari detailing, and timeless drape.',
  },
  {
    icon: ShieldCheck,
    title: 'Premium Quality',
    desc: 'Focused on fine craftsmanship, clean finishing, and enduring elegance across every weave.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer-Focused Service',
    desc: 'A trustworthy family-owned boutique offering attentive guidance, secure checkout, and careful packaging.',
  },
];

const SOCIAL_GALLERY = [
  { src: '/images/saree-kanjivaram-maroon.jpg', alt: 'Royal Kanjivaram Silk Saree styling', label: 'Kanjivaram' },
  { src: '/images/saree-banarasi-burgundy.jpg', alt: 'Banarasi Silk Saree festive drape', label: 'Banarasi' },
  { src: '/images/saree-pattu-green.jpg', alt: 'Bridal Pattu Saree traditional look', label: 'Bridal Pattu' },
  { src: '/images/saree-softsilk-ivory.jpg', alt: 'Ivory Soft Silk Saree daytime elegance', label: 'Soft Silk' },
  { src: '/images/saree-festive-gold.jpg', alt: 'Antique Gold Festive Saree look', label: 'Festive' },
  { src: '/images/saree-cotton-rust.jpg', alt: 'Handloom Cotton Saree everyday styling', label: 'Handloom Cotton' },
];

export function HomePage() {
  const { categories, settings, testimonials, user } = useStore();
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [activeLookIdx, setActiveLookIdx] = useState(0);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const bestRes = await apiFetch<{ products: Product[] }>('/api/products?isBestSeller=true');
        if (active) {
          setBestSellers(bestRes.products.slice(0, 4));
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterStatus({ type: 'ok', msg: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus({ type: 'err', msg: err instanceof Error ? err.message : 'Subscription failed.' });
    }
  };

  const activeLook = HERO_LOOKS[activeLookIdx];
  const heroMainImg = activeLookIdx === 0 && settings.hero_image ? settings.hero_image : activeLook.image;

  return (
    <div className="overflow-x-hidden">
      {/* C. Unique Split Editorial Luxury Hero */}
      <section className="relative bg-gradient-to-br from-[#FFF8EA] via-[#F8F1E5] to-[#F3E6D0] border-b border-[#C6A15B]/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-10 sm:pb-14 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6 space-y-5 animate-fade-in">
              <p className="font-display italic text-xl sm:text-2xl text-[#641B2E] font-semibold tracking-wide">
                <span className="text-[#C6A15B] not-italic mr-2">✦</span>
                Namaste, {user?.name || 'Guest'} Garu
              </p>

              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#641B2E]/10 border border-[#C6A15B]/40 text-[11px] uppercase tracking-[0.26em] text-[#641B2E] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#641B2E]" />
                <span>Traditional Indian Saree House</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[62px] font-semibold leading-[1.06] text-[#38251D]">
                {settings.hero_heading || (
                  <>
                    Elegance <span className="italic font-normal text-[#641B2E]">Woven</span> in Tradition
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-[#38251D]/80 leading-relaxed max-w-xl font-light">
                {settings.hero_subheading ||
                  'Discover the timeless beauty of Indian sarees, where every weave tells a story of heritage, grace and craftsmanship.'}
              </p>

              {/* Interactive Lookbook Switcher */}
              <div className="pt-1 space-y-2.5">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#38251D]/55 font-semibold">
                  Featured Weaves
                </p>
                <div className="flex flex-wrap gap-2">
                  {HERO_LOOKS.map((look, idx) => (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => setActiveLookIdx(idx)}
                      className={`px-4 py-2 rounded-full text-xs font-medium tracking-wider transition-all ${
                        activeLookIdx === idx
                          ? 'bg-[#641B2E] text-[#FFF8EA] shadow-md'
                          : 'bg-white/70 text-[#38251D] border border-[#C6A15B]/40 hover:border-[#641B2E]'
                      }`}
                    >
                      {look.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-3">
                <Link
                  to="/sarees"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#641B2E] text-[#FFF8EA] font-medium text-xs sm:text-sm tracking-[0.16em] uppercase hover:bg-[#800020] transition-all shadow-lg hover:shadow-xl"
                >
                  EXPLORE COLLECTION <ArrowRight className="w-4 h-4 text-[#C6A15B]" />
                </Link>
                <Link
                  to="/sarees?new=true"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-[#641B2E]/50 text-[#641B2E] font-medium text-xs sm:text-sm tracking-[0.16em] uppercase hover:bg-[#641B2E] hover:text-[#FFF8EA] transition-colors"
                >
                  SHOP NOW
                </Link>
              </div>
            </div>

            {/* Right Architectural Arch Frame */}
            <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[460px]">
                {/* Offset Antique Gold Arch Border */}
                <div
                  aria-hidden="true"
                  className="absolute -top-3 -right-3 w-full h-full arch-frame border border-[#C6A15B]/70 pointer-events-none"
                />
                <div className="relative arch-frame overflow-hidden aspect-[4/5] shadow-2xl border-2 border-[#FFF8EA] bg-[#38251D]">
                  <img
                    src={heroMainImg}
                    alt={`${activeLook.title} — SITARAAM DESIGNER SAREES`}
                    fetchPriority="high"
                    className="w-full h-full object-cover transition-all duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#38251D]/70 via-transparent to-transparent" />

                  {/* Floating Glassmorphic Caption Card */}
                  <Link
                    to={activeLook.to}
                    className="absolute bottom-5 left-5 right-5 p-4 rounded-2xl glass-cream border border-[#C6A15B]/50 flex items-center justify-between gap-3 hover:bg-[#FFF8EA] transition-colors shadow-lg"
                  >
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#641B2E] font-semibold">
                        {activeLook.label}
                      </p>
                      <p className="font-serif text-lg font-semibold text-[#38251D]">{activeLook.title}</p>
                      <p className="text-xs text-[#38251D]/70">{activeLook.subtitle}</p>
                    </div>
                    <span className="w-10 h-10 rounded-full bg-[#641B2E] text-[#C6A15B] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. Shop by Category — Architectural Arch Windows */}
      <section className="py-12 sm:py-14 bg-[#FFF8EA] heritage-pattern">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#641B2E] font-semibold mb-2">
                01 · Curated Weaves
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">
                Shop by Saree Category
              </h2>
            </div>
            <Link
              to="/sarees"
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] font-semibold text-[#641B2E] hover:text-[#800020]"
            >
              Browse All Categories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 sm:gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/sarees?category=${cat.slug}`}
                className="group flex flex-col items-center text-center"
              >
                <div className="relative w-full aspect-[3/4] arch-frame overflow-hidden bg-[#F8F1E5] border border-[#C6A15B]/45 group-hover:border-[#641B2E] shadow-sm group-hover:shadow-xl transition-all duration-500">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#38251D]/75 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
                  <div className="absolute inset-x-3 bottom-3.5">
                    <h3 className="font-serif text-sm sm:text-base font-medium text-[#FFF8EA] group-hover:text-[#C6A15B] transition-colors">
                      {cat.name}
                    </h3>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* F. Best Sellers */}
      <section className="py-12 sm:py-14 bg-[#F8F1E5] border-y border-[#C6A15B]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#234B38] font-semibold mb-2">
                02 · Most Cherished
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">Best Sellers</h2>
            </div>
            <Link
              to="/sarees?bestseller=true"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#234B38]/40 text-xs uppercase tracking-[0.16em] font-semibold text-[#234B38] hover:bg-[#234B38] hover:text-[#FFF8EA] transition-colors"
            >
              Explore Best Sellers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* G. Traditional Collections — Modern Bento Grid */}
      <section id="collections" className="py-12 sm:py-14 bg-[#FFF8EA] border-y border-[#C6A15B]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#641B2E] font-semibold mb-2">
              04 · Signature Edits
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">Traditional Collections</h2>
            <div className="zari-divider w-32 mx-auto mt-4" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {TRADITIONAL_COLLECTIONS.map((col, idx) => {
              const spanClass =
                idx === 0
                  ? 'md:col-span-7 aspect-[16/10]'
                  : idx === 1
                  ? 'md:col-span-5 aspect-[4/3] md:aspect-auto'
                  : 'md:col-span-4 aspect-[4/3]';
              return (
                <div
                  key={col.title}
                  className={`group relative rounded-2xl overflow-hidden shadow-md border border-[#C6A15B]/40 ${spanClass}`}
                >
                  <img
                    src={col.image}
                    alt={col.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#38251D]/90 via-[#38251D]/25 to-transparent" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full glass-cream text-[10px] uppercase tracking-[0.2em] font-semibold text-[#641B2E]">
                    {col.tag}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-6 text-[#FFF8EA]">
                    <h3 className="font-serif text-2xl font-semibold">{col.title}</h3>
                    <p className="text-xs text-[#F8F1E5]/85 mt-1 max-w-md line-clamp-2">{col.description}</p>
                    <Link
                      to={col.to}
                      className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-[#C6A15B] text-[#38251D] text-[11px] font-semibold uppercase tracking-wider hover:bg-[#d8b46e] transition-colors"
                    >
                      Explore Collection <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* H. Brand Story Section — Editorial Overlapping Frames */}
      <section className="py-12 sm:py-16 bg-[#F8F1E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-[#C6A15B]/45 aspect-[4/3]">
                <img
                  src={settings.about_image || '/images/boutique-story.jpg'}
                  alt="SITARAAM DESIGNER SAREES Traditional Boutique"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="hidden sm:flex items-center gap-3 absolute -bottom-5 -right-4 px-5 py-3.5 rounded-2xl glass-cream border border-[#C6A15B]/60 shadow-xl animate-float-slow">
                <span className="w-2.5 h-2.5 rounded-full bg-[#234B38]" />
                <div className="text-xs">
                  <p className="font-serif font-semibold text-[#641B2E]">Family-Owned Heritage</p>
                  <p className="text-[#38251D]/70">Exclusively Traditional Sarees</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#641B2E] font-semibold">
                05 · Our Heritage
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#38251D] leading-tight">
                {settings.about_heading || 'Where Tradition Meets Timeless Elegance'}
              </h2>
              <div className="zari-divider w-28" />
              <p className="text-base text-[#38251D]/85 leading-relaxed font-light">
                {settings.about_description ||
                  'At SITARAAM DESIGNER SAREES, we celebrate the beauty of Indian traditions through carefully selected sarees that reflect elegance, culture and craftsmanship. Every collection brings together timeless designs and the charm of traditional Indian fashion.'}
              </p>
              <div className="pt-3">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#641B2E] text-[#FFF8EA] text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#800020] transition-colors shadow"
                >
                  Read Our Story <ArrowRight className="w-4 h-4 text-[#C6A15B]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* I. Why Choose Us */}
      <section className="py-12 sm:py-14 bg-[#641B2E] text-[#FFF8EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#C6A15B] font-semibold mb-2">
              The Sitaraam Promise
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold">Why Choose Us</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-7 rounded-2xl bg-[#800020]/45 border border-[#C6A15B]/30 hover:border-[#C6A15B]/70 transition-colors text-center space-y-3"
                >
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#C6A15B]/20 flex items-center justify-center text-[#C6A15B]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-xl font-medium text-[#FFF8EA]">{item.title}</h3>
                  <p className="text-sm text-[#F8F1E5]/80 leading-relaxed font-light">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* J. Customer Testimonials */}
      <section className="py-12 sm:py-14 bg-[#F8F1E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#641B2E] font-semibold mb-2">
              Voices of Grace
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">Customer Testimonials</h2>
            <p className="text-xs text-[#38251D]/60 mt-2">
              Sample demonstration testimonials shown below — editable in the Admin Dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <blockquote
                key={t.id}
                className="p-7 rounded-2xl bg-[#FFF8EA] border border-[#C6A15B]/35 shadow-sm flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1 text-[#C6A15B]" aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    {Boolean(t.is_demo) && (
                      <span className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F8F1E5] text-[#38251D]/65 border border-[#C6A15B]/30">
                        Sample Review
                      </span>
                    )}
                  </div>
                  <p className="font-display text-lg text-[#38251D]/90 italic leading-relaxed">“{t.quote}”</p>
                </div>

                <footer className="pt-3 border-t border-[#C6A15B]/20">
                  <p className="font-serif font-semibold text-[#641B2E]">{t.customer_name}</p>
                  <p className="text-xs text-[#38251D]/65">
                    {t.location} • {t.saree_purchased}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* K. Instagram / Saree Lookbook Gallery */}
      <section className="py-12 sm:py-14 bg-[#FFF8EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#641B2E] font-semibold mb-2">
                Follow Our Drapes
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">Saree Styling Lookbook</h2>
            </div>
            <a
              href={settings.instagram_url || 'https://instagram.com'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#641B2E] text-[#641B2E] text-xs font-semibold uppercase tracking-wider hover:bg-[#641B2E] hover:text-[#FFF8EA] transition-colors"
            >
              <Instagram className="w-4 h-4" /> Follow Us
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {SOCIAL_GALLERY.map((img, i) => (
              <Link
                key={i}
                to="/sarees"
                className={`group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F8F1E5] border border-[#C6A15B]/30 ${
                  i % 2 === 1 ? 'lg:translate-y-4' : ''
                }`}
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#38251D]/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="absolute bottom-3 left-3 right-3 text-center text-[11px] uppercase tracking-widest text-[#FFF8EA] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  {img.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* L. Newsletter */}
      <section className="py-12 sm:py-14 bg-[#F8F1E5] border-t border-[#C6A15B]/30">
        <div className="max-w-2xl mx-auto px-4 text-center space-y-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#641B2E] font-semibold">Royal Invitations</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">
            Stay Connected with Tradition
          </h2>
          <p className="text-sm sm:text-base text-[#38251D]/80 font-light">
            Be the first to discover our latest collections, special offers and timeless styles.
          </p>

          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3 pt-2 max-w-lg mx-auto">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-5 py-3.5 rounded-full bg-white border border-[#C6A15B]/60 text-sm text-[#38251D] focus:outline-none focus:border-[#641B2E]"
            />
            <button
              type="submit"
              className="px-7 py-3.5 rounded-full bg-[#641B2E] text-[#FFF8EA] text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#800020] transition-colors shadow"
            >
              Subscribe
            </button>
          </form>

          {newsletterStatus && (
            <p
              role="status"
              className={`text-xs font-medium ${
                newsletterStatus.type === 'ok' ? 'text-[#234B38]' : 'text-[#800020]'
              }`}
            >
              {newsletterStatus.msg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
