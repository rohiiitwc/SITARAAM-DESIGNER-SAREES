import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { settings } = useStore();

  return (
    <footer className="bg-[#38251D] text-[#F8F1E5] border-t-2 border-[#C6A15B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-5">
            <div className="inline-block bg-[#FFF8EA] rounded-2xl px-5 py-3 shadow-md">
              <img
                src={settings.logo_url || '/images/logo-transparent.svg'}
                alt="SITARAAM DESIGNER SAREES"
                className="h-16 w-auto object-contain"
                loading="lazy"
              />
            </div>
            <p className="text-sm text-[#F8F1E5]/80 leading-relaxed font-light">
              A trusted family-owned boutique celebrating traditional Indian sarees—where heritage weaves, rich
              craftsmanship, and timeless grace come together.
            </p>
            <div className="flex items-center gap-2.5 pt-1 text-xs">
              <a
                href={settings.instagram_url || 'https://instagram.com'}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-full border border-[#C6A15B]/45 text-[#C6A15B] hover:bg-[#C6A15B] hover:text-[#38251D] transition-colors"
              >
                Instagram
              </a>
              <a
                href={settings.facebook_url || 'https://facebook.com'}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-full border border-[#C6A15B]/45 text-[#C6A15B] hover:bg-[#C6A15B] hover:text-[#38251D] transition-colors"
              >
                Facebook
              </a>
              <a
                href={settings.youtube_url || 'https://youtube.com'}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-1.5 rounded-full border border-[#C6A15B]/45 text-[#C6A15B] hover:bg-[#C6A15B] hover:text-[#38251D] transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-serif text-lg text-[#C6A15B] mb-4 tracking-wide">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-[#F8F1E5]/80">
              <li><Link to="/" className="hover:text-[#C6A15B] transition-colors">Home</Link></li>
              <li><Link to="/about" className="hover:text-[#C6A15B] transition-colors">About Us</Link></li>
              <li><Link to="/sarees" className="hover:text-[#C6A15B] transition-colors">Sarees</Link></li>
              <li><Link to="/sarees?new=true" className="hover:text-[#C6A15B] transition-colors">New Arrivals</Link></li>
              <li><Link to="/track-order" className="hover:text-[#C6A15B] transition-colors">Track Order</Link></li>
              <li><Link to="/contact" className="hover:text-[#C6A15B] transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-lg text-[#C6A15B] mb-4 tracking-wide">Customer Support</h3>
            <ul className="space-y-2.5 text-sm text-[#F8F1E5]/80">
              <li><Link to="/policy/shipping" className="hover:text-[#C6A15B] transition-colors">Shipping Policy</Link></li>
              <li><Link to="/policy/returns" className="hover:text-[#C6A15B] transition-colors">Return Policy</Link></li>
              <li><Link to="/policy/refunds" className="hover:text-[#C6A15B] transition-colors">Refund Policy</Link></li>
              <li><Link to="/policy/privacy" className="hover:text-[#C6A15B] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/policy/terms" className="hover:text-[#C6A15B] transition-colors">Terms and Conditions</Link></li>
              <li><Link to="/policy/faq" className="hover:text-[#C6A15B] transition-colors">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-lg text-[#C6A15B] mb-4 tracking-wide">Contact Boutique</h3>
            <ul className="space-y-3 text-sm text-[#F8F1E5]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1" />
                <span>{settings.contact_address || '[Business Address Placeholder — Update in Admin Dashboard]'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1" />
                <span>{settings.contact_phone || '[Phone Number Placeholder — Update in Admin Dashboard]'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1" />
                <span>{settings.contact_email || '[Email Placeholder — Update in Admin Dashboard]'}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="zari-divider my-9 opacity-45" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#F8F1E5]/65">
          <p>© 2026 SITARAAM DESIGNER SAREES. All Rights Reserved.</p>
          <p className="tracking-widest uppercase text-[10px] text-[#C6A15B]">Exclusively Traditional Indian Sarees</p>
        </div>
      </div>
    </footer>
  );
}
