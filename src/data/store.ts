import heroClassicChronograph from '../assets/images/hero_classic_chronograph_1796551163939.jpg';
import watchExecutiveLeather from '../assets/images/watch_executive_leather_1796551164696.jpg';
import watchMidnightBlackSteel from '../assets/images/watch_midnight_black_steel_1796551162853.jpg';
import watchMinimalWhiteDial from '../assets/images/watch_minimal_white_dial_1796551164024.jpg';
import watchRoseGoldClassic from '../assets/images/watch_rose_gold_classic_1796551163704.jpg';
import watchSportBlackEdition from '../assets/images/watch_sport_black_edition_1796551164393.jpg';

export type WatchCategoryName =
  | 'All'
  | "Men's Watches"
  | "Women's Watches"
  | 'Luxury Watches'
  | 'Classic Watches'
  | 'Modern Watches'
  | 'Premium Collection';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface WatchSpecs {
  caseDiameter: string;
  caseMaterial: string;
  movement: string;
  crystal: string;
  waterResistance: string;
  strap: string;
}

export interface WatchProduct {
  id: string;
  sku: string;
  name: string;
  collection: string;
  category: Exclude<WatchCategoryName, 'All'>;
  audience: "Men's" | "Women's" | 'Unisex';
  price: number;
  compareAtPrice: number;
  discountPercent: number;
  stock: number;
  featured: boolean;
  tagline: string;
  description: string;
  images: string[];
  colors: string[];
  specs: WatchSpecs;
  rating: number;
  reviewCount: number;
}

export interface CartItem {
  watch: WatchProduct;
  selectedColor: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  color: string;
  price: number;
  quantity: number;
  image: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerUid: string | null;
  customerName: string;
  phone: string;
  whatsapp: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: string;
  couponCode: string;
  discountAmount: number;
  subtotal: number;
  total: number;
  items: OrderItem[];
  status: OrderStatus;
  createdAtText: string;
}

export interface CustomerProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  createdAtText: string;
}

export interface SiteConfig {
  heroHeadline: string;
  heroSubheading: string;
  announcementText: string;
  bannerImageUrl: string;
  logoUrl: string;
  contactPhone: string;
  contactWhatsApp: string;
  contactEmail: string;
  aboutHeading: string;
  aboutDescription: string;
  paymentMethods: string[];
}

export interface CouponRecord {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  minOrder: number;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  productName: string;
  authorUid: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAtText: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAtText: string;
}


const LOCAL_WATCH_IMAGES: Record<string, string> = {
  'hero_classic_chronograph_1796551163939.jpg': heroClassicChronograph,
  'watch_executive_leather_1796551164696.jpg': watchExecutiveLeather,
  'watch_midnight_black_steel_1796551162853.jpg': watchMidnightBlackSteel,
  'watch_minimal_white_dial_1796551164024.jpg': watchMinimalWhiteDial,
  'watch_rose_gold_classic_1796551163704.jpg': watchRoseGoldClassic,
  'watch_sport_black_edition_1796551164393.jpg': watchSportBlackEdition,
};

export function resolveWatchImage(value: string): string {
  const normalized = String(value || '').trim();
  const filename = normalized.split('/').pop() || '';
  return LOCAL_WATCH_IMAGES[filename] || normalized;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  heroHeadline: 'TIMELESS ELEGANCE. UNMATCHED STYLE.',
  heroSubheading:
    'Discover the art of luxury with our exclusive collection of premium watches.',
  announcementText:
    'Free Express Delivery Across Pakistan · Cash on Delivery Available · Concierge 0341 7497785',
  bannerImageUrl: heroClassicChronograph,
  logoUrl: '',
  contactPhone: '0341 7497785',
  contactWhatsApp: '923417497785',
  contactEmail: 'mywatch@gmail.com',
  aboutHeading: 'ABOUT MY WATCH',
  aboutDescription:
    'MY WATCH brings together timeless design, modern craftsmanship, and exceptional style. Discover watches that make every moment memorable.',
  paymentMethods: ['Cash on Delivery', 'Bank Transfer'],
};

export const CATEGORY_CARDS: {
  id: Exclude<WatchCategoryName, 'All'>;
  title: string;
  subtitle: string;
  image: string;
}[] = [
  {
    id: "Men's Watches",
    title: "Men's Watches",
    subtitle: 'Architectural Steel & Chronograph',
    image: watchExecutiveLeather,
  },
  {
    id: "Women's Watches",
    title: "Women's Watches",
    subtitle: 'Slim Bauhaus & Champagne Gold',
    image: watchMinimalWhiteDial,
  },
  {
    id: 'Luxury Watches',
    title: 'Luxury Watches',
    subtitle: '18K Rose Gold & Heritage Craft',
    image: watchRoseGoldClassic,
  },
  {
    id: 'Classic Watches',
    title: 'Classic Watches',
    subtitle: 'Enduring Dress Proportions',
    image: heroClassicChronograph,
  },
  {
    id: 'Modern Watches',
    title: 'Modern Watches',
    subtitle: 'Matte Obsidian & Integrated Links',
    image: watchMidnightBlackSteel,
  },
  {
    id: 'Premium Collection',
    title: 'Premium Collection',
    subtitle: 'Ceramic Tachymeter & Sport Editions',
    image: watchSportBlackEdition,
  },
];

export const DEFAULT_WATCHES: WatchProduct[] = [
  {
    id: 'classic-chronograph',
    sku: 'MW-CHR-01',
    name: 'Classic Chronograph',
    collection: 'Signature Collection',
    category: 'Classic Watches',
    audience: "Men's",
    price: 8499,
    compareAtPrice: 11499,
    discountPercent: 26,
    stock: 14,
    featured: true,
    tagline:
      'Brushed stainless steel and champagne gold with precision triple sub-dials.',
    description:
      'Engineered for poised presence from executive meetings to evening occasions. Features a deep obsidian dial, luminous gold baton indices, sapphire-coated crystal, and solid dual-finish links.',
    images: [
      heroClassicChronograph,
      watchSportBlackEdition,
      watchExecutiveLeather,
    ],
    colors: ['Champagne Gold & Steel', 'Obsidian Steel'],
    specs: {
      caseDiameter: '42 mm',
      caseMaterial: '316L Brushed Stainless Steel & Gold PVD',
      movement: 'Precision Japan Quartz Chronograph',
      crystal: 'Scratch-Resistant Sapphire Coated',
      waterResistance: '5 ATM (50m)',
      strap: 'Two-Tone Solid Link Steel Bracelet',
    },
    rating: 4.9,
    reviewCount: 125,
  },
  {
    id: 'midnight-black-steel',
    sku: 'MW-STL-02',
    name: 'Midnight Black Steel',
    collection: 'Obsidian Series',
    category: 'Modern Watches',
    audience: "Men's",
    price: 9999,
    compareAtPrice: 12499,
    discountPercent: 20,
    stock: 9,
    featured: true,
    tagline:
      'Matte midnight black brushed steel silhouette with warm champagne gold hands.',
    description:
      'An integrated matte-black case paired with high-contrast champagne gold markers for effortless legibility. Balanced wrist weight with a concealed deployment clasp.',
    images: [
      watchMidnightBlackSteel,
      watchSportBlackEdition,
      heroClassicChronograph,
    ],
    colors: ['Matte Midnight Black', 'Brushed Graphite'],
    specs: {
      caseDiameter: '41 mm',
      caseMaterial: 'PVD Matte Black 316L Stainless Steel',
      movement: 'High-Torque Japanese Quartz Three-Hand',
      crystal: 'Anti-Reflective Mineral Sapphire',
      waterResistance: '5 ATM (50m)',
      strap: 'Integrated Matte Black Steel Bracelet',
    },
    rating: 4.9,
    reviewCount: 98,
  },
  {
    id: 'rose-gold-classic',
    sku: 'MW-DRS-03',
    name: 'Rose Gold Classic',
    collection: 'Heritage Dress',
    category: 'Luxury Watches',
    audience: "Women's",
    price: 10999,
    compareAtPrice: 13999,
    discountPercent: 21,
    stock: 6,
    featured: true,
    tagline:
      '18K rose-gold tone dress case with ivory sunray dial and cognac stitched leather.',
    description:
      'Timeless dress proportions featuring sculpted lugs, applied Roman numerals, and a clean three-o’clock date window paired with supple cognac calfskin leather.',
    images: [
      watchRoseGoldClassic,
      watchMinimalWhiteDial,
      watchExecutiveLeather,
    ],
    colors: ['18K Rose Gold & Cognac', 'Ivory & Espresso'],
    specs: {
      caseDiameter: '39 mm',
      caseMaterial: '18K Rose Gold Ion-Plated 316L Steel',
      movement: 'Calibrated Sweep Quartz with Date',
      crystal: 'Domed Sapphire-Coated Glass',
      waterResistance: '3 ATM (30m)',
      strap: 'Cognac Alligator-Grain Calfskin Leather',
    },
    rating: 5.0,
    reviewCount: 84,
  },
  {
    id: 'executive-leather',
    sku: 'MW-EXC-04',
    name: 'Executive Leather',
    collection: 'Executive Line',
    category: "Men's Watches",
    audience: "Men's",
    price: 7499,
    compareAtPrice: 9499,
    discountPercent: 21,
    stock: 12,
    featured: true,
    tagline:
      'Sunburst anthracite dial framed by a polished champagne bezel and espresso leather.',
    description:
      'Refined everyday tailoring for the wrist. The sunburst charcoal dial shifts gracefully in natural daylight, anchored by a signature 12 o’clock Roman marker.',
    images: [
      watchExecutiveLeather,
      watchRoseGoldClassic,
      heroClassicChronograph,
    ],
    colors: ['Espresso Leather', 'Slate & Gold'],
    specs: {
      caseDiameter: '40 mm',
      caseMaterial: 'Polished 316L Steel with Gold Bezel',
      movement: 'Precision Date Quartz Caliber',
      crystal: 'Hardened Mineral Sapphire',
      waterResistance: '3 ATM (30m)',
      strap: 'Espresso Brown Hand-Stitched Leather',
    },
    rating: 4.8,
    reviewCount: 72,
  },
  {
    id: 'minimal-white-dial',
    sku: 'MW-MIN-05',
    name: 'Minimal White Dial',
    collection: 'Minimalist Series',
    category: "Women's Watches",
    audience: "Women's",
    price: 6999,
    compareAtPrice: 8999,
    discountPercent: 22,
    stock: 18,
    featured: true,
    tagline:
      'Ultra-slim Bauhaus profile with pearl white dial and champagne gold bezel.',
    description:
      'Distilled to pure horological balance. At just 7.4mm thin, the Minimal White Dial glides effortlessly beneath tailored cuffs and formal sleeves alike.',
    images: [
      watchMinimalWhiteDial,
      watchRoseGoldClassic,
      watchExecutiveLeather,
    ],
    colors: ['Pearl White & Black Strap', 'Champagne & Ivory'],
    specs: {
      caseDiameter: '38 mm',
      caseMaterial: 'Brushed Champagne Gold 316L Steel',
      movement: 'Ultra-Thin Swiss-Spec Quartz',
      crystal: 'Flat Sapphire-Coated Crystal',
      waterResistance: '3 ATM (30m)',
      strap: 'Matte Black Italian Calfskin Leather',
    },
    rating: 4.9,
    reviewCount: 64,
  },
  {
    id: 'sport-black-edition',
    sku: 'MW-SPT-06',
    name: 'Sport Black Edition',
    collection: 'Tachymeter Sport',
    category: 'Premium Collection',
    audience: 'Unisex',
    price: 8999,
    compareAtPrice: 10999,
    discountPercent: 18,
    stock: 8,
    featured: true,
    tagline:
      'Stealth ceramic tachymeter bezel with luminous gold markers and sculpted FKM strap.',
    description:
      'Designed for dynamic pace and weekend endurance. Equipped with an engraved tachymeter scale, triple chronograph registers, and contoured sweat-resistant strap.',
    images: [
      watchSportBlackEdition,
      watchMidnightBlackSteel,
      heroClassicChronograph,
    ],
    colors: ['Ceramic Black & Gold', 'Stealth Matte'],
    specs: {
      caseDiameter: '43 mm',
      caseMaterial: 'DLC Black Steel & Ceramic Tachymeter Bezel',
      movement: 'Chronograph Quartz with 1/10s Sub-Dial',
      crystal: 'Anti-Scratch Sapphire Coated',
      waterResistance: '10 ATM (100m)',
      strap: 'Sculpted Black FKM Fluoroelastomer',
    },
    rating: 4.8,
    reviewCount: 51,
  },
];

export const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Classic Chronograph (Gold & Steel)',
    url: heroClassicChronograph,
  },
  {
    label: 'Midnight Black Steel',
    url: watchMidnightBlackSteel,
  },
  {
    label: 'Rose Gold Classic',
    url: watchRoseGoldClassic,
  },
  {
    label: 'Executive Leather',
    url: watchExecutiveLeather,
  },
  {
    label: 'Minimal White Dial',
    url: watchMinimalWhiteDial,
  },
  {
    label: 'Sport Black Edition',
    url: watchSportBlackEdition,
  },
];

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(Number(amount) || 0).toLocaleString('en-PK')}`;
}

export function buildWhatsAppOrderLink(
  whatsappNumber: string,
  order: OrderRecord,
): string {
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, '') || '923417497785';
  const itemLines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (${item.color}) × ${item.quantity} — ${formatPKR(
        item.price * item.quantity,
      )}`,
  );
  const message = [
    `*MY WATCH — OFFICIAL ORDER INVOICE*`,
    `Order ID: #${order.orderNumber}`,
    `Payment Method: ${order.paymentMethod}`,
    `------------------------------`,
    `*Customer Details*`,
    `Name: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `WhatsApp: ${order.whatsapp || order.phone}`,
    `City: ${order.city}`,
    `Address: ${order.address}`,
    order.notes ? `Notes: ${order.notes}` : '',
    `------------------------------`,
    `*Timepieces Ordered*`,
    ...itemLines,
    `------------------------------`,
    `Subtotal: ${formatPKR(order.subtotal)}`,
    order.discountAmount > 0
      ? `Coupon (${order.couponCode}): -${formatPKR(order.discountAmount)}`
      : '',
    `Delivery: FREE`,
    `*Total Payable: ${formatPKR(order.total)}*`,
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildQuickWhatsAppWatchLink(
  whatsappNumber: string,
  watch: WatchProduct,
  color?: string,
  quantity = 1,
): string {
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, '') || '923417497785';
  const selectedColor = color || watch.colors[0] || 'Standard';
  const message = [
    `*MY WATCH — DIRECT ORDER INQUIRY*`,
    `Watch: ${watch.name} (${watch.sku})`,
    `Finish: ${selectedColor}`,
    `Quantity: ${quantity}`,
    `Unit Price: ${formatPKR(watch.price)}`,
    `Total: ${formatPKR(watch.price * quantity)}`,
    ``,
    `Please confirm availability and delivery details.`,
  ].join('\n');

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
