import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, ShieldCheck, AlertTriangle, ExternalLink } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types';

export interface UpiSessionData {
  sessionId: string;
  expiresAt: number;
  totalAmount: number;
  items: Array<{ productId: number; quantity: number }>;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  state: string;
  pincode: string;
}

const UPI_QR_OPTIONS = {
  GPAY: { label: 'Google Pay', qr: '/images/gpay-upi-qr.jpg' },
  PHONEPE: { label: 'PhonePe', qr: '/images/phonepe-upi-qr.jpg' },
  PAYTM: { label: 'Paytm', qr: '/images/paytm-upi-qr.jpg' },
} as const;

const SMEPAY_11499_LINK = 'https://link.smepay.in/@sitaraamdesignersarees/zj27rrq';

export function UpiPaymentPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { clearCart } = useStore();

  const [session, setSession] = useState<UpiSessionData | null>(() => {
    if (!sessionId) return null;
    try {
      const raw = localStorage.getItem(`sitaraam_upi_${sessionId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as UpiSessionData;
      if (Date.now() >= parsed.expiresAt) {
        localStorage.removeItem(`sitaraam_upi_${sessionId}`);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!session) return 0;
    return Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000));
  });

  const [upiApp, setUpiApp] = useState<'GPAY' | 'PHONEPE' | 'PAYTM' | null>(null);
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [customerName, setCustomerName] = useState(session?.customerName || '');
  const [customerEmail, setCustomerEmail] = useState(session?.customerEmail || '');
  const [customerPhone, setCustomerPhone] = useState(session?.customerPhone || '');
  const [shippingAddress, setShippingAddress] = useState(session?.shippingAddress || '');
  const [city, setCity] = useState(session?.city || '');
  const [state, setState] = useState(session?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(session?.pincode || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const missingDelivery =
    !session?.customerName ||
    !session?.customerEmail ||
    !session?.customerPhone ||
    !session?.shippingAddress ||
    !session?.city ||
    !/^\d{6}$/.test(session?.pincode || '');

  useEffect(() => {
    if (!session || !sessionId) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        localStorage.removeItem(`sitaraam_upi_${sessionId}`);
        setSession(null);
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [session, sessionId]);

  if (!session || secondsLeft <= 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#800020]/10 flex items-center justify-center text-[#800020]">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <p className="text-xs uppercase tracking-[0.28em] text-[#800020] font-semibold">Error 404</p>
        <h1 className="font-serif text-4xl font-semibold text-[#38251D]">404 — Not Found</h1>
        <p className="text-sm text-[#38251D]/75 max-w-md mx-auto">
          This UPI payment session has expired (5-minute time limit exceeded) or does not exist. Please return to checkout to initiate a new payment.
        </p>
        <Link
          to="/checkout"
          className="inline-block px-7 py-3 rounded-full bg-[#641B2E] text-[#FFF8EA] text-xs uppercase tracking-widest font-semibold hover:bg-[#800020]"
        >
          Return to Checkout
        </Link>
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = (secondsLeft / 300) * 100;
  const isSpecialAmount = Math.round(session.totalAmount) === 11499;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (Date.now() >= session.expiresAt) {
      localStorage.removeItem(`sitaraam_upi_${sessionId}`);
      setSession(null);
      return;
    }
    if (!upiApp) {
      setError('Please select Google Pay, PhonePe, or Paytm first to scan the QR code.');
      return;
    }
    if (upiTransactionId.trim().length < 8) {
      setError('Please enter a valid UPI Transaction / UTR Reference ID (at least 8 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: Order }>('/api/orders/place-order', {
        method: 'POST',
        body: JSON.stringify({
          items: session.items,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          city,
          state,
          pincode,
          paymentMethod: 'UPI',
          upiTransactionId: upiTransactionId.trim(),
        }),
      });
      localStorage.removeItem(`sitaraam_upi_${sessionId}`);
      clearCart();
      navigate(`/order-confirmation/${res.order.order_number}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit UPI payment.');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      {/* 5-Minute Countdown Banner */}
      <div className="bg-[#641B2E] text-[#FFF8EA] rounded-2xl p-5 shadow-md space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#C6A15B]" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A15B]">UPI Payment Window</p>
              <p className="text-xs text-[#F8F1E5]/85">Complete payment &amp; enter UTR before timer expires</p>
            </div>
          </div>
          <span className="font-mono text-2xl font-bold tracking-wider text-[#FFF8EA]" aria-live="polite">
            {mins}:{secs}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-[#C6A15B] transition-all duration-1000 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* QR & UTR Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#F8F1E5] rounded-2xl border border-[#C6A15B]/50 p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-semibold">
            {upiApp ? `${UPI_QR_OPTIONS[upiApp].label} · UPI Payment` : 'Select Your UPI App'}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#38251D]">
            {upiApp ? `Scan & Pay ${formatINR(session.totalAmount)}` : `Pay ${formatINR(session.totalAmount)} via UPI`}
          </h1>
          {customerName && (
            <p className="text-xs text-[#38251D]/70">
              Order for {customerName}{city ? ` (${city}, ${state})` : ''}
            </p>
          )}
        </div>

        {/* Step 1: Choose UPI App (Google Pay / PhonePe / Paytm) */}
        <div className="space-y-2.5">
          <p className="text-center text-xs font-medium text-[#38251D]/75">
            {upiApp ? 'Selected UPI App (click to switch):' : 'Choose Google Pay, PhonePe, or Paytm to view the QR code:'}
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
            {(Object.keys(UPI_QR_OPTIONS) as Array<keyof typeof UPI_QR_OPTIONS>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setUpiApp(key);
                  setError('');
                  if (isSpecialAmount) {
                    window.open(SMEPAY_11499_LINK, '_blank', 'noopener,noreferrer');
                  }
                }}
                className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  upiApp === key
                    ? 'bg-[#641B2E] text-[#FFF8EA] border-[#641B2E] shadow-md ring-2 ring-[#C6A15B]/60'
                    : 'bg-white text-[#38251D] border-[#C6A15B]/50 hover:border-[#641B2E] hover:bg-[#FFF8EA]'
                }`}
              >
                {UPI_QR_OPTIONS[key].label}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Show QR Code, Delivery Details & UTR ONLY after user selects an app */}
        {upiApp && (
          <div className="space-y-6 animate-fade-in">
            {isSpecialAmount && (
              <div className="max-w-md mx-auto text-center space-y-2 p-4 rounded-xl bg-white border border-[#C6A15B]/60 shadow-sm">
                <p className="text-xs font-medium text-[#38251D]/80">
                  Direct {UPI_QR_OPTIONS[upiApp].label} Payment Link for {formatINR(11499)}:
                </p>
                <a
                  href={SMEPAY_11499_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-[#234B38] text-[#FFF8EA] text-xs uppercase tracking-widest font-semibold hover:bg-[#1a3829] transition-colors"
                >
                  Pay {formatINR(11499)} via {UPI_QR_OPTIONS[upiApp].label} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
            <div className="w-60 h-60 mx-auto rounded-2xl overflow-hidden bg-white p-3 border-2 border-[#C6A15B]/55 shadow-md">
              <img
                src={UPI_QR_OPTIONS[upiApp].qr}
                alt={`${UPI_QR_OPTIONS[upiApp].label} UPI QR Code`}
                className="w-full h-full object-contain"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#800020] bg-[#800020]/10 p-3 rounded-lg text-center">
                {error}
              </p>
            )}

            {missingDelivery && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#C6A15B]/30">
                <p className="sm:col-span-2 text-xs font-semibold uppercase tracking-wider text-[#641B2E]">
                  Delivery Details
                </p>
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number *"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Delivery Address *"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="City *"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="State *"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                  />
                  <input
                    type="text"
                    required
                    pattern="\d{6}"
                    maxLength={6}
                    placeholder="6-digit PIN *"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="upi-utr-input" className="block text-xs font-semibold uppercase tracking-wider">
                UPI Transaction / UTR Reference ID *
              </label>
              <input
                id="upi-utr-input"
                type="text"
                required
                minLength={8}
                autoFocus
                value={upiTransactionId}
                onChange={(e) => setUpiTransactionId(e.target.value)}
                placeholder="Enter 12-digit UTR / Transaction Reference Number"
                className="w-full px-4 py-3 rounded-lg bg-white border border-[#C6A15B]/60 text-sm focus:outline-none focus:border-[#641B2E]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-[#641B2E] text-[#FFF8EA] font-medium text-sm tracking-wide hover:bg-[#800020] disabled:opacity-60 transition-colors shadow cursor-pointer"
            >
              {submitting ? 'Submitting Order...' : `Confirm Payment & Place Order (${formatINR(session.totalAmount)})`}
            </button>

            <p className="text-[11px] text-[#38251D]/65 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#234B38]" />
              Your order will be verified against your UTR reference ID
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
