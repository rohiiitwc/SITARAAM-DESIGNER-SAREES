import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import type { Order } from '../types';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!orderNumber) return;
    apiFetch<{ order: Order }>(`/api/orders/track/${orderNumber}`)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null));
  }, [orderNumber]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-14">
      <div className="bg-[#F8F1E5] rounded-2xl border border-[#C6A15B]/50 p-8 sm:p-10 text-center space-y-5 shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#234B38]/15 flex items-center justify-center text-[#234B38]">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#641B2E]">
          Thank You for Your Order!
        </h1>
        <p className="text-sm text-[#38251D]/80 max-w-md mx-auto">
          Your traditional saree order has been received by SITARAAM DESIGNER SAREES.
        </p>

        <div className="inline-block px-5 py-2.5 rounded-lg bg-[#FFF8EA] border border-[#C6A15B]/50">
          <p className="text-xs uppercase tracking-widest text-[#38251D]/65">Order Number</p>
          <p className="font-serif text-xl font-semibold text-[#641B2E]">{orderNumber}</p>
        </div>

        {order && (
          <div className="text-left bg-[#FFF8EA] rounded-xl p-5 border border-[#C6A15B]/30 space-y-3 mt-4">
            <div className="flex justify-between text-sm">
              <span className="text-[#38251D]/70">Customer:</span>
              <span className="font-medium">{order.customer_name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#38251D]/70">Destination:</span>
              <span className="font-medium">{order.city}, {order.state}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#38251D]/70">Payment:</span>
              <span className="font-medium uppercase">{order.payment_method} ({order.payment_status})</span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-[#641B2E] pt-2 border-t border-[#C6A15B]/20">
              <span>Total Amount:</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            to={`/track-order?order=${orderNumber}`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium hover:bg-[#800020]"
          >
            <Package className="w-4 h-4" /> Track Order
          </Link>
          <Link
            to="/sarees"
            className="px-6 py-3 rounded border border-[#C6A15B] text-[#38251D] text-sm font-medium hover:bg-[#FFF8EA]"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
