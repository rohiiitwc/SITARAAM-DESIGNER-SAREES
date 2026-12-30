import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function WhatsAppFloat() {
  const { settings } = useStore();
  const phone = (settings.whatsapp_number || '918639676529').replace(/\D/g, '');
  const message = encodeURIComponent('Namaste! I would like to inquire about a saree from SITARAAM DESIGNER SAREES.');

  return (
    <a
      href={`https://wa.me/${phone}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp with SITARAAM DESIGNER SAREES"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#234B38] text-[#FFF8EA] shadow-lg hover:bg-[#1a3a2b] border border-[#C6A15B]/60 transition-transform hover:scale-105"
    >
      <MessageCircle className="w-5 h-5 text-[#C6A15B]" />
      <span className="hidden sm:inline text-xs font-medium tracking-wide">WhatsApp Concierge</span>
    </a>
  );
}
