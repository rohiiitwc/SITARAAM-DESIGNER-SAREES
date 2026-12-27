import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, PackageCheck } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import type { Order } from '../types';

const STEPS = ['placed', 'confirmed', 'packed', 'shipped', 'delivered'];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderInput, setOrderInput] = useState(searchParams.get('order') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = async (num: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/track/${encodeURIComponent(num.trim())}`);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get('order');
    if (initial) lookup(initial);
  }, [searchParams]);

  const activeIdx = order ? STEPS.indexOf(order.order_status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">Order Status</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#38251D]">Track Your Saree Order</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(orderInput);
        }}
        className="flex gap-2 max-w-lg mx-auto"
      >
        <label htmlFor="track-input" className="sr-only">Order Number</label>
        <input
          id="track-input"
          type="text"
          required
          value={orderInput}
          onChange={(e) => setOrderInput(e.target.value)}
          placeholder="Enter Order Number (e.g. STRM-2026-...)"
          className="flex-1 px-4 py-3 rounded bg-white border border-[#C6A15B]/60 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-3 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020]"
        >
          <Search className="w-4 h-4" /> Track
        </button>
      </form>

      {error && (
        <p role="alert" className="text-center text-sm text-[#800020]">{error}</p>
      )}

      {order && (
        <div className="bg-[#F8F1E5] rounded-xl border border-[#C6A15B]/40 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A15B]/25 pb-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#38251D]/65">Order Number</p>
              <h2 className="font-serif text-2xl font-semibold text-[#641B2E]">{order.order_number}</h2>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#641B2E] text-[#FFF8EA] text-xs uppercase tracking-wider">
                <PackageCheck className="w-3.5 h-3.5 text-[#C6A15B]" /> {order.order_status}
              </span>
              {order.tracking_number && (
                <p className="text-xs text-[#38251D]/75 mt-1">AWB / Tracking: <strong>{order.tracking_number}</strong></p>
              )}
            </div>
          </div>

          {order.order_status !== 'cancelled' ? (
            <div className="grid grid-cols-5 gap-2 text-center text-xs">
              {STEPS.map((s, idx) => (
                <div key={s} className="space-y-1.5">
                  <div
                    className={`h-2 rounded-full ${
                      idx <= activeIdx ? 'bg-[#234B38]' : 'bg-[#C6A15B]/25'
                    }`}
                  />
                  <span className={`capitalize ${idx <= activeIdx ? 'font-semibold text-[#234B38]' : 'text-[#38251D]/50'}`}>
                    {s}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold text-[#800020]">This order has been cancelled.</p>
          )}

          {order.items && order.items.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="font-serif text-lg font-medium text-[#38251D]">Items in Order</h3>
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm bg-[#FFF8EA] p-3 rounded border border-[#C6A15B]/25">
                  <span>{item.product_name} × {item.quantity}</span>
                  <span className="font-semibold text-[#641B2E]">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
