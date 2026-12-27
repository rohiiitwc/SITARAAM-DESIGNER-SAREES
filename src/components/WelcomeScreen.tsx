import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ENTERED_KEY = 'sitaraam_welcome_entered';

export function WelcomeScreen() {
  const { settings } = useStore();
  const location = useLocation();
  const [entered, setEntered] = useState(() => sessionStorage.getItem(ENTERED_KEY) === 'true');
  const [phase, setPhase] = useState<'plaque' | 'greeting' | 'leaving'>('plaque');

  // Never block dedicated UPI payment tabs
  if (entered || location.pathname.startsWith('/upi-payment')) {
    return null;
  }

  const handleWelcome = () => {
    setPhase('greeting');
    sessionStorage.setItem(ENTERED_KEY, 'true');
    setTimeout(() => setPhase('leaving'), 1100);
    setTimeout(() => setEntered(true), 1500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to SITARAAM DESIGNER SAREES"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FFF8EA] heritage-pattern px-4 py-8 overflow-y-auto transition-opacity duration-400 ${
        phase === 'leaving' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {phase === 'plaque' ? (
        <div className="w-full max-w-3xl flex flex-col items-center gap-7 animate-fade-in">
          {/* Heritage Framed Welcome Plaque */}
          <div className="w-full rounded-3xl bg-[#F8F1E5] border-2 border-[#C6A15B] p-6 sm:p-10 shadow-2xl relative">
            <div className="absolute inset-2.5 rounded-2xl border border-[#641B2E]/20 pointer-events-none" />

            <div className="relative grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
              {/* Left: Official Logo + ESTD & REGD */}
              <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left space-y-4">
                <div className="rounded-2xl bg-[#FFF8EA] border border-[#C6A15B]/60 p-4 shadow-sm">
                  <img
                    src={settings.logo_url || '/images/logo-transparent.svg'}
                    alt="SITARAAM DESIGNER SAREES"
                    className="h-28 sm:h-32 w-auto object-contain"
                  />
                </div>

                <div className="space-y-1 text-xs sm:text-[13px] tracking-wider font-semibold text-[#38251D]">
                  <p>ESTD : 1997</p>
                  <p>REGD : UDYAM-AP-23-0011923</p>
                </div>
              </div>

              {/* Right: Trilingual Brand Identity (English, Telugu, Hindi) */}
              <div className="md:col-span-7 space-y-4 text-center md:text-left">
                {/* English */}
                <div className="space-y-0.5">
                  <p className="font-display italic text-base sm:text-lg text-[#641B2E] font-semibold tracking-wide">
                    Sarv Shreshth
                  </p>
                  <h1 className="font-serif text-xl sm:text-2xl md:text-[26px] font-bold tracking-[0.06em] text-[#38251D]">
                    SITARAAM DESIGNER SAREES
                  </h1>
                </div>

                <div className="zari-divider w-24 mx-auto md:mx-0 opacity-60" />

                {/* Telugu */}
                <div className="space-y-0.5" style={{ fontFamily: '"Noto Serif Telugu", serif' }}>
                  <p className="text-sm sm:text-base text-[#641B2E] font-semibold">సర్వ శ్రేష్ఠ</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-[#38251D]">
                    సీతారామ్ డిజైనర్ శారీస్
                  </p>
                </div>

                <div className="zari-divider w-24 mx-auto md:mx-0 opacity-60" />

                {/* Hindi */}
                <div className="space-y-0.5" style={{ fontFamily: '"Noto Serif Devanagari", serif' }}>
                  <p className="text-sm sm:text-base text-[#641B2E] font-semibold">सर्व श्रेष्ठ</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-[#38251D]">
                    सीताराम् डिजाइनर सारीस्
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Values Motto */}
            <div className="relative mt-6 pt-4 border-t border-[#C6A15B]/35 flex justify-center md:justify-end">
              <p className="text-xs sm:text-sm font-semibold tracking-[0.22em] uppercase text-[#641B2E]">
                UTTAM SEVA · QUALITY · TRUST
              </p>
            </div>
          </div>

          {/* WELCOME Button */}
          <button
            type="button"
            onClick={handleWelcome}
            autoFocus
            className="inline-flex items-center gap-3 px-10 py-4 rounded-full bg-[#641B2E] text-[#FFF8EA] font-serif text-base sm:text-lg tracking-[0.22em] uppercase hover:bg-[#800020] transition-all shadow-xl hover:shadow-2xl hover:scale-[1.03] border border-[#C6A15B]/60 cursor-pointer"
          >
            <span>WELCOME</span>
            <ArrowRight className="w-5 h-5 text-[#C6A15B]" />
          </button>
        </div>
      ) : (
        /* Post-click Swagatam Entrance Reveal */
        <div className="flex flex-col items-center text-center gap-5 animate-section-open">
          <div className="rounded-full bg-[#F8F1E5] border-2 border-[#C6A15B] p-6 shadow-xl">
            <img
              src={settings.logo_url || '/images/logo-transparent.svg'}
              alt="SITARAAM DESIGNER SAREES"
              className="h-24 sm:h-28 w-auto object-contain"
            />
          </div>
          <div className="space-y-1.5">
            <p className="font-display italic text-2xl sm:text-3xl text-[#641B2E] font-semibold">
              ✦ Swagatam · Welcome ✦
            </p>
            <p className="text-xs uppercase tracking-[0.28em] text-[#38251D]/75 font-medium">
              Elegance Woven in Tradition
            </p>
          </div>
          <div className="w-52 h-1 rounded-full bg-[#F8F1E5] border border-[#C6A15B]/40 overflow-hidden">
            <div className="h-full w-full bg-gradient-to-r from-[#641B2E] via-[#C6A15B] to-[#641B2E] animate-zari-sweep" />
          </div>
        </div>
      )}
    </div>
  );
}
