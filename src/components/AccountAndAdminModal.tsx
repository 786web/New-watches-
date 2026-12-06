import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Edit3,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ContactMessageRecord,
  CouponRecord,
  CustomerProfile,
  formatPKR,
  OrderRecord,
  OrderStatus,
  SiteConfig,
  STUDIO_IMAGE_PRESETS,
  WatchCategoryName,
  WatchProduct,
} from '../data/store';
import {
  deleteContactMessageFromDb,
  deleteCouponFromDb,
  deleteProductFromDb,
  fetchAllContactMessagesAsAdmin,
  fetchAllCouponsAsAdmin,
  fetchAllCustomersAsAdmin,
  fetchAllOrdersAsAdmin,
  fetchCustomerOrders,
  fetchCustomerProfile,
  saveCouponToDb,
  saveProductToDb,
  saveSiteConfigToDb,
  seedDefaultCatalogAsAdmin,
  updateOrderStatusInDb,
  uploadProductImageFile,
  upsertCustomerProfile,
} from '../lib/firestoreService';

interface AccountAndAdminModalProps {
  isOpen: boolean;
  user: User | null;
  isAdmin: boolean;
  products: WatchProduct[];
  siteConfig: SiteConfig;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onProductsChanged: () => Promise<void>;
  onSiteConfigChanged: (next: SiteConfig) => void;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'website'
  | 'customers'
  | 'inquiries';

const CATEGORY_OPTIONS: Exclude<WatchCategoryName, 'All'>[] = [
  "Men's Watches",
  "Women's Watches",
  'Luxury Watches',
  'Classic Watches',
  'Modern Watches',
  'Premium Collection',
];

const EMPTY_PRODUCT_FORM: WatchProduct = {
  id: '',
  sku: 'MW-NEW-01',
  name: '',
  collection: 'Signature Collection',
  category: 'Luxury Watches',
  audience: 'Unisex',
  price: 8999,
  compareAtPrice: 10999,
  discountPercent: 18,
  stock: 10,
  featured: true,
  tagline: '',
  description: '',
  images: [STUDIO_IMAGE_PRESETS[0].url],
  colors: ['Champagne Gold', 'Obsidian Steel'],
  specs: {
    caseDiameter: '40 mm',
    caseMaterial: '316L Stainless Steel',
    movement: 'Precision Japan Quartz',
    crystal: 'Sapphire Coated',
    waterResistance: '5 ATM (50m)',
    strap: 'Solid Link Bracelet',
  },
  rating: 5.0,
  reviewCount: 0,
};

export function AccountAndAdminModal({
  isOpen,
  user,
  isAdmin,
  products,
  siteConfig,
  onClose,
  onSignIn,
  onSignOut,
  onProductsChanged,
  onSiteConfigChanged,
}: AccountAndAdminModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');

  // Customer data
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [profilePhone, setProfilePhone] = useState('');
  const [profileCity, setProfileCity] = useState('');
  const [profileAddress, setProfileAddress] = useState('');

  // Admin data
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactMessageRecord[]>([]);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<WatchProduct | null>(null);
  const [colorsInput, setColorsInput] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Website config editor state
  const [configDraft, setConfigDraft] = useState<SiteConfig>(siteConfig);
  const [paymentMethodsText, setPaymentMethodsText] = useState(
    siteConfig.paymentMethods.join(', '),
  );

  // Coupon form state
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState(15);
  const [couponMinOrder, setCouponMinOrder] = useState(5000);

  useEffect(() => {
    setConfigDraft(siteConfig);
    setPaymentMethodsText(siteConfig.paymentMethods.join(', '));
  }, [siteConfig]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [custOrders, savedProfile] = await Promise.all([
        fetchCustomerOrders(user.uid),
        fetchCustomerProfile(user.uid),
      ]);
      setMyOrders(custOrders);
      if (savedProfile) {
        setProfilePhone(savedProfile.phone);
        setProfileCity(savedProfile.city);
        setProfileAddress(savedProfile.address);
      }
      if (isAdmin) {
        const [ordersData, customersData, couponsData, inquiriesData] =
          await Promise.all([
            fetchAllOrdersAsAdmin(),
            fetchAllCustomersAsAdmin(),
            fetchAllCouponsAsAdmin(),
            fetchAllContactMessagesAsAdmin(),
          ]);
        setAllOrders(ordersData);
        setCustomers(customersData);
        setCoupons(couponsData);
        setInquiries(inquiriesData);
      }
    } catch (err) {
      console.error('Account/Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && user) {
      void loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user?.uid, isAdmin]);

  const stats = useMemo(() => {
    const validOrders = allOrders.filter((o) => o.status !== 'Cancelled');
    const totalSales = validOrders.reduce((s, o) => s + o.total, 0);
    const pendingOrders = allOrders.filter(
      (o) => o.status === 'Pending' || o.status === 'Confirmed',
    ).length;
    const completedOrders = allOrders.filter(
      (o) => o.status === 'Delivered',
    ).length;

    const byStatus: Record<OrderStatus, number> = {
      Pending: 0,
      Confirmed: 0,
      Shipped: 0,
      Delivered: 0,
      Cancelled: 0,
    };
    allOrders.forEach((o) => {
      byStatus[o.status] = (byStatus[o.status] ?? 0) + o.total;
    });

    return {
      totalSales,
      totalOrders: allOrders.length,
      totalProducts: products.length,
      pendingOrders,
      completedOrders,
      byStatus,
    };
  }, [allOrders, products.length]);

  if (!isOpen) return null;

  const openNewProductEditor = () => {
    const template: WatchProduct = {
      ...EMPTY_PRODUCT_FORM,
      id: `watch-${Date.now().toString().slice(-6)}`,
      sku: `MW-${Date.now().toString().slice(-4)}`,
    };
    setEditingProduct(template);
    setColorsInput(template.colors.join(', '));
  };

  const openEditProduct = (product: WatchProduct) => {
    setEditingProduct({ ...product, specs: { ...product.specs } });
    setColorsInput(product.colors.join(', '));
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setLoading(true);
    try {
      const parsedColors = colorsInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const compare = Math.max(
        editingProduct.compareAtPrice,
        editingProduct.price,
      );
      const disc =
        compare > editingProduct.price
          ? Math.round(((compare - editingProduct.price) / compare) * 100)
          : 0;
      const cleanId =
        editingProduct.id.trim().replace(/[^a-zA-Z0-9_-]/g, '-') ||
        `watch-${Date.now()}`;

      await saveProductToDb({
        ...editingProduct,
        id: cleanId,
        compareAtPrice: compare,
        discountPercent: disc,
        colors: parsedColors.length > 0 ? parsedColors : ['Standard'],
        images:
          editingProduct.images.length > 0
            ? editingProduct.images
            : [STUDIO_IMAGE_PRESETS[0].url],
      });
      await onProductsChanged();
      setEditingProduct(null);
      setStatusBanner('Product saved to cloud catalog.');
    } catch (err) {
      console.error(err);
      setStatusBanner('Unable to save product. Verify fields and admin access.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadImageFile = async (file: File) => {
    if (!editingProduct) return;
    setUploadingImage(true);
    try {
      const url = await uploadProductImageFile(file);
      setEditingProduct({
        ...editingProduct,
        images: [...editingProduct.images, url].slice(0, 6),
      });
      setStatusBanner('Image uploaded to Firebase Storage.');
    } catch (err) {
      console.warn('Storage upload unavailable, checking direct URL option:', err);
      setStatusBanner(
        'Cloud image upload requires Firebase Storage enabled; you can add any HTTPS image URL or Studio Preset below.',
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveSiteConfig = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const methods = paymentMethodsText
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
      const nextConfig: SiteConfig = {
        ...configDraft,
        paymentMethods:
          methods.length > 0 ? methods : ['Cash on Delivery', 'Bank Transfer'],
      };
      await saveSiteConfigToDb(nextConfig);
      onSiteConfigChanged(nextConfig);
      setStatusBanner('Storefront configuration updated live.');
    } catch (err) {
      console.error(err);
      setStatusBanner('Failed to update website configuration.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setLoading(true);
    try {
      await saveCouponToDb({
        id: couponCode.trim().toUpperCase(),
        code: couponCode.trim().toUpperCase(),
        discountPercent: Number(couponPercent),
        active: true,
        minOrder: Number(couponMinOrder),
      });
      setCouponCode('');
      setCoupons(await fetchAllCouponsAsAdmin());
      setStatusBanner('Discount coupon saved.');
    } catch (err) {
      console.error(err);
      setStatusBanner('Failed to save coupon.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCustomerProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await upsertCustomerProfile({
        uid: user.uid,
        displayName: user.displayName || 'Customer',
        email: user.email || '',
        phone: profilePhone,
        city: profileCity,
        address: profileAddress,
      });
      setStatusBanner('Delivery profile saved to your account.');
    } catch (err) {
      console.error(err);
      setStatusBanner('Unable to save profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-admin-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl bg-[#FFFFFF] border border-[#111111]/10 rounded-3xl overflow-hidden shadow-2xl my-auto flex flex-col max-h-[90vh]">
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#111111]/10 flex items-center justify-between gap-4 bg-[#F8F7F3]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8E703B]">
              {isAdmin ? 'Admin Console' : 'Customer Account'}
            </p>
            <h2
              id="account-admin-title"
              className="font-serif text-2xl sm:text-3xl font-semibold text-[#111111]"
            >
              {user ? user.displayName || user.email : 'Sign In to MY WATCH'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#111111]/15 bg-white hover:bg-[#111111] hover:text-white text-xs font-medium transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-[#111111]/10 hover:bg-[#111111] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Toast */}
        {statusBanner && (
          <div className="px-6 py-2.5 bg-[#FAF6ED] border-b border-[#C6A66B]/30 flex items-center justify-between text-xs text-[#111111]">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#8E703B]" />
              {statusBanner}
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner('')}
              className="text-[#777777] hover:text-[#111111]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!user ? (
            <div className="max-w-md mx-auto py-12 text-center space-y-5">
              <p className="font-serif text-3xl text-[#111111]">
                Access Your Orders &amp; Store Management
              </p>
              <p className="text-sm text-[#5C5C5C] leading-relaxed">
                Sign in with Google to track your timepiece orders, submit verified reviews, or manage the MY WATCH catalog if authorized as an administrator.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full h-12 bg-[#111111] hover:bg-[#292929] text-white font-medium text-sm rounded-full transition-colors"
              >
                Continue with Google Sign-In
              </button>
            </div>
          ) : isAdmin ? (
            <div className="space-y-6">
              {/* Admin Tabs */}
              <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#111111]/10">
                {(
                  [
                    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
                    { id: 'products', label: 'Products', icon: Package },
                    { id: 'orders', label: 'Orders', icon: ShoppingBag },
                    { id: 'website', label: 'Website & Coupons', icon: Settings },
                    { id: 'customers', label: 'Customers', icon: Users },
                    { id: 'inquiries', label: `Inquiries (${inquiries.length})`, icon: MessageSquare },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                      activeTab === id
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F8F7F3] text-[#5C5C5C] hover:text-[#111111]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={loadData}
                  disabled={loading}
                  className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#111111]/12 text-xs text-[#5C5C5C] hover:text-[#111111]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8">
                      <p className="text-xs text-[#777777]">Total Sales</p>
                      <p className="text-xl font-semibold text-[#111111] mt-1 tabular-nums">
                        {formatPKR(stats.totalSales)}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8">
                      <p className="text-xs text-[#777777]">Total Orders</p>
                      <p className="text-xl font-semibold text-[#111111] mt-1 tabular-nums">
                        {stats.totalOrders}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8">
                      <p className="text-xs text-[#777777]">Total Products</p>
                      <p className="text-xl font-semibold text-[#111111] mt-1 tabular-nums">
                        {stats.totalProducts}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8">
                      <p className="text-xs text-[#777777]">Pending Orders</p>
                      <p className="text-xl font-semibold text-[#8E703B] mt-1 tabular-nums">
                        {stats.pendingOrders}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8">
                      <p className="text-xs text-[#777777]">Delivered</p>
                      <p className="text-xl font-semibold text-[#111111] mt-1 tabular-nums">
                        {stats.completedOrders}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8">
                    <h3 className="font-serif text-xl font-semibold text-[#111111]">
                      Revenue Overview by Order Stage
                    </h3>
                    <div className="mt-4 space-y-3">
                      {(
                        ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]
                      ).map((stage) => {
                        const amount = stats.byStatus[stage] ?? 0;
                        const pct =
                          stats.totalSales > 0
                            ? Math.min(100, Math.round((amount / stats.totalSales) * 100))
                            : 0;
                        return (
                          <div key={stage} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-[#111111]">{stage}</span>
                              <span className="tabular-nums text-[#5C5C5C]">
                                {formatPKR(amount)}
                              </span>
                            </div>
                            <div className="h-2 bg-white rounded-full overflow-hidden border border-[#111111]/8">
                              <div
                                className="h-full bg-[#C6A66B] rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PRODUCTS */}
              {activeTab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                      Catalog Management ({products.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setLoading(true);
                          await seedDefaultCatalogAsAdmin();
                          await onProductsChanged();
                          setLoading(false);
                          setStatusBanner('Default 6-watch catalog synced to Firestore.');
                        }}
                        className="px-4 py-2 rounded-full border border-[#111111]/15 text-xs font-medium text-[#111111] hover:bg-[#F8F7F3]"
                      >
                        Sync Default Catalog to Cloud
                      </button>
                      <button
                        type="button"
                        onClick={openNewProductEditor}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-medium hover:bg-[#292929]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Watch</span>
                      </button>
                    </div>
                  </div>

                  {editingProduct && (
                    <form
                      onSubmit={handleSaveProduct}
                      className="p-6 rounded-2xl bg-[#F8F7F3] border border-[#C6A66B]/40 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-serif text-xl font-semibold">
                          {editingProduct.name ? `Edit ${editingProduct.name}` : 'New Timepiece'}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setEditingProduct(null)}
                          className="text-xs text-[#5C5C5C] hover:text-[#111111]"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="Watch Name"
                          value={editingProduct.name}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, name: e.target.value })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="SKU"
                          value={editingProduct.sku}
                          onChange={(e) =>
                            setEditingProduct({ ...editingProduct, sku: e.target.value })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Collection"
                          value={editingProduct.collection}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              collection: e.target.value,
                            })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <select
                          value={editingProduct.category}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              category: e.target.value as WatchProduct['category'],
                            })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        >
                          {CATEGORY_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>

                        <select
                          value={editingProduct.audience}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              audience: e.target.value as WatchProduct['audience'],
                            })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        >
                          <option value="Men's">Men&apos;s</option>
                          <option value="Women's">Women&apos;s</option>
                          <option value="Unisex">Unisex</option>
                        </select>

                        <input
                          type="number"
                          min={1}
                          required
                          placeholder="Price (PKR)"
                          value={editingProduct.price}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              price: Number(e.target.value),
                            })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />

                        <input
                          type="number"
                          min={0}
                          required
                          placeholder="Compare Price"
                          value={editingProduct.compareAtPrice}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              compareAtPrice: Number(e.target.value),
                            })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="number"
                          min={0}
                          required
                          placeholder="Stock Quantity"
                          value={editingProduct.stock}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              stock: Number(e.target.value),
                            })
                          }
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Colors (comma separated)"
                          value={colorsInput}
                          onChange={(e) => setColorsInput(e.target.value)}
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm sm:col-span-2"
                        />
                      </div>

                      <input
                        type="text"
                        placeholder="Short tagline"
                        value={editingProduct.tagline}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, tagline: e.target.value })
                        }
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                      />

                      <textarea
                        rows={2}
                        placeholder="Full description"
                        value={editingProduct.description}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            description: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-[#111111]/12 rounded-xl px-3 py-2 text-sm resize-none"
                      />

                      {/* Images Manager */}
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-[#5C5C5C]">
                          Product Images ({editingProduct.images.length}/6)
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {editingProduct.images.map((url, idx) => (
                            <div
                              key={`${url}-${idx}`}
                              className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#111111]/15 bg-white"
                            >
                              <img
                                src={url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingProduct({
                                    ...editingProduct,
                                    images: editingProduct.images.filter(
                                      (_, i) => i !== idx,
                                    ),
                                  })
                                }
                                aria-label="Remove image"
                                className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#111111]/15 text-xs font-medium cursor-pointer hover:border-[#111111]">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingImage ? 'Uploading...' : 'Upload Image File'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleUploadImageFile(file);
                              }}
                            />
                          </label>

                          <input
                            type="url"
                            placeholder="Or paste HTTPS image URL"
                            value={newImageUrl}
                            onChange={(e) => setNewImageUrl(e.target.value)}
                            className="flex-1 min-w-[180px] h-9 bg-white border border-[#111111]/12 rounded-full px-3 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newImageUrl.trim()) return;
                              setEditingProduct({
                                ...editingProduct,
                                images: [
                                  ...editingProduct.images,
                                  newImageUrl.trim(),
                                ].slice(0, 6),
                              });
                              setNewImageUrl('');
                            }}
                            className="h-9 px-3.5 rounded-full bg-[#111111] text-white text-xs"
                          >
                            Add URL
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] text-[#777777] mr-1">
                            Studio Presets:
                          </span>
                          {STUDIO_IMAGE_PRESETS.map((preset) => (
                            <button
                              key={preset.url}
                              type="button"
                              onClick={() =>
                                setEditingProduct({
                                  ...editingProduct,
                                  images: Array.from(
                                    new Set([...editingProduct.images, preset.url]),
                                  ).slice(0, 6),
                                })
                              }
                              className="px-2.5 py-1 rounded-full bg-white border border-[#111111]/12 hover:border-[#C6A66B] text-[11px] text-[#5C5C5C] hover:text-[#111111] transition-colors"
                            >
                              + {preset.label.split(' (')[0]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <label className="inline-flex items-center gap-2 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={editingProduct.featured}
                            onChange={(e) =>
                              setEditingProduct({
                                ...editingProduct,
                                featured: e.target.checked,
                              })
                            }
                          />
                          Featured on Homepage
                        </label>

                        <button
                          type="submit"
                          disabled={loading}
                          className="px-6 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[#292929]"
                        >
                          Save Watch to Firestore
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Products Table */}
                  <div className="overflow-x-auto border border-[#111111]/10 rounded-2xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8F7F3] text-[#5C5C5C] border-b border-[#111111]/10">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Watch</th>
                          <th className="py-3 px-4 font-semibold">Category</th>
                          <th className="py-3 px-4 font-semibold">Price</th>
                          <th className="py-3 px-4 font-semibold">Stock</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#111111]/8">
                        {products.map((p) => (
                          <tr key={p.id} className="hover:bg-[#FAF9F5]">
                            <td className="py-3 px-4 font-medium text-[#111111]">
                              {p.name}{' '}
                              <span className="text-[#777777] font-mono">
                                ({p.sku})
                              </span>
                            </td>
                            <td className="py-3 px-4 text-[#5C5C5C]">{p.category}</td>
                            <td className="py-3 px-4 tabular-nums font-semibold">
                              {formatPKR(p.price)}
                            </td>
                            <td className="py-3 px-4 tabular-nums">{p.stock}</td>
                            <td className="py-3 px-4 text-right space-x-2">
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                aria-label={`Edit ${p.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#111111]/15 hover:border-[#111111]"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteProductFromDb(p.id);
                                  await onProductsChanged();
                                  setStatusBanner(`Deleted ${p.name}.`);
                                }}
                                aria-label={`Delete ${p.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: ORDERS */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                    Customer Orders ({allOrders.length})
                  </h3>

                  {allOrders.length === 0 ? (
                    <p className="text-sm text-[#777777] py-8 text-center bg-[#F8F7F3] rounded-2xl">
                      No orders have been placed yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {allOrders.map((order) => (
                        <div
                          key={order.id}
                          className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs">
                              <span className="font-mono font-semibold text-[#111111]">
                                #{order.orderNumber}
                              </span>
                              <span className="mx-2 text-[#777777]">·</span>
                              <span className="text-[#5C5C5C]">{order.createdAtText}</span>
                              <span className="mx-2 text-[#777777]">·</span>
                              <span className="font-medium text-[#8E703B]">
                                {order.paymentMethod}
                              </span>
                            </div>

                            <select
                              value={order.status}
                              onChange={async (e) => {
                                const next = e.target.value as OrderStatus;
                                await updateOrderStatusInDb(order.id, next);
                                setAllOrders((prev) =>
                                  prev.map((o) =>
                                    o.id === order.id ? { ...o, status: next } : o,
                                  ),
                                );
                                setStatusBanner(
                                  `Order #${order.orderNumber} updated to ${next}.`,
                                );
                              }}
                              className="h-8 bg-white border border-[#111111]/15 rounded-full px-3 text-xs font-medium"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Shipped">Shipped</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </div>

                          <div className="text-xs text-[#5C5C5C]">
                            <strong className="text-[#111111]">
                              {order.customerName}
                            </strong>{' '}
                            · {order.phone} · {order.city} — {order.address}
                          </div>

                          <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#111111]/8 text-xs">
                            <span className="text-[#5C5C5C]">
                              {order.items
                                .map((i) => `${i.name} (${i.color}) ×${i.quantity}`)
                                .join(', ')}
                            </span>
                            <span className="font-semibold text-[#111111] tabular-nums">
                              {formatPKR(order.total)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: WEBSITE & COUPONS */}
              {activeTab === 'website' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveSiteConfig}
                    className="lg:col-span-7 p-6 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 space-y-3"
                  >
                    <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                      Storefront Content &amp; Channels
                    </h3>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                        Hero Headline
                      </label>
                      <input
                        type="text"
                        value={configDraft.heroHeadline}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            heroHeadline: e.target.value,
                          })
                        }
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                        Hero Subheading
                      </label>
                      <input
                        type="text"
                        value={configDraft.heroSubheading}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            heroSubheading: e.target.value,
                          })
                        }
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                        Top Announcement Banner
                      </label>
                      <input
                        type="text"
                        value={configDraft.announcementText}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            announcementText: e.target.value,
                          })
                        }
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                          Phone Display
                        </label>
                        <input
                          type="text"
                          value={configDraft.contactPhone}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              contactPhone: e.target.value,
                            })
                          }
                          className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                          WhatsApp Number (92...)
                        </label>
                        <input
                          type="text"
                          value={configDraft.contactWhatsApp}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              contactWhatsApp: e.target.value,
                            })
                          }
                          className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={configDraft.contactEmail}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            contactEmail: e.target.value,
                          })
                        }
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                        Payment Methods (comma separated)
                      </label>
                      <input
                        type="text"
                        value={paymentMethodsText}
                        onChange={(e) => setPaymentMethodsText(e.target.value)}
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#5C5C5C] mb-1">
                        About Description
                      </label>
                      <textarea
                        rows={2}
                        value={configDraft.aboutDescription}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            aboutDescription: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-[#111111]/12 rounded-xl px-3 py-2 text-sm resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[#292929]"
                    >
                      Save Website Settings
                    </button>
                  </form>

                  {/* Coupon Manager */}
                  <div className="lg:col-span-5 p-6 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 space-y-4">
                    <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                      Discount Coupons
                    </h3>
                    <form onSubmit={handleCreateCoupon} className="space-y-2.5">
                      <input
                        type="text"
                        placeholder="Coupon Code (e.g. LUXURY15)"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        required
                        className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm uppercase"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={1}
                          max={90}
                          placeholder="% Off"
                          value={couponPercent}
                          onChange={(e) => setCouponPercent(Number(e.target.value))}
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                        <input
                          type="number"
                          min={0}
                          placeholder="Min Order (PKR)"
                          value={couponMinOrder}
                          onChange={(e) => setCouponMinOrder(Number(e.target.value))}
                          className="h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full h-10 rounded-full bg-[#111111] text-white text-xs font-semibold"
                      >
                        Save Coupon
                      </button>
                    </form>

                    <div className="space-y-2 pt-2">
                      {coupons.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-[#111111]/8 text-xs"
                        >
                          <div>
                            <span className="font-mono font-semibold text-[#111111]">
                              {c.code}
                            </span>
                            <span className="text-[#5C5C5C] ml-2">
                              {c.discountPercent}% off (Min {formatPKR(c.minOrder)})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCouponFromDb(c.code);
                              setCoupons((prev) =>
                                prev.filter((item) => item.code !== c.code),
                              );
                            }}
                            className="text-red-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: CUSTOMERS */}
              {activeTab === 'customers' && (
                <div className="space-y-4">
                  <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                    Registered Customers ({customers.length})
                  </h3>
                  {customers.length === 0 ? (
                    <p className="text-sm text-[#777777] py-8 text-center bg-[#F8F7F3] rounded-2xl">
                      Signed-in customers who save their delivery profile appear here.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {customers.map((c) => {
                        const custOrders = allOrders.filter(
                          (o) => o.customerUid === c.uid,
                        );
                        return (
                          <div
                            key={c.uid}
                            className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 text-xs space-y-1"
                          >
                            <p className="font-semibold text-sm text-[#111111]">
                              {c.displayName || 'Customer'}
                            </p>
                            <p className="text-[#5C5C5C]">{c.email}</p>
                            <p className="text-[#5C5C5C]">
                              {c.phone || 'No phone'} · {c.city || 'No city'}
                            </p>
                            <p className="pt-1 font-medium text-[#8E703B]">
                              Orders placed: {custOrders.length}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: INQUIRIES */}
              {activeTab === 'inquiries' && (
                <div className="space-y-4">
                  <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                    Concierge Inquiries ({inquiries.length})
                  </h3>
                  {inquiries.length === 0 ? (
                    <p className="text-sm text-[#777777] py-8 text-center bg-[#F8F7F3] rounded-2xl">
                      No contact form inquiries received yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {inquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 text-xs space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-sm text-[#111111]">
                                {inq.name}
                              </span>
                              <span className="mx-2 text-[#777777]">·</span>
                              <span className="text-[#5C5C5C]">{inq.email}</span>
                              {inq.phone && (
                                <>
                                  <span className="mx-2 text-[#777777]">·</span>
                                  <span className="text-[#5C5C5C]">{inq.phone}</span>
                                </>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteContactMessageFromDb(inq.id);
                                setInquiries((prev) =>
                                  prev.filter((item) => item.id !== inq.id),
                                );
                                setStatusBanner('Inquiry dismissed.');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                          <p className="text-[#111111] leading-relaxed">
                            {inq.message}
                          </p>
                          <p className="text-[11px] text-[#777777]">
                            {inq.createdAtText}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Signed-In Customer Account View */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleSaveCustomerProfile}
                className="lg:col-span-5 p-6 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 space-y-3 h-fit"
              >
                <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                  Saved Delivery Profile
                </h3>
                <p className="text-xs text-[#5C5C5C]">{user.email}</p>
                <input
                  type="tel"
                  placeholder="Phone / WhatsApp Number"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={profileCity}
                  onChange={(e) => setProfileCity(e.target.value)}
                  className="w-full h-10 bg-white border border-[#111111]/12 rounded-xl px-3 text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="Default Delivery Address"
                  value={profileAddress}
                  onChange={(e) => setProfileAddress(e.target.value)}
                  className="w-full bg-white border border-[#111111]/12 rounded-xl px-3 py-2 text-sm resize-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-full bg-[#111111] text-white text-xs font-semibold"
                >
                  Save Profile
                </button>
              </form>

              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-serif text-2xl font-semibold text-[#111111]">
                  Your Order History ({myOrders.length})
                </h3>
                {myOrders.length === 0 ? (
                  <p className="text-sm text-[#777777] py-10 text-center bg-[#F8F7F3] rounded-2xl">
                    Orders placed while signed in appear here automatically.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {myOrders.map((order) => (
                      <div
                        key={order.id}
                        className="p-4 rounded-2xl bg-[#F8F7F3] border border-[#111111]/8 space-y-2 text-xs"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-mono font-semibold text-[#111111]">
                            #{order.orderNumber}
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-white border border-[#111111]/10 font-medium text-[#8E703B]">
                            {order.status}
                          </span>
                        </div>
                        <p className="text-[#5C5C5C]">
                          {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                        </p>
                        <div className="flex justify-between pt-1 font-semibold text-[#111111]">
                          <span>{order.paymentMethod}</span>
                          <span className="tabular-nums">{formatPKR(order.total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
