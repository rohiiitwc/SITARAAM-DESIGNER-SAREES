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
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center gap-8 animate-fade-in">
          {/* Centered Open Heritage Welcome Layout */}
          <div className="w-full flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14">
            {/* Left: Official Logo with Curved "Sarv Shreshth" Rainbow Arc + ESTD & REGD */}
            <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-4 shrink-0">
              <div className="p-1 flex flex-col items-center">
                <svg
                  viewBox="0 0 220 42"
                  className="w-40 sm:w-44 h-auto -mb-5 sm:-mb-6 overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <path id="welcome-sarv-arc" d="M 18,46 A 92,62 0 0,1 202,46" fill="none" />
                    <linearGradient id="welcome-sarv-rainbow" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#E53935" />
                      <stop offset="20%" stopColor="#FB8C00" />
                      <stop offset="40%" stopColor="#D4A017" />
                      <stop offset="55%" stopColor="#2E7D32" />
                      <stop offset="75%" stopColor="#1E88E5" />
                      <stop offset="100%" stopColor="#8E24AA" />
                    </linearGradient>
                  </defs>
                  <text
                    fill="url(#welcome-sarv-rainbow)"
                    fontSize="18"
                    fontWeight="600"
                    fontStyle="italic"
                    fontFamily="'Cormorant Garamond', Georgia, serif"
                    letterSpacing="2.5"
                    wordSpacing="10"
                  >
                    <textPath href="#welcome-sarv-arc" startOffset="50%" textAnchor="middle">
                      Sarv Shreshth
                    </textPath>
                  </text>
                </svg>
                <img
                  src={settings.logo_url || '/images/logo-transparent.svg'}
                  alt="SITARAAM DESIGNER SAREES"
                  className="h-28 sm:h-32 w-auto object-contain"
                />
              </div>

              <div className="space-y-1 text-xs sm:text-[13px] tracking-wider font-semibold text-[#38251D] md:pl-3">
                <p>ESTD : 1997</p>
                <p>REGD : UDYAM-AP-23-0011923</p>
              </div>
            </div>

            {/* Right: Trilingual Brand Identity (English, Telugu, Hindi) */}
            <div className="space-y-5 text-center md:text-left">
                {/* English */}
                <div>
                  <p className="font-display italic text-base sm:text-lg text-[#9E7832] font-semibold tracking-wide leading-tight">
                    Sarv Shreshth
                  </p>
                  <h1 className="font-serif text-lg sm:text-xl md:text-[23px] font-bold tracking-[0.05em] text-[#580B6B] sm:whitespace-nowrap leading-tight -mt-0.5">
                    SITARAAM DESIGNER SAREES
                  </h1>
                </div>

                {/* Telugu */}
                <div style={{ fontFamily: '"Noto Serif Telugu", serif' }}>
                  <p className="text-sm sm:text-base text-[#9E7832] font-semibold leading-tight">సర్వ శ్రేష్ఠ</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-[#234B38] leading-tight -mt-0.5">
                    సీతారామ్ డిజైనర్ శారీస్
                  </p>
                </div>

                {/* Hindi */}
                <div style={{ fontFamily: '"Noto Serif Devanagari", serif' }}>
                  <p className="text-sm sm:text-base text-[#9E7832] font-semibold leading-tight">सर्व श्रेष्ठ</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-[#800020] leading-tight -mt-0.5">
                    सीताराम् डिजाइनर सारीस्
                  </p>
                  <p className="text-xs sm:text-sm font-sans font-semibold tracking-[0.18em] uppercase text-[#641B2E] mt-2">
                    (UTTAM SEVA · QUALITY · TRUST)
                  </p>
                </div>
            </div>
          </div>

          {/* Centered WELCOME Button */}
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
