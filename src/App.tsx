import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Award,
  Check,
  ExternalLink,
  Gem,
  HeartHandshake,
  Instagram,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { FormEvent, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
const AccountAndAdminModal = lazy(() => import('./components/AccountAndAdminModal').then((module) => ({ default: module.AccountAndAdminModal })));

const CartDrawer = lazy(() => import('./components/CartDrawer').then((module) => ({ default: module.CartDrawer })));

import { Header } from './components/Header';
const HeroWatch3D = lazy(() => import('./components/HeroWatch3D').then((module) => ({ default: module.HeroWatch3D })));

import type { LegalDocType } from './components/LegalModal';
const LegalModal = lazy(() => import('./components/LegalModal').then((module) => ({ default: module.LegalModal })));

import { MagneticButton, TiltCard } from './components/MotionPrimitives';
import { Preloader } from './components/Preloader';
const ProductDetailModal = lazy(() => import('./components/ProductDetailModal').then((module) => ({ default: module.ProductDetailModal })));

import { WatchImage } from './components/WatchImage';
import {
  buildQuickWhatsAppWatchLink,
  CartItem,
  CATEGORY_CARDS,
  DEFAULT_SITE_CONFIG,
  DEFAULT_WATCHES,
  formatPKR,
  OrderRecord,
  ReviewRecord,
  SiteConfig,
  WatchCategoryName,
  WatchProduct,
} from './data/store';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  googleAuthProvider,
  testFirestoreConnection,
} from './lib/firebase';
import {
  createReviewInDb,
  fetchProducts,
  fetchReviews,
  fetchSiteConfig,
  submitContactMessageInDb,
} from './lib/firestoreService';

gsap.registerPlugin(ScrollTrigger);

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';
const CART_STORAGE_KEY = 'mywatch_luxury_cart_v2';

export default function App() {
  const pageRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const isAdmin = Boolean(
    user?.email &&
      user.emailVerified &&
      user.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase(),
  );

  // Storefront data from Firestore (with immediate initial catalog)
  const [products, setProducts] = useState<WatchProduct[]>(DEFAULT_WATCHES);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);

  // Filtering & search
  const [selectedCategory, setSelectedCategory] =
    useState<WatchCategoryName>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [showAnnouncement, setShowAnnouncement] = useState(true);

  // Modals & Drawers
  const [activeWatch, setActiveWatch] = useState<WatchProduct | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Cart state (saved in localStorage)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as CartItem[];
    } catch {
      // Ignore storage error
    }
    return [];
  });

  // Review form state
  const [reviewWatchId, setReviewWatchId] = useState(DEFAULT_WATCHES[0].id);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactStatus, setContactStatus] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);

  // Startup Firebase connectivity & auth listener
  const refreshStorefrontData = async () => {
    const [cloudProducts, cloudConfig, cloudReviews] = await Promise.all([
      fetchProducts(),
      fetchSiteConfig(),
      fetchReviews(),
    ]);
    if (cloudProducts.length > 0) {
      setProducts(cloudProducts);
      setReviewWatchId((prev) =>
        cloudProducts.some((p) => p.id === prev) ? prev : cloudProducts[0].id,
      );
    }
    setSiteConfig(cloudConfig);
    setReviews(cloudReviews);
  };

  useEffect(() => {
    void testFirestoreConnection();
    void refreshStorefrontData();

    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // GSAP Scroll & Parallax Choreography
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.75,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });

      const parallaxEl = root.querySelector<HTMLElement>('.gsap-parallax');
      if (parallaxEl) {
        gsap.to(parallaxEl, {
          y: -28,
          ease: 'none',
          scrollTrigger: {
            trigger: parallaxEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, root);

    return () => ctx.revert();
  }, []);

  const bagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch =
        selectedCategory === 'All' ||
        p.category === selectedCategory ||
        (selectedCategory === "Men's Watches" && p.audience === "Men's") ||
        (selectedCategory === "Women's Watches" && p.audience === "Women's");
      const queryMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.specs.strap.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleAddToCart = (
    watch: WatchProduct,
    color?: string,
    quantity = 1,
    openDrawer = false,
  ) => {
    const chosenColor = color || watch.colors[0] || 'Standard';
    setCart((prev) => {
      const existing = prev.find(
        (i) => i.watch.id === watch.id && i.selectedColor === chosenColor,
      );
      if (existing) {
        return prev.map((i) =>
          i.watch.id === watch.id && i.selectedColor === chosenColor
            ? { ...i, quantity: Math.min(watch.stock || 10, i.quantity + quantity) }
            : i,
        );
      }
      return [...prev, { watch, selectedColor: chosenColor, quantity }];
    });
    setToast(`Added ${watch.name} to bag`);
    if (openDrawer) setIsCartOpen(true);
  };

  const handleUpdateQuantity = (watchId: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.watch.id === watchId && item.selectedColor === color
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (watchId: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.watch.id === watchId && item.selectedColor === color),
      ),
    );
  };

  const handleOrderCreated = (order: OrderRecord) => {
    setCart([]);
    setToast(`Order #${order.orderNumber} saved`);
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleAuthProvider);
      setToast('Signed in successfully');
    } catch (err) {
      console.error('Sign in failed:', err);
      setToast('Sign-in was cancelled or blocked');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setToast('Signed out');
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsAccountOpen(true);
      return;
    }
    if (reviewComment.trim().length < 5) {
      setReviewFeedback('Please share at least 5 characters about your watch.');
      return;
    }
    const targetWatch =
      products.find((p) => p.id === reviewWatchId) ?? products[0];
    if (!targetWatch) return;

    setReviewSubmitting(true);
    setReviewFeedback('');
    try {
      const created = await createReviewInDb({
        productId: targetWatch.id,
        productName: targetWatch.name,
        authorUid: user.uid,
        authorName: user.displayName || 'Verified Collector',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setReviewComment('');
      setReviewFeedback('Thank you — your verified review is live.');
    } catch (err) {
      console.error('Review submit error:', err);
      setReviewFeedback('Unable to submit review right now.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactStatus('');
    if (
      contactName.trim().length < 2 ||
      !contactEmail.includes('@') ||
      contactMsg.trim().length < 5
    ) {
      setContactStatus('Please fill in your name, valid email, and message.');
      return;
    }
    setContactSubmitting(true);
    try {
      await submitContactMessageInDb({
        name: contactName,
        email: contactEmail,
        phone: contactPhone,
        message: contactMsg,
      });
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMsg('');
      setContactStatus(
        'Message received — our concierge team will respond shortly.',
      );
    } catch (err) {
      console.error('Contact form error:', err);
      setContactStatus('Unable to send message right now. Please message us on WhatsApp.');
    } finally {
      setContactSubmitting(false);
    }
  };

  const scrollToShopWithSearch = () => {
    const shopEl = document.getElementById('shop');
    shopEl?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => searchInputRef.current?.focus(), 420);
  };

  const cleanWhatsAppNumber =
    siteConfig.contactWhatsApp.replace(/[^0-9]/g, '') || '923417497785';

  return (
    <div
      ref={pageRef}
      id="top"
      className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#111111]"
    >
      <Preloader />

      <Header
        siteConfig={siteConfig}
        bagCount={bagCount}
        userEmail={user?.email ?? null}
        isAdmin={isAdmin}
        showAnnouncement={showAnnouncement}
        onDismissAnnouncement={() => setShowAnnouncement(false)}
        onSelectCategory={(cat) => setSelectedCategory(cat)}
        onOpenSearch={scrollToShopWithSearch}
        onOpenBag={() => setIsCartOpen(true)}
        onOpenAccount={() => setIsAccountOpen(true)}
      />

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white px-5 py-2.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-medium"
        >
          <Check className="w-4 h-4 text-[#C6A66B]" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1">
        {/* SECTION 1: WHITE LUXURY HERO WITH 3D ROTATING WATCH */}
        <section className="relative bg-[#FFFFFF] border-b border-[#111111]/8 overflow-hidden">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Hero Copy */}
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#8E703B]">
                  MY WATCH · Haute Horology Atelier
                </p>

                <h1 className="font-serif text-[clamp(2.6rem,5.2vw,4.75rem)] leading-[0.98] font-semibold text-[#111111] tracking-tight text-balance">
                  {siteConfig.heroHeadline}
                </h1>

                <p className="text-base sm:text-lg text-[#5C5C5C] max-w-lg leading-relaxed">
                  {siteConfig.heroSubheading}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <MagneticButton
                    onClick={() => {
                      document
                        .getElementById('categories')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2.5 h-12 px-7 rounded-full bg-[#111111] hover:bg-[#292929] text-white text-sm font-medium shadow-sm whitespace-nowrap"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="w-4 h-4 text-[#C6A66B]" />
                  </MagneticButton>

                  <MagneticButton
                    onClick={() => {
                      document
                        .getElementById('shop')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-2 h-12 px-7 rounded-full border border-[#111111]/20 hover:border-[#C6A66B] bg-[#F8F7F3] text-[#111111] text-sm font-medium whitespace-nowrap"
                  >
                    <span>Shop Now</span>
                  </MagneticButton>
                </div>

                <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#707070]">
                  <span>Free Nationwide Delivery</span>
                  <span aria-hidden="true">·</span>
                  <span>Cash on Delivery &amp; Bank Transfer</span>
                  <span aria-hidden="true">·</span>
                  <span>12-Month Warranty</span>
                </div>
              </div>

              {/* 3D Interactive Watch Showcase */}
              <div className="lg:col-span-6">
                <Suspense fallback={<div className="min-h-[320px] sm:min-h-[440px] rounded-3xl bg-[#F8F7F3] animate-pulse" aria-label="Loading 3D watch preview" />}>
                  <HeroWatch3D fallbackImage={siteConfig.bannerImageUrl} />
                </Suspense>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: SHOPPING CATEGORIES */}
        <section
          id="categories"
          className="bg-[#F8F7F3] border-b border-[#111111]/8 py-16 sm:py-24"
        >
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
            <div className="gsap-reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8E703B]">
                Curated Departments
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#111111] mt-2 text-balance">
                Shop by Category
              </h2>
              <p className="text-sm sm:text-base text-[#5C5C5C] mt-3">
                Six distinct horological silhouettes designed for boardrooms, black-tie evenings, and everyday refinement.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {CATEGORY_CARDS.map((cat) => (
                <TiltCard key={cat.id} className="gsap-reveal">
                  <div className="group bg-[#FFFFFF] border border-[#111111]/8 rounded-3xl overflow-hidden shadow-[0_6px_24px_rgba(17,17,17,0.04)] hover:shadow-[0_14px_34px_rgba(17,17,17,0.08)] transition-shadow">
                    <div className="relative aspect-[4/3] bg-[#111111] overflow-hidden">
                      <WatchImage
                        src={cat.image}
                        alt={cat.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-6 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-[#707070] mt-0.5">
                          {cat.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          document
                            .getElementById('shop')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="h-10 px-4 rounded-full bg-[#F8F7F3] hover:bg-[#111111] text-[#111111] hover:text-white border border-[#111111]/12 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        Shop Now
                      </button>
                    </div>
                  </div>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: FEATURED PRODUCTS & COMPLETE CATALOG */}
        <section id="shop" className="bg-[#FFFFFF] py-16 sm:py-24">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
            <div className="gsap-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8E703B]">
                  The Signature Edit
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#111111] mt-2 text-balance">
                  Featured Timepieces
                </h2>
              </div>

              {/* Search & Sort Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search watch, strap, or SKU..."
                    aria-label="Search watches"
                    className="w-full sm:w-64 h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-full pl-10 pr-4 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none"
                  />
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort watches"
                  className="h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-full px-4 text-sm text-[#111111] focus:outline-none"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div
              role="tablist"
              aria-label="Filter collection by category"
              className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
            >
              {(
                [
                  'All',
                  "Men's Watches",
                  "Women's Watches",
                  'Luxury Watches',
                  'Classic Watches',
                  'Modern Watches',
                  'Premium Collection',
                ] as WatchCategoryName[]
              ).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F8F7F3] text-[#5C5C5C] hover:text-[#111111]'
                    }`}
                  >
                    {cat === 'All' ? 'All Timepieces' : cat}
                  </button>
                );
              })}
            </div>

            {/* 3-Column Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="mt-10 p-14 rounded-3xl bg-[#F8F7F3] border border-[#111111]/8 text-center">
                <p className="font-serif text-3xl text-[#111111]">
                  No timepieces match this filter
                </p>
                <p className="text-sm text-[#5C5C5C] mt-2">
                  Reset filters to browse our complete white luxury watch catalog.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="mt-6 px-6 py-3 rounded-full bg-[#111111] text-white text-xs font-semibold"
                >
                  Show All Timepieces
                </button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
                {filteredProducts.map((watch) => {
                  const inStock = watch.stock > 0;
                  return (
                    <TiltCard key={watch.id} className="gsap-reveal h-full">
                      <article className="h-full bg-[#F8F7F3] border border-[#111111]/8 rounded-3xl overflow-hidden flex flex-col shadow-[0_6px_26px_rgba(17,17,17,0.04)] hover:shadow-[0_16px_40px_rgba(17,17,17,0.09)] transition-shadow">
                        {/* Clickable Gallery Frame */}
                        <button
                          type="button"
                          onClick={() => setActiveWatch(watch)}
                          aria-label={`View details for ${watch.name}`}
                          className="relative aspect-[4/3] w-full bg-[#111111] overflow-hidden group text-left"
                        >
                          <WatchImage
                            src={watch.images[0] ?? ''}
                            alt={watch.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {watch.discountPercent > 0 && (
                            <span className="absolute top-3.5 left-3.5 bg-white/95 text-[#111111] text-[11px] font-semibold px-3 py-1 rounded-full shadow-sm">
                              Save {watch.discountPercent}%
                            </span>
                          )}
                        </button>

                        {/* Card Details */}
                        <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-[#707070]">
                              <span className="font-medium text-[#8E703B]">
                                {watch.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {inStock
                                  ? `In Stock (${watch.stock})`
                                  : 'Out of Stock'}
                              </span>
                            </div>

                            <h3 className="font-serif text-2xl font-semibold text-[#111111] mt-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveWatch(watch)}
                                className="text-left hover:text-[#8E703B] transition-colors"
                              >
                                {watch.name}
                              </button>
                            </h3>

                            <p className="text-xs text-[#5C5C5C] mt-1.5 line-clamp-2 leading-relaxed">
                              {watch.tagline}
                            </p>

                            <p className="text-[11px] text-[#707070] mt-2">
                              Finishes: {watch.colors.join(' / ')}
                            </p>
                          </div>

                          <div className="pt-4 border-t border-[#111111]/10 space-y-3.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2.5">
                                <span className="text-lg font-semibold text-[#111111] tabular-nums">
                                  {formatPKR(watch.price)}
                                </span>
                                {watch.compareAtPrice > watch.price && (
                                  <span className="text-xs text-[#777777] line-through tabular-nums">
                                    {formatPKR(watch.compareAtPrice)}
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs text-[#5C5C5C] tabular-nums">
                                <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                                {watch.rating.toFixed(1)}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={!inStock}
                                onClick={() =>
                                  handleAddToCart(watch, watch.colors[0], 1, false)
                                }
                                className="h-10 px-3 rounded-full bg-white hover:bg-[#111111] text-[#111111] hover:text-white border border-[#111111]/15 disabled:opacity-40 text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                Add to Cart
                              </button>
                              <button
                                type="button"
                                disabled={!inStock}
                                onClick={() =>
                                  handleAddToCart(watch, watch.colors[0], 1, true)
                                }
                                className="h-10 px-3 rounded-full bg-[#111111] hover:bg-[#292929] disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                Buy Now
                              </button>
                            </div>

                            <a
                              href={buildQuickWhatsAppWatchLink(
                                cleanWhatsAppNumber,
                                watch,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full h-9 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#8E703B] hover:text-[#111111] transition-colors"
                            >
                              <span>WhatsApp Order</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      </article>
                    </TiltCard>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 4: ABOUT US */}
        <section
          id="about"
          className="bg-[#F8F7F3] border-y border-[#111111]/8 py-16 sm:py-24 overflow-hidden"
        >
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 relative rounded-3xl overflow-hidden bg-[#111111] aspect-[4/3] shadow-lg">
              <div className="gsap-parallax w-full h-[112%] -mt-[6%]">
                <WatchImage
                  src="/src/assets/images/watch_rose_gold_classic_1796551163704.jpg"
                  alt="Craftsmanship close-up of MY WATCH Rose Gold Classic"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="gsap-reveal lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8E703B]">
                Our Philosophy
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#111111] text-balance">
                {siteConfig.aboutHeading}
              </h2>
              <p className="text-base sm:text-lg text-[#5C5C5C] leading-relaxed">
                {siteConfig.aboutDescription}
              </p>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#111111]/10">
                <div>
                  <p className="font-serif text-3xl font-semibold text-[#111111] tabular-nums">
                    316L
                  </p>
                  <p className="text-xs text-[#707070] mt-1">Surgical Steel</p>
                </div>
                <div>
                  <p className="font-serif text-3xl font-semibold text-[#111111] tabular-nums">
                    12 Mo
                  </p>
                  <p className="text-xs text-[#707070] mt-1">Movement Warranty</p>
                </div>
                <div>
                  <p className="font-serif text-3xl font-semibold text-[#111111] tabular-nums">
                    48 Hr
                  </p>
                  <p className="text-xs text-[#707070] mt-1">Express Dispatch</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: WHY CHOOSE US */}
        <section className="bg-[#FFFFFF] py-16 sm:py-24 border-b border-[#111111]/8">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
            <div className="gsap-reveal text-center max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8E703B]">
                The MY WATCH Standard
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#111111] mt-2">
                Why Choose Us
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  icon: Award,
                  title: 'Premium Quality',
                  desc: 'Sapphire-coated crystal, calibrated quartz movements, and solid 316L steel inspected before sealing.',
                },
                {
                  icon: Sparkles,
                  title: 'Elegant Designs',
                  desc: 'Balanced proportions inspired by classic Swiss dress watches and architectural modern chronographs.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Secure Shopping',
                  desc: 'Cash on Delivery across Pakistan, direct WhatsApp verification, and encrypted checkout records.',
                },
                {
                  icon: HeartHandshake,
                  title: 'Customer Satisfaction',
                  desc: '7-day exchange coverage, luxury presentation boxes, and 24/7 concierge support.',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="gsap-reveal p-7 rounded-3xl bg-[#F8F7F3] border border-[#111111]/8 hover:-translate-y-1 transition-transform duration-200"
                >
                  <div className="w-11 h-11 rounded-2xl bg-white border border-[#C6A66B]/30 flex items-center justify-center text-[#8E703B]">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-[#111111] mt-5">
                    {title}
                  </h3>
                  <p className="text-sm text-[#5C5C5C] mt-2 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: GENUINE CUSTOMER REVIEWS */}
        <section
          id="reviews"
          className="bg-[#F8F7F3] border-b border-[#111111]/8 py-16 sm:py-24"
        >
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8E703B]">
                Verified Feedback
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#111111]">
                Customer Reviews
              </h2>
              <p className="text-sm text-[#5C5C5C] leading-relaxed">
                Every review displayed here is submitted directly by a verified signed-in MY WATCH customer.
              </p>

              {/* Verified Review Form */}
              <form
                onSubmit={handleSubmitReview}
                className="p-6 rounded-3xl bg-white border border-[#111111]/8 space-y-3 shadow-sm"
              >
                <h3 className="font-serif text-xl font-semibold text-[#111111]">
                  Write a Verified Review
                </h3>

                <select
                  value={reviewWatchId}
                  onChange={(e) => setReviewWatchId(e.target.value)}
                  aria-label="Select watch purchased"
                  className="w-full h-10 bg-[#F8F7F3] border border-[#111111]/12 rounded-xl px-3 text-xs text-[#111111]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#5C5C5C]">Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= reviewRating
                            ? 'text-[#C6A66B] fill-[#C6A66B]'
                            : 'text-[#D4D4D4]'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    user
                      ? 'Share your genuine experience with build quality and delivery...'
                      : 'Sign in with Google to post a verified customer review...'
                  }
                  className="w-full bg-[#F8F7F3] border border-[#111111]/12 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#777777] resize-none focus:outline-none focus:border-[#C6A66B]"
                />

                {reviewFeedback && (
                  <p className="text-xs text-[#8E703B] font-medium">
                    {reviewFeedback}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full h-11 rounded-full bg-[#111111] hover:bg-[#292929] text-white text-xs font-semibold transition-colors"
                >
                  {user
                    ? reviewSubmitting
                      ? 'Submitting...'
                      : 'Publish Verified Review'
                    : 'Sign In to Submit Review'}
                </button>
              </form>
            </div>

            {/* Genuine Firestore Reviews List */}
            <div className="lg:col-span-7">
              {reviews.length === 0 ? (
                <div className="h-full min-h-[260px] rounded-3xl bg-white border border-[#111111]/8 p-8 flex flex-col items-center justify-center text-center">
                  <Gem className="w-8 h-8 text-[#C6A66B] mb-3" />
                  <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                    Verified Reviews Appear Here
                  </h3>
                  <p className="text-sm text-[#5C5C5C] mt-2 max-w-md">
                    We only publish authentic reviews submitted by verified customers. Sign in to share your experience with your MY WATCH timepiece.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {reviews.map((rev) => (
                    <blockquote
                      key={rev.id}
                      className="p-6 rounded-3xl bg-white border border-[#111111]/8 flex flex-col justify-between gap-4 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center gap-1 text-[#C6A66B] mb-3">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="w-3.5 h-3.5 fill-[#C6A66B]"
                            />
                          ))}
                        </div>
                        <p className="text-sm text-[#111111] leading-relaxed">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      </div>
                      <footer className="pt-3 border-t border-[#111111]/8 text-xs">
                        <p className="font-semibold text-[#111111]">
                          {rev.authorName}
                        </p>
                        <p className="text-[#707070] mt-0.5">
                          {rev.productName} · {rev.createdAtText}
                        </p>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 7: CONTACT SECTION */}
        <section id="contact" className="bg-[#FFFFFF] py-16 sm:py-24">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8E703B]">
                Concierge &amp; Inquiries
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#111111]">
                Get in Touch
              </h2>
              <p className="text-sm sm:text-base text-[#5C5C5C] leading-relaxed">
                Questions about strap sizing, corporate gifting, or delivery tracking? Reach our horology desk directly on WhatsApp or send an inquiry.
              </p>

              <div className="space-y-4 pt-2 text-sm">
                <a
                  href={`https://wa.me/${cleanWhatsAppNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-[#111111] hover:text-[#8E703B] transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-[#F8F7F3] flex items-center justify-center text-[#8E703B]">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <span>WhatsApp: {siteConfig.contactPhone}</span>
                </a>

                <div className="flex items-center gap-3 text-[#111111]">
                  <span className="w-10 h-10 rounded-full bg-[#F8F7F3] flex items-center justify-center text-[#8E703B]">
                    <Phone className="w-4 h-4" />
                  </span>
                  <span className="tabular-nums">Phone: {siteConfig.contactPhone}</span>
                </div>

                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="flex items-center gap-3 text-[#111111] hover:text-[#8E703B] transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-[#F8F7F3] flex items-center justify-center text-[#8E703B]">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span>{siteConfig.contactEmail}</span>
                </a>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-[#F8F7F3] border border-[#111111]/8 space-y-4"
            >
              <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                Send a Concierge Inquiry
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="h-11 bg-white border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="h-11 bg-white border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm focus:outline-none"
                />
              </div>

              <input
                type="tel"
                placeholder="Phone / WhatsApp Number (Optional)"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full h-11 bg-white border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm focus:outline-none"
              />

              <textarea
                rows={4}
                required
                placeholder="How can we assist you?"
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                className="w-full bg-white border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 py-3 text-sm resize-none focus:outline-none"
              />

              {contactStatus && (
                <p className="text-xs font-medium text-[#8E703B]">
                  {contactStatus}
                </p>
              )}

              <button
                type="submit"
                disabled={contactSubmitting}
                className="h-12 px-8 rounded-full bg-[#111111] hover:bg-[#292929] text-white text-sm font-medium transition-colors"
              >
                {contactSubmitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* SECTION 8: PREMIUM FOOTER */}
      <footer className="bg-[#111111] text-[#D8D3C8] border-t border-[#111111]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="font-serif text-2xl font-semibold tracking-[0.18em] text-white">
              MY WATCH
            </p>
            <p className="font-serif italic text-base text-[#C6A66B]">
              MY WATCH – Luxury in Your Hands.
            </p>
            <p className="text-xs text-[#9E998E] leading-relaxed max-w-xs">
              Curated luxury wristwatches pairing modern architectural steel, rose gold, and sapphire clarity with nationwide Cash on Delivery.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <a
                href={`https://wa.me/${cleanWhatsAppNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center hover:border-[#C6A66B] hover:text-[#C6A66B] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center hover:border-[#C6A66B] hover:text-[#C6A66B] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3 text-xs">
            <h3 className="font-serif text-lg font-semibold text-white">
              Quick Links
            </h3>
            <ul className="space-y-2">
              <li>
                <a href="#top" className="hover:text-[#C6A66B] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="#shop" className="hover:text-[#C6A66B] transition-colors">
                  Shop All
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-[#C6A66B] transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-[#C6A66B] transition-colors">
                  Reviews
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#C6A66B] transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-xs">
            <h3 className="font-serif text-lg font-semibold text-white">
              Shopping Categories
            </h3>
            <ul className="space-y-2">
              {CATEGORY_CARDS.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      document
                        .getElementById('shop')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="hover:text-[#C6A66B] transition-colors text-left"
                  >
                    {cat.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3 text-xs">
            <h3 className="font-serif text-lg font-semibold text-white">
              Customer Support
            </h3>
            <ul className="space-y-2">
              <li>Concierge: {siteConfig.contactPhone}</li>
              <li>Email: {siteConfig.contactEmail}</li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc('privacy')}
                  className="hover:text-[#C6A66B] transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc('terms')}
                  className="hover:text-[#C6A66B] transition-colors"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc('returns')}
                  className="hover:text-[#C6A66B] transition-colors"
                >
                  Return Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsAccountOpen(true)}
                  className="text-[#C6A66B] hover:underline"
                >
                  Account &amp; Admin Portal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#9E998E]">
            <span>© 2026 MY WATCH. All Rights Reserved.</span>
            <span>MY WATCH – Luxury in Your Hands.</span>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Concierge Button */}
      <a
        href={`https://wa.me/${cleanWhatsAppNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Order or inquire via WhatsApp"
        className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-[#111111] hover:bg-[#252525] text-white border border-[#C6A66B]/50 shadow-xl inline-flex items-center gap-2 text-xs font-semibold transition-transform hover:scale-105"
      >
        <MessageCircle className="w-4 h-4 text-[#C6A66B]" />
        <span className="hidden sm:inline">WhatsApp Order</span>
      </a>

      {/* Modals & Drawers */}
      <Suspense fallback={null}>
      <ProductDetailModal
        key={activeWatch?.id ?? 'closed'}
        watch={activeWatch}
        whatsappNumber={cleanWhatsAppNumber}
        reviews={reviews}
        onClose={() => setActiveWatch(null)}
        onAddToCart={(watch, color, qty) =>
          handleAddToCart(watch, color, qty, false)
        }
        onBuyNow={(watch, color, qty) =>
          handleAddToCart(watch, color, qty, true)
        }
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        siteConfig={siteConfig}
        currentUid={user?.uid ?? null}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onOrderCreated={handleOrderCreated}
      />

      <AccountAndAdminModal
        isOpen={isAccountOpen}
        user={user}
        isAdmin={isAdmin}
        products={products}
        siteConfig={siteConfig}
        onClose={() => setIsAccountOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onProductsChanged={refreshStorefrontData}
        onSiteConfigChanged={(next) => setSiteConfig(next)}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
      </Suspense>
    </div>
  );
}
