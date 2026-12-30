import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ABOUT_SHOWCASE = [
  {
    image: '/images/about-1.jpg',
    eyebrow: '01 · Signature Boutique Display',
    title: 'Graceful Drapes & Floral Zari Detailing',
    text: 'Featured in our showroom alcove, this warm rust-terracotta saree with woven lotus motifs, an ornate gold zari border, and a textured golden brocade blouse reflects our eye for timeless, balanced styling.',
  },
  {
    image: '/images/about-2.jpg',
    eyebrow: '02 · Extensive Showroom Collection',
    title: 'Every Shade & Weave Under One Roof',
    text: 'Our shelves are thoughtfully organized with hundreds of sarees—from breathable daily-wear and travel-friendly drapes to vibrant festive and pastel collections—so every visitor can browse comfortably.',
  },
  {
    image: '/images/about-3.jpg',
    eyebrow: '03 · Heritage Artistry',
    title: 'Traditional Kalamkari & Folk Motifs',
    text: 'Inspired by classical Indian storytelling art, these drapes feature intricate figurative motifs, peacocks, and elephant-bordered weaves—curated for cultural gatherings and connoisseurs of traditional design.',
  },
  {
    image: '/images/about-4.jpg',
    eyebrow: '04 · Occasion & Function Wear',
    title: 'Brocade Silks with Luminous Zari Borders',
    text: 'Displayed side by side at our counter, these pastel, sage, and jewel-toned sarees combine delicate bird and floral patterns with rich antique gold zari borders for weddings, functions, and celebrations.',
  },
  {
    image: '/images/about-5.jpg',
    eyebrow: '05 · Bridal & Festive Sets',
    title: 'Hand-Embellished Blouse Craftsmanship',
    text: 'Each boxed festive and bridal saree set is paired with intricately embellished peacock and floral blouse work, bringing together rich colour palettes and celebratory elegance.',
  },
  {
    image: '/images/about-6.jpg',
    eyebrow: '06 · Contrast Pallu & Sheen',
    title: 'Peacock-Teal & Crimson Contrast Weaves',
    text: 'Unfolded across our table, this peacock-teal saree with delicate floral zari stripes and a bold crimson contrast border and pallu showcases the finish, drape, and vibrancy our boutique stands for.',
  },
];

export function AboutPage() {
  const { settings } = useStore();
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* 1st Section: Our Story & Founder Portrait (Photo Left, Story Right) */}
      <section className="space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-2.5">
          <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">About Us · Estd. 1997</p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#38251D]">
            Our Story – A Legacy of Trust Since 1997
          </h1>
          <p className="font-serif italic text-lg sm:text-xl text-[#641B2E]">
            Rooted in Tradition. Growing with Trust.
          </p>
          <div className="zari-divider w-36 mx-auto pt-1" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start bg-[#F8F1E5] rounded-2xl p-6 sm:p-8 border border-[#C6A15B]/45 shadow-sm">
          {/* Left Side: Founder Photo */}
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <figure className="bg-[#FFF8EA] rounded-2xl p-3 border border-[#C6A15B]/50 shadow-md">
              <div className="rounded-xl overflow-hidden bg-white">
                <img
                  src="/images/founder-seetharamaiah.jpg"
                  alt="Shree Gajula Seetharamaiah, Founder of SITARAAM DESIGNER SAREES"
                  className="w-full h-auto object-cover"
                />
              </div>
              <figcaption className="pt-3 pb-1 text-center space-y-0.5">
                <p className="font-serif text-lg font-semibold text-[#641B2E]">Shree Gajula Seetharamaiah</p>
                <p className="text-xs uppercase tracking-[0.18em] text-[#38251D]/70 font-medium">
                  Founder · Estd. 1997
                </p>
              </figcaption>
            </figure>
          </div>

          {/* Right Side: Full Story */}
          <div className="lg:col-span-8 space-y-6 text-[#38251D]/90 leading-relaxed text-[15px]">
            <div className="space-y-3">
              <p>
                Every great journey begins with a vision. The journey of{' '}
                <strong className="text-[#641B2E]">SITARAAM DESIGNER SAREES</strong> began in 1997 with the vision and
                determination of our founder, <strong className="text-[#38251D]">Shree Gajula Seetharamaiah</strong>.
              </p>
              <p>
                What started as a humble saree business serving local communities gradually grew into a trusted name
                among saree lovers. With dedication, perseverance, and the continued support of our customers, the
                business expanded beyond local areas into neighbouring towns and major cities.
              </p>
              <p>
                Over the years, this journey has been shaped by the love, confidence, and trust of countless customers
                across Andhra Pradesh and Telangana.
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#C6A15B]/30">
              <h2 className="font-serif text-2xl font-semibold text-[#641B2E]">Our Journey</h2>
              <p>
                From our humble beginnings in 1997 to our growing presence across towns and cities, our journey
                represents years of dedication, heartfelt customer relationships, and an enduring passion for sarees.
              </p>
              <p>
                Our founder, Shree Gajula Seetharamaiah, laid the foundation of this business with a simple yet powerful
                vision: to build a saree destination that people could trust and return to with confidence.
              </p>
              <p>
                Today, that vision continues to inspire us as we connect with customers across regions, bringing the
                beauty and elegance of sarees closer to every generation.
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#C6A15B]/30">
              <h2 className="font-serif text-2xl font-semibold text-[#641B2E]">Our Philosophy</h2>
              <p>
                At SITARAAM DESIGNER SAREES, we believe that a saree is more than just an outfit—it represents culture,
                tradition, elegance, celebration, and timeless beauty.
              </p>
              <p>
                We cherish the traditions that make Indian sarees special while embracing the evolving preferences of
                today&apos;s saree lovers. Our focus is on building lasting customer relationships and making every
                shopping experience memorable.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#C6A15B]/30">
              <div className="space-y-2 bg-[#FFF8EA] p-5 rounded-xl border border-[#C6A15B]/35">
                <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Our Vision</h2>
                <p className="text-sm text-[#38251D]/85">
                  To become a trusted and recognised destination for saree lovers across India, carrying forward our
                  traditional roots while growing with changing times and customer preferences.
                </p>
              </div>
              <div className="space-y-2 bg-[#FFF8EA] p-5 rounded-xl border border-[#C6A15B]/35">
                <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Our Mission</h2>
                <ul className="space-y-1.5 text-sm text-[#38251D]/85 list-disc pl-4">
                  <li>To bring beautiful saree collections closer to customers.</li>
                  <li>To maintain the trust and relationships built over the years.</li>
                  <li>To celebrate the richness of Indian saree traditions.</li>
                  <li>To grow continuously while staying connected to our roots.</li>
                  <li>To make every customer feel valued and appreciated.</li>
                </ul>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#C6A15B]/30">
              <h2 className="font-serif text-2xl font-semibold text-[#641B2E]">
                More Than a Business – A Legacy of Trust
              </h2>
              <p>
                From local beginnings to a growing presence across Andhra Pradesh and Telangana, our journey has always
                been about people, relationships, and trust.
              </p>
              <p>
                Every customer who has supported us has become a part of our story. As we continue moving forward, we
                remain grateful for the journey so far and excited for the future.
              </p>
              <p className="font-serif text-lg font-semibold text-[#641B2E] pt-1">
                SITARAAM DESIGNER SAREES – Celebrating Tradition, Continuing the Legacy.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center pt-4 border-t border-[#C6A15B]/30">
        <img
          src={settings.about_image || '/images/about-2.jpg'}
          alt="SITARAAM DESIGNER SAREES Heritage Boutique"
          className="rounded-2xl shadow-lg border border-[#C6A15B]/40 aspect-[4/3] object-cover"
        />
        <div className="space-y-4 text-[#38251D]/85 leading-relaxed">
          <h2 className="font-serif text-3xl font-semibold text-[#38251D]">
            {settings.about_heading || 'Where Tradition Meets Timeless Elegance'}
          </h2>
          <p>
            {settings.about_description ||
              'At SITARAAM DESIGNER SAREES, we celebrate the beauty of Indian traditions through carefully selected sarees that reflect elegance, culture and craftsmanship. Every collection brings together timeless designs and the charm of traditional Indian fashion.'}
          </p>
          <p>
            As a family-owned ethnic wear boutique dedicated exclusively to traditional Indian sarees, we curate
            Kanjivaram Silk, Banarasi Silk, Bridal Pattu, Soft Silk, and Handloom Cotton sarees across function wear,
            party wear, daily-use wear, occasional wear, travel-friendly wear, bridal, festive, and graceful everyday
            drapes for every cherished moment.
          </p>
          <div className="pt-2">
            <Link to="/sarees" className="inline-block px-6 py-3 rounded-full bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020] transition-colors">
              Explore Our Sarees
            </Link>
          </div>
        </div>
      </div>

      {/* Inside Our Boutique — 6 Photo Showcase */}
      <section className="space-y-12 pt-8 border-t border-[#C6A15B]/30">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-semibold">Inside Our Showroom</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">
            Glimpses of SITARAAM DESIGNER SAREES
          </h2>
          <p className="text-sm text-[#38251D]/75">
            Uttam Seva · Quality · Trust — explore the sarees and craftsmanship showcased in our boutique.
          </p>
        </div>

        <div className="space-y-12">
          {ABOUT_SHOWCASE.map((item, idx) => (
            <article
              key={item.title}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#F8F1E5] rounded-2xl p-5 sm:p-8 border border-[#C6A15B]/35 shadow-sm"
            >
              <div className={`lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
                <div className="rounded-xl overflow-hidden border border-[#C6A15B]/40 bg-[#FFF8EA] shadow-sm flex items-center justify-center">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full max-h-[540px] object-contain hover:scale-[1.02] transition-transform duration-700"
                  />
                </div>
              </div>
              <div className={`lg:col-span-6 space-y-3 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                <p className="text-[11px] uppercase tracking-[0.24em] text-[#641B2E] font-semibold">
                  {item.eyebrow}
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#38251D]">
                  {item.title}
                </h3>
                <div className="zari-divider w-20" />
                <p className="text-sm sm:text-base text-[#38251D]/85 leading-relaxed">
                  {item.text}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const [sent, setSent] = useState(false);

  const whatsappNum = (settings.whatsapp_number || '910000000000').replace(/\D/g, '');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">Get in Touch</p>
        <h1 className="font-serif text-4xl font-semibold text-[#38251D]">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-[#F8F1E5] p-6 sm:p-8 rounded-xl border border-[#C6A15B]/40 space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-[#641B2E]">Boutique Details</h2>
          <p className="text-xs text-[#38251D]/65">
            (Business contact details below can be updated anytime in the Admin Dashboard → Website Content.)
          </p>
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#641B2E] shrink-0 mt-0.5" />
              <span>{settings.contact_address || '[Business Address Placeholder]'}</span>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#641B2E] shrink-0 mt-0.5" />
              <span>{settings.contact_phone || '[Phone Number Placeholder]'}</span>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#641B2E] shrink-0 mt-0.5" />
              <span>{settings.contact_email || '[Email Placeholder]'}</span>
            </div>
          </div>

          <a
            href={`https://wa.me/${whatsappNum}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#234B38] text-[#FFF8EA] text-sm font-medium"
          >
            <MessageCircle className="w-4 h-4" /> Message on WhatsApp
          </a>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
          className="bg-[#F8F1E5] p-6 sm:p-8 rounded-xl border border-[#C6A15B]/40 space-y-4"
        >
          <h2 className="font-serif text-2xl font-semibold text-[#641B2E]">Send an Inquiry</h2>
          {sent ? (
            <p role="status" className="text-sm text-[#234B38] font-medium p-4 rounded bg-[#FFF8EA]">
              Thank you for reaching out to SITARAAM DESIGNER SAREES. Our team will respond shortly.
            </p>
          ) : (
            <>
              <input type="text" required placeholder="Your Name" className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm" />
              <input type="email" required placeholder="Email Address" className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm" />
              <textarea required rows={4} placeholder="How may we assist you with your saree selection?" className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm" />
              <button type="submit" className="w-full py-3 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020]">
                Send Message
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

const POLICIES: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Placeholder Policy: Update with your official SITARAAM DESIGNER SAREES shipping timelines and courier partners.',
      'Orders are carefully inspected, folded in protective packaging, and dispatched within 3–7 business days.',
      'Tracking numbers are updated in your Customer Account and Order Tracking page once shipped.',
    ],
  },
  returns: {
    title: 'Return Policy',
    body: [
      'Placeholder Policy: Update with your official return window and eligibility terms.',
      'Returned sarees must be unused, unwashed, with original tags and unstitched blouse piece intact.',
    ],
  },
  refunds: {
    title: 'Refund Policy',
    body: [
      'Placeholder Policy: Approved refunds are processed back to the original payment method within 5–7 business days.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Placeholder Policy: SITARAAM DESIGNER SAREES respects your privacy. Customer contact and delivery details are used solely to fulfill and track your saree orders.',
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    body: [
      'Placeholder Policy: By placing an order on SITARAAM DESIGNER SAREES, you agree to our pricing, delivery, and return terms.',
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    body: [
      'Q: Do your sarees include a blouse piece? — Yes, most sarees include a 0.8m–0.9m unstitched blouse piece as noted on each product page.',
      'Q: How should I care for silk sarees? — We recommend dry cleaning only and storing your silk sarees in breathable muslin cloth.',
      'Q: How can I track my order? — Visit our Track Order page and enter your STRM order number.',
    ],
  },
};

export function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const policy = POLICIES[type || 'faq'] || POLICIES.faq;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#641B2E]">{policy.title}</h1>
      <div className="bg-[#F8F1E5] p-6 sm:p-8 rounded-xl border border-[#C6A15B]/35 space-y-4 text-sm text-[#38251D]/85 leading-relaxed">
        {policy.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
