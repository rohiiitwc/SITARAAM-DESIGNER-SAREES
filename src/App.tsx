import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { WelcomeScreen } from './components/WelcomeScreen';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { QuickViewDialog } from './components/QuickViewDialog';
import { CartDrawer } from './components/CartDrawer';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { ChatbotWidget } from './components/ChatbotWidget';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { UpiPaymentPage } from './pages/UpiPaymentPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AuthPage } from './pages/AuthPage';
import { AccountPage } from './pages/AccountPage';
import { WishlistPage } from './pages/WishlistPage';
import { AboutPage, ContactPage, PolicyPage } from './pages/StaticPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AnimatedRoutes() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const routeKey = `${location.pathname}:${params.get('new') || ''}:${params.get('bestseller') || ''}`;

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [routeKey, location.hash]);

  return (
    <>
      {/* Brief Antique-Gold Zari Transition Sweep on Section Switch */}
      <div
        key={`sweep-${routeKey}`}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2.5px] z-50 pointer-events-none overflow-hidden"
      >
        <div className="w-full h-full bg-gradient-to-r from-transparent via-[#C6A15B] to-[#641B2E] animate-zari-sweep" />
      </div>

      <div key={routeKey} className="animate-section-open">
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/sarees" element={<CatalogPage />} />
          <Route path="/saree/:slug" element={<ProductDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/upi-payment/:sessionId" element={<UpiPaymentPage />} />
          <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/policy/:type" element={<PolicyPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Routes>
      </div>
    </>
  );
}

function AppShell() {
  const location = useLocation();
  const isPaymentPage =
    location.pathname.startsWith('/upi-payment') || location.pathname === '/checkout';

  return (
    <>
      <div className="min-h-screen flex flex-col bg-[#FFF8EA] text-[#38251D]">
        {!isPaymentPage && <Header />}
        <main className="flex-1">
          <AnimatedRoutes />
        </main>
        {!isPaymentPage && <Footer />}
      </div>
      <QuickViewDialog />
      <CartDrawer />
      {!isPaymentPage && <ChatbotWidget />}
      {!isPaymentPage && <WhatsAppFloat />}
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <WelcomeScreen />
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
