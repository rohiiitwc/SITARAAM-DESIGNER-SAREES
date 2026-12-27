import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';

export function LoadingScreen() {
  const { settings } = useStore();
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 650);
    const hideTimer = setTimeout(() => setVisible(false), 1050);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FFF8EA] transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <img
          src={settings.logo_url || '/images/logo-transparent.svg'}
          alt="SITARAAM DESIGNER SAREES"
          className="h-32 w-auto object-contain sm:h-40 animate-pulse"
        />
        <div className="w-48 h-0.5 bg-[#F8F1E5] overflow-hidden rounded-full border border-[#C6A15B]/30">
          <div className="h-full w-1/2 bg-gradient-to-r from-[#641B2E] via-[#C6A15B] to-[#641B2E] animate-[slideRight_1s_ease-in-out_infinite]" />
        </div>
        <p className="font-serif text-sm tracking-[0.25em] uppercase text-[#641B2E]">
          Elegance Woven in Tradition
        </p>
      </div>
    </div>
  );
}
