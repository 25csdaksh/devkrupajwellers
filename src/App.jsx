import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import WelcomeDoors from './components/WelcomeDoors';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

// Route-level code splitting for non-initial routes
const Products = lazy(() => import('./pages/Products'));
const SilverCollection = lazy(() => import('./pages/SilverCollection'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Contact = lazy(() => import('./pages/Contact'));
const DiwaliLandingPage = lazy(() => import('./pages/DiwaliLandingPage'));
const CustomizeCollection = lazy(() => import('./pages/CustomizeCollection'));
const UserLogin = lazy(() => import('./pages/UserLogin'));
const UserSignup = lazy(() => import('./pages/UserSignup'));
const UserProfile = lazy(() => import('./pages/UserProfile'));
const Cart = lazy(() => import('./pages/Cart'));

const isNative = Capacitor.isNativePlatform();

const RouteFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center bg-dominant">
    <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" aria-label="Loading" />
  </div>
);

function App() {
  return (
    <Router>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen">
        {!isNative && <WelcomeDoors />}
        <Navbar />
        <main className="flex-grow pt-20">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<UserLogin />} />
              <Route path="/signup" element={<UserSignup />} />
              <Route path="/profile" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
              <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
              <Route path="/products" element={<Products />} />
              <Route path="/silver" element={<SilverCollection />} />
              <Route path="/customize" element={<CustomizeCollection />} />
              <Route path="/product/:id" element={<ProductDetails />} />
              <Route path="/diwali-2026" element={<DiwaliLandingPage />} />
              <Route path="/contact" element={<Contact />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
      {!isNative && <Analytics />}
      {!isNative && <SpeedInsights />}
    </Router>
  );
}

export default App;
