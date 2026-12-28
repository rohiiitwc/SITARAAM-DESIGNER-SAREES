import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Package, User as UserIcon, Heart, Trash2, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatINR } from '../lib/api';
import type { Address, Order } from '../types';
import { ProductCard } from '../components/ProductCard';

export function AccountPage() {
  const { user, authLoading, logout, refreshUser, wishlist } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'profile' | 'orders' | 'addresses' | 'wishlist'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [accountError, setAccountError] = useState('');

  const [newAddr, setNewAddr] = useState({
    full_name: '',
    phone: '',
    address_line: '',
    city: '',
    state: 'Tamil Nadu',
    pincode: '',
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      apiFetch<{ orders: Order[] }>('/api/orders/my').then((r) => setOrders(r.orders)).catch(() => {});
      apiFetch<{ addresses: Address[] }>('/api/auth/addresses').then((r) => setAddresses(r.addresses)).catch(() => {});
    }
  }, [user, authLoading, navigate]);

  if (authLoading || !user) return null;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setAccountError('');
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, phone }),
      });
      await refreshUser();
      setProfileMsg('Profile updated.');
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError('');
    try {
      const res = await apiFetch<{ address: Address }>('/api/auth/addresses', {
        method: 'POST',
        body: JSON.stringify(newAddr),
      });
      setAddresses((prev) => [res.address, ...prev]);
      setNewAddr({ full_name: '', phone: '', address_line: '', city: '', state: 'Tamil Nadu', pincode: '' });
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'Unable to save address.');
    }
  };

  const deleteAddress = async (id: number) => {
    setAccountError('');
    try {
      await apiFetch(`/api/auth/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'Unable to delete address.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A15B]/30 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">My Account</p>
          <h1 className="font-serif text-3xl font-semibold text-[#38251D]">Namaste, {user.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#641B2E] text-[#FFF8EA] text-xs font-semibold uppercase tracking-wider"
            >
              <ShieldCheck className="w-4 h-4 text-[#C6A15B]" /> Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-[#C6A15B] text-xs font-medium hover:bg-[#F8F1E5]"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      {accountError && (
        <p role="alert" className="text-xs text-[#800020] bg-[#800020]/10 p-3 rounded-lg">
          {accountError}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'orders', label: 'Order History', icon: Package },
          { id: 'profile', label: 'Profile', icon: UserIcon },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'wishlist', label: `Wishlist (${wishlist.length})`, icon: Heart },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-[#641B2E] text-[#FFF8EA]'
                  : 'bg-[#F8F1E5] text-[#38251D] hover:bg-[#C6A15B]/20'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#F8F1E5] p-8 rounded-xl text-center space-y-3">
              <p className="font-serif text-xl">No orders placed yet.</p>
              <Link to="/sarees" className="inline-block px-5 py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm">
                Explore Sarees
              </Link>
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="bg-[#F8F1E5] p-5 rounded-xl border border-[#C6A15B]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C6A15B]/20 pb-3">
                  <div>
                    <p className="font-serif text-lg font-semibold text-[#641B2E]">{o.order_number}</p>
                    <p className="text-xs text-[#38251D]/65">Placed on {new Date(o.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-[#641B2E]/10 text-[#641B2E] text-xs font-semibold uppercase">
                      {o.order_status}
                    </span>
                    <Link
                      to={`/track-order?order=${o.order_number}`}
                      className="text-xs font-semibold text-[#234B38] hover:underline"
                    >
                      Track →
                    </Link>
                  </div>
                </div>
                <div className="flex flex-wrap justify-between items-center text-sm">
                  <span>{o.items?.length || 0} saree(s) • {o.payment_method} ({o.payment_status})</span>
                  <span className="font-semibold text-[#641B2E]">{formatINR(o.total_amount)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="max-w-md bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/35 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Profile Details</h2>
          {profileMsg && <p role="status" className="text-xs text-[#234B38] font-medium">{profileMsg}</p>}
          <div>
            <label htmlFor="prof-name" className="block text-xs font-semibold uppercase tracking-wider mb-1">Full Name</label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-email" className="block text-xs font-semibold uppercase tracking-wider mb-1">Email</label>
            <input
              id="prof-email"
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2.5 rounded bg-white/60 border border-[#C6A15B]/40 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-semibold uppercase tracking-wider mb-1">Mobile Number</label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-white border border-[#C6A15B]/60 text-sm"
            />
          </div>
          <button type="submit" className="px-6 py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium">
            Save Changes
          </button>
        </form>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Your Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-[#38251D]/70">No saved addresses yet.</p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="p-4 rounded-xl bg-[#F8F1E5] border border-[#C6A15B]/35 flex justify-between items-start gap-3">
                  <div className="text-sm space-y-0.5">
                    <p className="font-semibold">{a.full_name} • {a.phone}</p>
                    <p className="text-[#38251D]/80">{a.address_line}</p>
                    <p className="text-[#38251D]/80">{a.city}, {a.state} - {a.pincode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAddress(a.id)}
                    aria-label="Delete address"
                    className="p-1.5 text-[#800020] hover:bg-white rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addAddress} className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/35 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Add New Address</h2>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={newAddr.full_name}
              onChange={(e) => setNewAddr({ ...newAddr, full_name: e.target.value })}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number"
              value={newAddr.phone}
              onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            />
            <textarea
              required
              placeholder="Full Street Address"
              value={newAddr.address_line}
              onChange={(e) => setNewAddr({ ...newAddr, address_line: e.target.value })}
              className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="City"
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={newAddr.state}
                onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <input
                type="text"
                required
                placeholder="PIN Code"
                pattern="\d{6}"
                value={newAddr.pincode}
                onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium">
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.length === 0 ? (
            <p className="text-sm text-[#38251D]/70">Your wishlist is currently empty.</p>
          ) : (
            wishlist.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}
    </div>
  );
}
