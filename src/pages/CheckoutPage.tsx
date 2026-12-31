import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, CreditCard, Smartphone, Landmark, Banknote, AlertCircle, ExternalLink, Loader2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatINR } from '../lib/api';
import type { Address, Order } from '../types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
    smepayCheckout?: (options: {
      slug: string;
      onSuccess?: (data?: unknown) => void;
      onFailure?: (data?: unknown) => void;
    }) => void;
  }
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export function CheckoutPage() {
  const { cart, cartSubtotal, clearCart, user, settings } = useStore();
  const navigate = useNavigate();

  const [paymentConfig, setPaymentConfig] = useState<{
    smepayEnabled: boolean;
    smepayEnv?: string;
    razorpayEnabled: boolean;
    razorpayKeyId: string | null;
    codEnabled: boolean;
    freeShippingThreshold: number;
    deliveryCharge: number;
  }>({
    smepayEnabled: false,
    smepayEnv: 'production',
    razorpayEnabled: false,
    razorpayKeyId: null,
    codEnabled: true,
    freeShippingThreshold: Number(settings.free_shipping_threshold || 2999),
    deliveryCharge: Number(settings.delivery_charge || 149),
  });

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NETBANKING' | 'COD'>('COD');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [upiTabUrl, setUpiTabUrl] = useState<string | null>(null);
  const [smepaySession, setSmepaySession] = useState<{
    orderNumber: string;
    paymentUrl: string | null;
    orderSlug: string;
    statusText: string;
  } | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    apiFetch<typeof paymentConfig>('/api/orders/payment-config')
      .then((cfg) => {
        setPaymentConfig(cfg);
        if (cfg.smepayEnabled || cfg.razorpayEnabled) {
          setPaymentMethod('UPI');
        } else if (cfg.codEnabled) {
          setPaymentMethod('COD');
        } else {
          setPaymentMethod('UPI');
        }
      })
      .catch(() => {});

    if (user) {
      setCustomerName((v) => v || user.name);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone || '');
      apiFetch<{ addresses: Address[] }>('/api/auth/addresses')
        .then((res) => setSavedAddresses(res.addresses))
        .catch(() => {});
    }
  }, [user]);

  const deliveryCharge =
    cartSubtotal === 0 || cartSubtotal >= paymentConfig.freeShippingThreshold ? 0 : paymentConfig.deliveryCharge;
  const totalPayable = cartSubtotal + deliveryCharge;

  const applyAddress = (addr: Address) => {
    setCustomerName(addr.full_name);
    setCustomerPhone(addr.phone);
    setShippingAddress(addr.address_line);
    setCity(addr.city);
    setState(addr.state);
    setPincode(addr.pincode);
  };

  const openUpiTabNow = () => {
    const sessionId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const itemsPayload = cart.map((i) => ({ productId: i.product.id, quantity: i.quantity }));
    const sessionPayload = {
      sessionId,
      expiresAt: Date.now() + 5 * 60 * 1000,
      totalAmount: totalPayable,
      items: itemsPayload,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      state,
      pincode,
    };
    localStorage.setItem(`sitaraam_upi_${sessionId}`, JSON.stringify(sessionPayload));
    const url = `/upi-payment/${sessionId}`;
    setUpiTabUrl(url);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      navigate(url);
    }
  };

  const verifySmepayStatusOnce = async (orderNumber: string) => {
    try {
      const status = await apiFetch<{
        orderNumber: string;
        paymentStatus: string;
        orderStatus: string;
        smepayStatus: string;
      }>(`/api/orders/smepay-status/${encodeURIComponent(orderNumber)}`);

      if (status.paymentStatus === 'paid') {
        if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
        clearCart();
        navigate(`/order-confirmation/${status.orderNumber}`);
        return true;
      }
      if (status.paymentStatus === 'failed' || status.smepayStatus === 'EXPIRED') {
        if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
        setSmepaySession(null);
        setSubmitting(false);
        setError(
          status.smepayStatus === 'EXPIRED'
            ? 'Payment session expired. Please click Pay Now to generate a fresh payment link.'
            : 'Payment was not completed or failed. Please try again.'
        );
        return true;
      }
    } catch {
      // keep polling on transient network error
    }
    return false;
  };

  const startSmepayPolling = (orderNumber: string) => {
    if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    pollTimerRef.current = window.setInterval(() => {
      verifySmepayStatusOnce(orderNumber);
    }, 3000);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (cart.length === 0) return;

    const itemsPayload = cart.map((i) => ({ productId: i.product.id, quantity: i.quantity }));

    setSubmitting(true);
    try {
      if (paymentMethod === 'COD') {
        const res = await apiFetch<{ order: Order }>('/api/orders/place-order', {
          method: 'POST',
          body: JSON.stringify({
            items: itemsPayload,
            customerName,
            customerEmail,
            customerPhone,
            shippingAddress,
            city,
            state,
            pincode,
            paymentMethod: 'COD',
          }),
        });
        clearCart();
        navigate(`/order-confirmation/${res.order.order_number}`);
        return;
      }

      if (paymentMethod === 'UPI' && paymentConfig.smepayEnabled) {
        const res = await apiFetch<{
          orderNumber: string;
          totalAmount: number;
          orderSlug: string;
          paymentUrl: string | null;
          smepayOrderId: string;
        }>('/api/orders/create-smepay-order', {
          method: 'POST',
          body: JSON.stringify({
            items: itemsPayload,
            customerName,
            customerEmail,
            customerPhone,
            shippingAddress,
            city,
            state,
            pincode,
          }),
        });

        setSmepaySession({
          orderNumber: res.orderNumber,
          paymentUrl: res.paymentUrl,
          orderSlug: res.orderSlug,
          statusText: 'Waiting for authoritative SMEPay payment confirmation...',
        });
        startSmepayPolling(res.orderNumber);

        if (window.smepayCheckout) {
          window.smepayCheckout({
            slug: res.orderSlug,
            onSuccess: () => {
              // Never trust frontend callback alone — verify authoritatively with backend
              verifySmepayStatusOnce(res.orderNumber);
            },
            onFailure: () => {
              verifySmepayStatusOnce(res.orderNumber);
            },
          });
        } else if (res.paymentUrl) {
          window.open(res.paymentUrl, '_blank', 'noopener,noreferrer');
        }
        setSubmitting(false);
        return;
      }

      if (paymentMethod === 'UPI' && !paymentConfig.razorpayEnabled) {
        openUpiTabNow();
        setSubmitting(false);
        return;
      }

      // Razorpay online payment flow (UPI / Card / NetBanking)
      if (!paymentConfig.razorpayEnabled || !window.Razorpay) {
        throw new Error(
          'Razorpay Test Mode keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured in .env. Please configure Razorpay test keys on the server or select Cash on Delivery.'
        );
      }

      const rzpOrder = await apiFetch<{
        razorpayOrderId: string;
        amount: number;
        currency: string;
        keyId: string;
      }>('/api/orders/create-razorpay-order', {
        method: 'POST',
        body: JSON.stringify({ items: itemsPayload }),
      });

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: 'SITARAAM DESIGNER SAREES',
        description: 'Traditional Indian Sarees Order',
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: { color: '#641B2E' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const res = await apiFetch<{ order: Order }>('/api/orders/place-order', {
              method: 'POST',
              body: JSON.stringify({
                items: itemsPayload,
                customerName,
                customerEmail,
                customerPhone,
                shippingAddress,
                city,
                state,
                pincode,
                paymentMethod,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            clearCart();
            navigate(`/order-confirmation/${res.order.order_number}`);
          } catch (verifyErr) {
            setError(verifyErr instanceof Error ? verifyErr.message : 'Payment verification failed.');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => setSubmitting(false),
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete checkout.');
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#38251D]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#38251D]/75">Add a saree to your bag before proceeding to checkout.</p>
        <Link to="/sarees" className="inline-block px-6 py-3 rounded bg-[#641B2E] text-[#FFF8EA] text-sm">
          Explore Sarees
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex items-center justify-between gap-4 mb-8 pb-4 border-b border-[#C6A15B]/30">
        <div className="flex items-center gap-4">
          <Link to="/" aria-label="SITARAAM DESIGNER SAREES Home">
            <img
              src={settings.logo_url || '/images/logo-transparent.svg'}
              alt="SITARAAM DESIGNER SAREES"
              className="h-12 w-auto object-contain"
            />
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#38251D]">Secure Checkout</h1>
        </div>
        <Link to="/sarees" className="text-xs uppercase tracking-wider font-semibold text-[#641B2E] hover:underline">
          ← Continue Shopping
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-6 p-4 rounded-lg bg-[#800020]/10 border border-[#800020]/40 text-[#800020] text-sm flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-2 space-y-8">
          {savedAddresses.length > 0 && (
            <div className="bg-[#F8F1E5] p-5 rounded-xl border border-[#C6A15B]/35 space-y-3">
              <h2 className="font-serif text-lg font-semibold text-[#641B2E]">Saved Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applyAddress(addr)}
                    className="text-left p-3 rounded-lg bg-[#FFF8EA] border border-[#C6A15B]/40 hover:border-[#641B2E] text-xs space-y-1"
                  >
                    <p className="font-semibold text-[#38251D]">{addr.full_name}</p>
                    <p className="text-[#38251D]/80">{addr.address_line}, {addr.city}, {addr.state} - {addr.pincode}</p>
                    <p className="text-[#641B2E] font-medium">Use this address</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Details */}
          <fieldset className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/35 space-y-4">
            <legend className="font-serif text-xl font-semibold text-[#641B2E] px-1">Delivery Details</legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Mobile Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="checkout-email" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Email Address *
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="checkout-address" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Delivery Address *
                </label>
                <textarea
                  id="checkout-address"
                  required
                  rows={2}
                  autoComplete="street-address"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House/Flat No., Street, Landmark"
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>

              <div>
                <label htmlFor="checkout-city" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  City *
                </label>
                <input
                  id="checkout-city"
                  type="text"
                  required
                  autoComplete="address-level2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>

              <div>
                <label htmlFor="checkout-state" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  State *
                </label>
                <select
                  id="checkout-state"
                  required
                  autoComplete="address-level1"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="checkout-pincode" className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  PIN Code (6 digits) *
                </label>
                <input
                  id="checkout-pincode"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  autoComplete="postal-code"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="600001"
                  className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
                />
              </div>
            </div>
          </fieldset>

          {/* Payment Selection */}
          <fieldset className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/35 space-y-4">
            <legend className="font-serif text-xl font-semibold text-[#641B2E] px-1">Payment Method</legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'UPI', label: 'UPI (GPay, PhonePe, Paytm)', icon: Smartphone, online: true },
                { id: 'CARD', label: 'Credit / Debit Cards', icon: CreditCard, online: true },
                { id: 'NETBANKING', label: 'Net Banking', icon: Landmark, online: true },
                { id: 'COD', label: 'Cash on Delivery', icon: Banknote, online: false },
              ].map((opt) => {
                const Icon = opt.icon;
                const disabled = !opt.online && !paymentConfig.codEnabled;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                      paymentMethod === opt.id
                        ? 'bg-[#FFF8EA] border-[#641B2E] ring-1 ring-[#641B2E]'
                        : 'bg-white border-[#C6A15B]/40 hover:border-[#641B2E]/60'
                    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.id}
                      disabled={disabled}
                      checked={paymentMethod === opt.id}
                      onChange={() => {
                        setPaymentMethod(opt.id as typeof paymentMethod);
                        if (opt.id === 'UPI' && !paymentConfig.smepayEnabled && !paymentConfig.razorpayEnabled) {
                          openUpiTabNow();
                        }
                      }}
                      className="accent-[#641B2E] cursor-pointer"
                    />
                    <Icon className="w-4 h-4 text-[#641B2E]" />
                    <span className="text-sm font-medium">{opt.label}</span>
                  </label>
                );
              })}
            </div>

            {paymentMethod === 'UPI' && paymentConfig.smepayEnabled && (
              <div className="text-xs text-[#38251D]/85 bg-[#FFF8EA] p-4 rounded-lg border border-[#C6A15B]/60 space-y-2.5">
                <p>
                  Clicking <strong>Pay Now</strong> automatically generates a unique SMEPay UPI payment order for your
                  cart and opens secure checkout ({paymentConfig.smepayEnv === 'test' || paymentConfig.smepayEnv === 'staging' ? 'Test Mode' : 'Live'}).
                </p>
                {smepaySession && (
                  <div className="p-3 rounded-lg bg-white border border-[#641B2E]/30 space-y-2">
                    <div className="flex items-center gap-2 text-[#641B2E] font-semibold">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Order {smepaySession.orderNumber} — {smepaySession.statusText}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {smepaySession.paymentUrl && (
                        <a
                          href={smepaySession.paymentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#234B38] text-[#FFF8EA] font-medium hover:bg-[#1a3829]"
                        >
                          Open SMEPay Checkout <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => verifySmepayStatusOnce(smepaySession.orderNumber)}
                        className="px-3 py-1.5 rounded border border-[#641B2E] text-[#641B2E] font-medium hover:bg-[#641B2E]/10 cursor-pointer"
                      >
                        Verify Payment Status
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {paymentMethod === 'UPI' && !paymentConfig.smepayEnabled && !paymentConfig.razorpayEnabled && (
              <div className="text-xs text-[#38251D]/85 bg-[#FFF8EA] p-3.5 rounded-lg border border-[#C6A15B]/60 space-y-2">
                <p>
                  Clicking <strong>Proceed to UPI Payment</strong> opens a dedicated secure UPI tab (Google Pay / PhonePe / Paytm QR) with a <strong>5-minute countdown timer</strong>.
                </p>
                {upiTabUrl && (
                  <p>
                    UPI tab opened! If it was blocked by your browser,{' '}
                    <a
                      href={upiTabUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#641B2E] underline"
                    >
                      click here to open the UPI QR Payment tab
                    </a>
                    .
                  </p>
                )}
              </div>
            )}

            {!paymentConfig.razorpayEnabled && (paymentMethod === 'CARD' || paymentMethod === 'NETBANKING') && (
              <p className="text-xs text-[#641B2E] bg-[#FFF8EA] p-3 rounded-lg border border-[#C6A15B]/60">
                Razorpay Test Mode keys are not set yet. Add <code>RAZORPAY_KEY_ID</code> and{' '}
                <code>RAZORPAY_KEY_SECRET</code> to your <code>.env</code> file and restart the server to enable live
                Card / Net Banking verification.
              </p>
            )}
          </fieldset>
        </div>

        {/* Right: Order Summary */}
        <aside className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/40 h-fit space-y-5">
          <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Order Summary</h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {cart.map(({ product, quantity }) => (
              <div key={product.id} className="flex gap-3 text-sm border-b border-[#C6A15B]/20 pb-3">
                <img
                  src={product.images[0] || '/images/saree-kanjivaram-maroon.jpg'}
                  alt={product.name}
                  className="w-14 h-18 rounded object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-serif font-medium text-[#38251D] line-clamp-1">{product.name}</p>
                  <p className="text-xs text-[#38251D]/65">Qty: {quantity}</p>
                  <p className="text-xs font-semibold text-[#641B2E] mt-1">{formatINR(product.price * quantity)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm pt-2 border-t border-[#C6A15B]/30">
            <div className="flex justify-between">
              <span className="text-[#38251D]/75">Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#38251D]/75">Delivery Charges</span>
              <span>{deliveryCharge === 0 ? 'Complimentary' : formatINR(deliveryCharge)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#641B2E] pt-2 border-t border-[#C6A15B]/30">
              <span>Final Payable</span>
              <span>{formatINR(totalPayable)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded bg-[#641B2E] text-[#FFF8EA] font-medium text-sm tracking-wide hover:bg-[#800020] disabled:opacity-60 transition-colors shadow"
          >
            {submitting
              ? 'Processing Order...'
              : paymentMethod === 'COD'
              ? `Place Order (${formatINR(totalPayable)})`
              : paymentMethod === 'UPI' && paymentConfig.smepayEnabled
              ? `Pay Now (${formatINR(totalPayable)})`
              : paymentMethod === 'UPI' && !paymentConfig.razorpayEnabled
              ? `Proceed to UPI Payment (${formatINR(totalPayable)})`
              : `Pay ${formatINR(totalPayable)} via Razorpay`}
          </button>

          <p className="text-[11px] text-[#38251D]/65 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#234B38]" />
            Verified server-side pricing & signature check
          </p>
        </aside>
      </form>
    </div>
  );
}
