import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Check,
  AlertCircle,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatINR } from '../lib/api';
import type { Order, Product } from '../types';

type Tab = 'overview' | 'products' | 'orders' | 'customers' | 'cms';

interface AdminStats {
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  totalSales: number;
  recentOrders: Order[];
  bestSellers: Array<{ id: number; name: string; price: number; stock: number; popularity: number; images: string[] }>;
}

interface CustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
  order_count: number;
  total_spent: number;
}

const EMPTY_PROD_FORM = {
  name: '',
  category_id: '',
  description: '',
  price: '',
  original_price: '',
  fabric: 'Silk',
  saree_length: '5.5 meters (plus 0.8m unstitched blouse)',
  blouse_details: '0.8 meters matching unstitched silk blouse piece',
  color: 'Deep Maroon',
  occasion: 'Wedding & Festive',
  care_instructions: 'Dry clean only.',
  stock: '10',
  images: ['/images/saree-kanjivaram-maroon.jpg'] as string[],
  is_new_arrival: true,
  is_best_seller: false,
  offers: '',
};

export function AdminDashboardPage() {
  const { user, authLoading, categories, settings, testimonials, refreshSiteData, applySettingsLocally } = useStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Product & Category Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [prodForm, setProdForm] = useState(EMPTY_PROD_FORM);
  const [newCategoryName, setNewCategoryName] = useState('');

  // CMS Form State
  const [cmsForm, setCmsForm] = useState<Record<string, string>>({});
  const [newTest, setNewTest] = useState({
    customer_name: '',
    location: '',
    saree_purchased: '',
    quote: '',
    rating: 5,
  });

  const showNotice = (msg: string) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const showError = (err: unknown, fallback = 'Action failed.') => {
    setNotice('');
    setError(err instanceof Error ? err.message : fallback);
  };

  const loadAll = async () => {
    try {
      const [s, p, o, c] = await Promise.all([
        apiFetch<AdminStats>('/api/admin/stats'),
        apiFetch<{ products: Product[] }>('/api/products'),
        apiFetch<{ orders: Order[] }>('/api/admin/orders'),
        apiFetch<{ customers: CustomerRow[] }>('/api/admin/customers'),
      ]);
      setStats(s);
      setProducts(p.products);
      setOrders(o.orders);
      setCustomers(c.customers);
    } catch (err) {
      showError(err, 'Unable to load admin dashboard data.');
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      navigate('/login');
      return;
    }
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, authLoading, navigate, tab]);

  useEffect(() => {
    setCmsForm(settings);
  }, [settings]);

  if (authLoading || !user || user.role !== 'admin') return null;

  const handleUploadImages = async (files: FileList | null, target: 'product' | 'hero' | 'logo' | 'about') => {
    if (!files || files.length === 0) return;
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('images', f));
      const res = await apiFetch<{ urls: string[] }>('/api/admin/upload', { method: 'POST', body: fd });
      if (target === 'product') {
        setProdForm((prev) => ({ ...prev, images: [...prev.images, ...res.urls] }));
      } else if (target === 'hero' && res.urls[0]) {
        setCmsForm((prev) => ({ ...prev, hero_image: res.urls[0] }));
      } else if (target === 'logo' && res.urls[0]) {
        setCmsForm((prev) => ({ ...prev, logo_url: res.urls[0] }));
      } else if (target === 'about' && res.urls[0]) {
        setCmsForm((prev) => ({ ...prev, about_image: res.urls[0] }));
      }
      showNotice('Image uploaded successfully.');
    } catch (err) {
      showError(err, 'Image upload failed.');
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        price: Number(prodForm.price),
        original_price: prodForm.original_price ? Number(prodForm.original_price) : null,
        stock: Number(prodForm.stock),
        category_id: prodForm.category_id ? Number(prodForm.category_id) : null,
      };

      if (editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showNotice('Saree updated successfully.');
      } else {
        await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        showNotice('New saree added to catalog.');
      }
      setEditingId(null);
      setProdForm(EMPTY_PROD_FORM);
      await loadAll();
    } catch (err) {
      showError(err, 'Unable to save saree.');
    }
  };

  const editProduct = (p: Product) => {
    setEditingId(p.id);
    setProdForm({
      name: p.name,
      category_id: p.category_id ? String(p.category_id) : '',
      description: p.description,
      price: String(p.price),
      original_price: p.original_price ? String(p.original_price) : '',
      fabric: p.fabric,
      saree_length: p.saree_length,
      blouse_details: p.blouse_details,
      color: p.color,
      occasion: p.occasion,
      care_instructions: p.care_instructions,
      stock: String(p.stock),
      images: p.images,
      is_new_arrival: p.is_new_arrival,
      is_best_seller: p.is_best_seller,
      offers: p.offers || '',
    });
    setTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async (id: number) => {
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showNotice('Saree removed from catalog.');
    } catch (err) {
      showError(err, 'Unable to delete saree.');
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });
      setNewCategoryName('');
      await refreshSiteData();
      showNotice('Saree category added.');
    } catch (err) {
      showError(err, 'Unable to add category.');
    }
  };

  const deleteCategory = async (id: number) => {
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      await refreshSiteData();
      showNotice('Category removed.');
    } catch (err) {
      showError(err, 'Unable to remove category.');
    }
  };

  const updateOrder = async (id: number, patch: Partial<Order>) => {
    try {
      const res = await apiFetch<{ order: Order }>(`/api/admin/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...res.order } : o)));
      showNotice('Order updated.');
    } catch (err) {
      showError(err, 'Unable to update order.');
    }
  };

  const saveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings', { method: 'PUT', body: JSON.stringify(cmsForm) });
      applySettingsLocally(cmsForm);
      await refreshSiteData();
      showNotice('Website content & settings saved.');
    } catch (err) {
      showError(err, 'Unable to save website settings.');
    }
  };

  const addTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/testimonials', {
        method: 'POST',
        body: JSON.stringify({ ...newTest, is_demo: false }),
      });
      setNewTest({ customer_name: '', location: '', saree_purchased: '', quote: '', rating: 5 });
      await refreshSiteData();
      showNotice('Testimonial added.');
    } catch (err) {
      showError(err, 'Unable to add testimonial.');
    }
  };

  const deleteTestimonial = async (id: number) => {
    try {
      await apiFetch(`/api/admin/testimonials/${id}`, { method: 'DELETE' });
      await refreshSiteData();
      showNotice('Testimonial deleted.');
    } catch (err) {
      showError(err, 'Unable to delete testimonial.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C6A15B]/35 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#641B2E] font-medium">Authorized Portal</p>
          <h1 className="font-serif text-3xl font-semibold text-[#38251D]">SITARAAM Admin Dashboard</h1>
        </div>
        {notice && (
          <span role="status" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#234B38] text-[#FFF8EA] text-xs font-medium">
            <Check className="w-4 h-4" /> {notice}
          </span>
        )}
        {error && (
          <span role="alert" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#800020] text-[#FFF8EA] text-xs font-medium">
            <AlertCircle className="w-4 h-4" /> {error}
          </span>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'products', label: 'Products & Catalog', icon: Package },
          { id: 'orders', label: 'Orders', icon: ShoppingBag },
          { id: 'customers', label: 'Customers', icon: Users },
          { id: 'cms', label: 'Website Content', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as Tab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A15B] ${
                tab === t.id ? 'bg-[#641B2E] text-[#FFF8EA]' : 'bg-[#F8F1E5] text-[#38251D] hover:bg-[#C6A15B]/20'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Sales', value: formatINR(stats.totalSales) },
              { label: 'Total Orders', value: stats.totalOrders },
              { label: 'Total Sarees', value: stats.totalProducts },
              { label: 'Customers', value: stats.totalCustomers },
            ].map((card) => (
              <div key={card.label} className="bg-[#F8F1E5] p-5 rounded-xl border border-[#C6A15B]/40">
                <p className="text-xs uppercase tracking-wider text-[#38251D]/65">{card.label}</p>
                <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#641B2E] mt-1">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/35 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Recent Orders</h2>
              {stats.recentOrders.length === 0 ? (
                <p className="text-sm text-[#38251D]/65">No orders yet.</p>
              ) : (
                <div className="space-y-2.5 text-sm">
                  {stats.recentOrders.map((o) => (
                    <div key={o.id} className="flex justify-between items-center bg-[#FFF8EA] p-3 rounded border border-[#C6A15B]/25">
                      <div>
                        <p className="font-semibold text-[#641B2E]">{o.order_number}</p>
                        <p className="text-xs text-[#38251D]/70">{o.customer_name} • {o.order_status}</p>
                      </div>
                      <span className="font-semibold">{formatINR(o.total_amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/35 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Best-Selling Sarees</h2>
              <div className="space-y-2.5 text-sm">
                {stats.bestSellers.map((p) => (
                  <div key={p.id} className="flex justify-between items-center bg-[#FFF8EA] p-3 rounded border border-[#C6A15B]/25">
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-xs text-[#38251D]/70">Stock: {p.stock} • Score: {p.popularity}</p>
                    </div>
                    <span className="font-semibold text-[#641B2E]">{formatINR(p.price)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS & CATEGORIES */}
      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6">
            <form onSubmit={saveProduct} className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/40 space-y-3.5 h-fit">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[#641B2E]">
                  {editingId ? 'Edit Saree' : 'Add New Saree'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setProdForm(EMPTY_PROD_FORM);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#800020] hover:underline cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
              </div>
              <input
                type="text"
                required
                placeholder="Saree Name"
                value={prodForm.name}
                onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <select
                value={prodForm.category_id}
                onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm cursor-pointer"
              >
                <option value="">Select Saree Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="Selling Price (₹)"
                  value={prodForm.price}
                  onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
                <input
                  type="number"
                  placeholder="Original Price (₹)"
                  value={prodForm.original_price}
                  onChange={(e) => setProdForm({ ...prodForm, original_price: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Fabric (e.g. Silk)"
                  value={prodForm.fabric}
                  onChange={(e) => setProdForm({ ...prodForm, fabric: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Colour"
                  value={prodForm.color}
                  onChange={(e) => setProdForm({ ...prodForm, color: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Occasion"
                  value={prodForm.occasion}
                  onChange={(e) => setProdForm({ ...prodForm, occasion: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Stock"
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Saree Description"
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded bg-[#FFF8EA] border border-[#C6A15B] text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Saree Photos
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadImages(e.target.files, 'product')}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {prodForm.images.map((img, i) => (
                    <div key={i} className="relative w-12 h-14 rounded overflow-hidden border border-[#C6A15B]/40">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setProdForm((p) => ({ ...p, images: p.images.filter((_, idx) => idx !== i) }))}
                        className="absolute top-0 right-0 bg-[#800020] text-white text-[10px] px-1 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.is_new_arrival}
                    onChange={(e) => setProdForm({ ...prodForm, is_new_arrival: e.target.checked })}
                    className="accent-[#641B2E] cursor-pointer"
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodForm.is_best_seller}
                    onChange={(e) => setProdForm({ ...prodForm, is_best_seller: e.target.checked })}
                    className="accent-[#641B2E] cursor-pointer"
                  />
                  Best Seller
                </label>
              </div>
              <button type="submit" className="w-full py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> {editingId ? 'Update Saree' : 'Add Saree'}
              </button>
            </form>

            {/* Manage Saree Categories */}
            <div className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/40 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#641B2E]">Manage Saree Categories</h2>
              <form onSubmit={addCategory} className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="New saree category..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-xs"
                />
                <button type="submit" className="px-3.5 py-2 rounded bg-[#234B38] text-[#FFF8EA] text-xs font-medium cursor-pointer">
                  Add
                </button>
              </form>
              <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {categories.map((c) => (
                  <div key={c.id} className="flex items-center justify-between bg-[#FFF8EA] px-3 py-2 rounded border border-[#C6A15B]/25">
                    <span className="font-medium">{c.name}</span>
                    <button type="button" onClick={() => deleteCategory(c.id)} aria-label={`Delete ${c.name}`} className="text-[#800020] cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-4 bg-[#F8F1E5] p-4 rounded-xl border border-[#C6A15B]/35">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={p.images[0] || '/images/saree-kanjivaram-maroon.jpg'} alt="" className="w-14 h-18 rounded object-cover shrink-0" />
                  <div className="min-w-0">
                    <p className="font-serif font-semibold text-[#38251D] truncate">{p.name}</p>
                    <p className="text-xs text-[#38251D]/70">{formatINR(p.price)} • Stock: {p.stock} • {p.fabric}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => editProduct(p)} aria-label="Edit" className="p-2 rounded bg-[#FFF8EA] border border-[#C6A15B]/50 text-[#641B2E] cursor-pointer">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => deleteProduct(p.id)} aria-label="Delete" className="p-2 rounded bg-[#FFF8EA] border border-[#800020]/30 text-[#800020] cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (() => {
        const displayOrders = orders.length > 0 ? orders : (stats?.recentOrders ?? []);
        return (
        <div className="space-y-4">
          {displayOrders.length === 0 ? (
            <p className="text-sm text-[#38251D]/70">No orders placed yet.</p>
          ) : (
            displayOrders.map((o) => (
              <div key={o.id} className="bg-[#F8F1E5] p-5 rounded-xl border border-[#C6A15B]/35 space-y-3">
                <div className="flex flex-wrap justify-between gap-3 border-b border-[#C6A15B]/20 pb-3">
                  <div>
                    <p className="font-serif text-lg font-semibold text-[#641B2E]">{o.order_number}</p>
                    <p className="text-xs text-[#38251D]/75">
                      {o.customer_name} • {o.customer_phone} • {o.customer_email}
                    </p>
                    <p className="text-xs text-[#38251D]/65">{o.shipping_address}, {o.city}, {o.state} - {o.pincode}</p>
                    {o.razorpay_payment_id && (
                      <p className="text-xs font-medium text-[#234B38] mt-1">
                        Payment Ref: {o.razorpay_payment_id}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[#641B2E]">{formatINR(o.total_amount)}</p>
                    <p className="text-xs uppercase">{o.payment_method}</p>
                  </div>
                </div>

                {o.items && o.items.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-xs">
                    {o.items.map((item) => (
                      <span key={item.id} className="px-2.5 py-1 rounded bg-[#FFF8EA] border border-[#C6A15B]/30">
                        {item.product_name} × {item.quantity} ({formatINR(item.price)})
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5">
                    Order:
                    <select
                      value={o.order_status}
                      onChange={(e) => updateOrder(o.id, { order_status: e.target.value as Order['order_status'] })}
                      className="px-2 py-1 rounded bg-white border border-[#C6A15B]/50 cursor-pointer"
                    >
                      {['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5">
                    Payment:
                    <select
                      value={o.payment_status}
                      onChange={(e) => updateOrder(o.id, { payment_status: e.target.value as Order['payment_status'] })}
                      className="px-2 py-1 rounded bg-white border border-[#C6A15B]/50 cursor-pointer"
                    >
                      {['pending', 'paid', 'failed', 'refunded'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5">
                    Delivery:
                    <select
                      value={o.delivery_status || 'processing'}
                      onChange={(e) => updateOrder(o.id, { delivery_status: e.target.value })}
                      className="px-2 py-1 rounded bg-white border border-[#C6A15B]/50 cursor-pointer"
                    >
                      {['processing', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <input
                    type="text"
                    placeholder="Tracking / AWB #"
                    defaultValue={o.tracking_number || ''}
                    onBlur={(e) => {
                      if (e.target.value !== (o.tracking_number || '')) {
                        updateOrder(o.id, { tracking_number: e.target.value });
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-white border border-[#C6A15B]/50"
                  />
                </div>
              </div>
            ))
          )}
        </div>
        );
      })()}

      {/* CUSTOMERS */}
      {tab === 'customers' && (
        <div className="bg-[#F8F1E5] rounded-xl border border-[#C6A15B]/35 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#641B2E] text-[#FFF8EA] text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C6A15B]/20">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.email}</td>
                  <td className="px-4 py-3">{c.phone || '—'}</td>
                  <td className="px-4 py-3">{c.order_count}</td>
                  <td className="px-4 py-3 font-semibold text-[#641B2E]">{formatINR(c.total_spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CMS */}
      {tab === 'cms' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={saveCms} className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/40 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Website Content & Settings</h2>

            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase mb-1">Announcement Bar Text</label>
              <input
                type="text"
                value={cmsForm.announcement_text || ''}
                onChange={(e) => setCmsForm({ ...cmsForm, announcement_text: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={cmsForm.announcement_enabled !== 'false'}
                  onChange={(e) => setCmsForm({ ...cmsForm, announcement_enabled: e.target.checked ? 'true' : 'false' })}
                  className="accent-[#641B2E] cursor-pointer"
                />
                Show Announcement Bar
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Hero Heading</label>
              <input
                type="text"
                value={cmsForm.hero_heading || ''}
                onChange={(e) => setCmsForm({ ...cmsForm, hero_heading: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Hero Subheading</label>
              <textarea
                rows={2}
                value={cmsForm.hero_subheading || ''}
                onChange={(e) => setCmsForm({ ...cmsForm, hero_subheading: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#FFF8EA] border border-[#C6A15B] text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Hero Banner
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadImages(e.target.files, 'hero')} />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#FFF8EA] border border-[#C6A15B] text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Brand Logo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadImages(e.target.files, 'logo')} />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#FFF8EA] border border-[#C6A15B] text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> About Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadImages(e.target.files, 'about')} />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase mb-1">About Us Heading</label>
              <input
                type="text"
                value={cmsForm.about_heading || ''}
                onChange={(e) => setCmsForm({ ...cmsForm, about_heading: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase mb-1">About Us Description</label>
              <textarea
                rows={3}
                value={cmsForm.about_description || ''}
                onChange={(e) => setCmsForm({ ...cmsForm, about_description: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Business Address</label>
                <input
                  type="text"
                  value={cmsForm.contact_address || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, contact_address: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">WhatsApp Number</label>
                <input
                  type="text"
                  value={cmsForm.whatsapp_number || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, whatsapp_number: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={cmsForm.contact_phone || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, contact_phone: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Contact Email</label>
                <input
                  type="text"
                  value={cmsForm.contact_email || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, contact_email: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Instagram URL</label>
                <input
                  type="url"
                  value={cmsForm.instagram_url || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, instagram_url: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Facebook URL</label>
                <input
                  type="url"
                  value={cmsForm.facebook_url || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, facebook_url: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">YouTube URL</label>
                <input
                  type="url"
                  value={cmsForm.youtube_url || ''}
                  onChange={(e) => setCmsForm({ ...cmsForm, youtube_url: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Free Shipping Above (₹)</label>
                <input
                  type="number"
                  value={cmsForm.free_shipping_threshold || '2999'}
                  onChange={(e) => setCmsForm({ ...cmsForm, free_shipping_threshold: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={cmsForm.cod_enabled === 'true'}
                onChange={(e) => setCmsForm({ ...cmsForm, cod_enabled: e.target.checked ? 'true' : 'false' })}
                className="accent-[#641B2E] cursor-pointer"
              />
              Enable Cash on Delivery (COD)
            </label>

            <button type="submit" className="w-full py-2.5 rounded bg-[#641B2E] text-[#FFF8EA] text-sm font-medium cursor-pointer">
              Save Website Settings
            </button>
          </form>

          {/* Testimonials Manager */}
          <div className="bg-[#F8F1E5] p-6 rounded-xl border border-[#C6A15B]/40 space-y-5 h-fit">
            <h2 className="font-serif text-xl font-semibold text-[#641B2E]">Manage Testimonials</h2>

            <form onSubmit={addTestimonial} className="space-y-3 border-b border-[#C6A15B]/25 pb-5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Customer Name"
                  value={newTest.customer_name}
                  onChange={(e) => setNewTest({ ...newTest, customer_name: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
                <input
                  type="text"
                  placeholder="City / State"
                  value={newTest.location}
                  onChange={(e) => setNewTest({ ...newTest, location: e.target.value })}
                  className="px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Saree Purchased"
                value={newTest.saree_purchased}
                onChange={(e) => setNewTest({ ...newTest, saree_purchased: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Customer Review Quote"
                value={newTest.quote}
                onChange={(e) => setNewTest({ ...newTest, quote: e.target.value })}
                className="w-full px-3 py-2 rounded bg-white border border-[#C6A15B]/50 text-sm"
              />
              <button type="submit" className="px-4 py-2 rounded bg-[#234B38] text-[#FFF8EA] text-xs font-medium cursor-pointer">
                Add Customer Testimonial
              </button>
            </form>

            <div className="space-y-2.5">
              {testimonials.map((t) => (
                <div key={t.id} className="flex justify-between items-start gap-3 bg-[#FFF8EA] p-3 rounded border border-[#C6A15B]/25 text-xs">
                  <div>
                    <p className="font-semibold text-[#641B2E]">{t.customer_name} ({t.location})</p>
                    <p className="text-[#38251D]/80 mt-0.5">“{t.quote}”</p>
                  </div>
                  <button type="button" onClick={() => deleteTestimonial(t.id)} aria-label="Delete testimonial" className="text-[#800020] p-1 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
