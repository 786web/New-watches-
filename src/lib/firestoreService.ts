import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ContactMessageRecord,
  CouponRecord,
  CustomerProfile,
  DEFAULT_SITE_CONFIG,
  DEFAULT_WATCHES,
  resolveWatchImage,
  OrderRecord,
  OrderStatus,
  ReviewRecord,
  SiteConfig,
  WatchProduct,
} from '../data/store';
import {
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from './firebase';

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('en-PK', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  return new Date().toLocaleString('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export async function fetchProducts(): Promise<WatchProduct[]> {
  try {
    const q = query(collection(db, 'products'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        sku: String(data.sku ?? ''),
        name: String(data.name ?? ''),
        collection: String(data.collection ?? 'Signature Collection'),
        category: data.category ?? 'Luxury Watches',
        audience: data.audience ?? 'Unisex',
        price: Number(data.price ?? 0),
        compareAtPrice: Number(data.compareAtPrice ?? data.price ?? 0),
        discountPercent: Number(data.discountPercent ?? 0),
        stock: Number(data.stock ?? 0),
        featured: Boolean(data.featured),
        tagline: String(data.tagline ?? ''),
        description: String(data.description ?? ''),
        images: Array.isArray(data.images) ? data.images.map((image) => resolveWatchImage(String(image))) : [],
        colors: Array.isArray(data.colors) ? data.colors.map(String) : ['Standard'],
        specs: {
          caseDiameter: String(data.specs?.caseDiameter ?? '40 mm'),
          caseMaterial: String(data.specs?.caseMaterial ?? '316L Stainless Steel'),
          movement: String(data.specs?.movement ?? 'Precision Quartz'),
          crystal: String(data.specs?.crystal ?? 'Sapphire Coated'),
          waterResistance: String(data.specs?.waterResistance ?? '5 ATM'),
          strap: String(data.specs?.strap ?? 'Steel / Leather'),
        },
        rating: Number(data.rating ?? 5),
        reviewCount: Number(data.reviewCount ?? 0),
      };
    });
  } catch (error) {
    console.warn('Products read fallback triggered:', error);
    return [];
  }
}

export async function saveProductToDb(product: WatchProduct): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), {
      sku: product.sku,
      name: product.name,
      collection: product.collection,
      category: product.category,
      audience: product.audience,
      price: Number(product.price),
      compareAtPrice: Math.max(Number(product.compareAtPrice), Number(product.price)),
      discountPercent: Number(product.discountPercent),
      stock: Number(product.stock),
      featured: Boolean(product.featured),
      tagline: product.tagline,
      description: product.description,
      images: product.images.slice(0, 6),
      colors: product.colors.slice(0, 8),
      specs: product.specs,
      rating: Number(product.rating),
      reviewCount: Number(product.reviewCount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductFromDb(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultCatalogAsAdmin(): Promise<void> {
  for (const watch of DEFAULT_WATCHES) {
    await saveProductToDb(watch);
  }
  await saveSiteConfigToDb(DEFAULT_SITE_CONFIG);
  await saveCouponToDb({
    id: 'MYWATCH10',
    code: 'MYWATCH10',
    discountPercent: 10,
    active: true,
    minOrder: 5000,
  });
}

export async function fetchSiteConfig(): Promise<SiteConfig> {
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'storefront'));
    if (!snap.exists()) {
      return DEFAULT_SITE_CONFIG;
    }
    const data = snap.data();
    return {
      heroHeadline: String(data.heroHeadline ?? DEFAULT_SITE_CONFIG.heroHeadline),
      heroSubheading: String(
        data.heroSubheading ?? DEFAULT_SITE_CONFIG.heroSubheading,
      ),
      announcementText: String(
        data.announcementText ?? DEFAULT_SITE_CONFIG.announcementText,
      ),
      bannerImageUrl: resolveWatchImage(String(
        data.bannerImageUrl ?? DEFAULT_SITE_CONFIG.bannerImageUrl,
      )),
      logoUrl: String(data.logoUrl ?? ''),
      contactPhone: String(data.contactPhone ?? DEFAULT_SITE_CONFIG.contactPhone),
      contactWhatsApp: String(
        data.contactWhatsApp ?? DEFAULT_SITE_CONFIG.contactWhatsApp,
      ),
      contactEmail: String(data.contactEmail ?? DEFAULT_SITE_CONFIG.contactEmail),
      aboutHeading: String(data.aboutHeading ?? DEFAULT_SITE_CONFIG.aboutHeading),
      aboutDescription: String(
        data.aboutDescription ?? DEFAULT_SITE_CONFIG.aboutDescription,
      ),
      paymentMethods: Array.isArray(data.paymentMethods)
        ? data.paymentMethods.map(String)
        : DEFAULT_SITE_CONFIG.paymentMethods,
    };
  } catch (error) {
    console.warn('Site config read fallback:', error);
    return DEFAULT_SITE_CONFIG;
  }
}

export async function saveSiteConfigToDb(config: SiteConfig): Promise<void> {
  const path = 'siteConfig/storefront';
  try {
    await setDoc(doc(db, 'siteConfig', 'storefront'), {
      ...config,
      paymentMethods: config.paymentMethods.slice(0, 8),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createOrderInDb(
  order: Omit<OrderRecord, 'id' | 'createdAtText'>,
): Promise<OrderRecord> {
  const orderId = order.orderNumber;
  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderNumber: order.orderNumber,
      customerUid: order.customerUid,
      customerName: order.customerName,
      phone: order.phone,
      whatsapp: order.whatsapp,
      city: order.city,
      address: order.address,
      notes: order.notes,
      paymentMethod: order.paymentMethod,
      couponCode: order.couponCode,
      discountAmount: Number(order.discountAmount),
      subtotal: Number(order.subtotal),
      total: Number(order.total),
      items: order.items.slice(0, 20),
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      ...order,
      id: orderId,
      status: 'Pending',
      createdAtText: new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllOrdersAsAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapOrderDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCustomerOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, 'orders'),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapOrderDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function mapOrderDoc(id: string, data: Record<string, unknown>): OrderRecord {
  return {
    id,
    orderNumber: String(data.orderNumber ?? id),
    customerUid: data.customerUid ? String(data.customerUid) : null,
    customerName: String(data.customerName ?? ''),
    phone: String(data.phone ?? ''),
    whatsapp: String(data.whatsapp ?? ''),
    city: String(data.city ?? ''),
    address: String(data.address ?? ''),
    notes: String(data.notes ?? ''),
    paymentMethod: String(data.paymentMethod ?? 'Cash on Delivery'),
    couponCode: String(data.couponCode ?? ''),
    discountAmount: Number(data.discountAmount ?? 0),
    subtotal: Number(data.subtotal ?? 0),
    total: Number(data.total ?? 0),
    items: Array.isArray(data.items)
      ? (data.items as OrderRecord['items'])
      : [],
    status: (data.status as OrderStatus) ?? 'Pending',
    createdAtText: formatTimestamp(data.createdAt),
  };
}

export async function updateOrderStatusInDb(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertCustomerProfile(
  profile: Omit<CustomerProfile, 'createdAtText'>,
): Promise<void> {
  const path = `customers/${profile.uid}`;
  try {
    const refDoc = doc(db, 'customers', profile.uid);
    const existingSnap = await getDoc(refDoc);
    if (existingSnap.exists()) {
      await updateDoc(refDoc, {
        displayName: profile.displayName,
        email: profile.email,
        phone: profile.phone,
        city: profile.city,
        address: profile.address,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(refDoc, {
        uid: profile.uid,
        displayName: profile.displayName,
        email: profile.email,
        phone: profile.phone,
        city: profile.city,
        address: profile.address,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCustomerProfile(
  uid: string,
): Promise<CustomerProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'customers', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? snap.id),
      displayName: String(data.displayName ?? ''),
      email: String(data.email ?? ''),
      phone: String(data.phone ?? ''),
      city: String(data.city ?? ''),
      address: String(data.address ?? ''),
      createdAtText: formatTimestamp(data.createdAt),
    };
  } catch (error) {
    console.warn('Customer profile read fallback:', error);
    return null;
  }
}

export async function fetchAllCustomersAsAdmin(): Promise<CustomerProfile[]> {
  const path = 'customers';
  try {
    const q = query(collection(db, 'customers'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        displayName: String(data.displayName ?? ''),
        email: String(data.email ?? ''),
        phone: String(data.phone ?? ''),
        city: String(data.city ?? ''),
        address: String(data.address ?? ''),
        createdAtText: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function lookupCoupon(code: string): Promise<CouponRecord | null> {
  const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!cleanCode) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', cleanCode));
    if (!snap.exists()) {
      if (cleanCode === 'MYWATCH10') {
        return {
          id: 'MYWATCH10',
          code: 'MYWATCH10',
          discountPercent: 10,
          active: true,
          minOrder: 5000,
        };
      }
      return null;
    }
    const data = snap.data();
    return {
      id: snap.id,
      code: String(data.code ?? snap.id),
      discountPercent: Number(data.discountPercent ?? 0),
      active: Boolean(data.active),
      minOrder: Number(data.minOrder ?? 0),
    };
  } catch (error) {
    console.warn('Coupon lookup error:', error);
    return null;
  }
}

export async function fetchAllCouponsAsAdmin(): Promise<CouponRecord[]> {
  const path = 'coupons';
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code ?? d.id),
        discountPercent: Number(data.discountPercent ?? 0),
        active: Boolean(data.active),
        minOrder: Number(data.minOrder ?? 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCouponToDb(coupon: CouponRecord): Promise<void> {
  const cleanCode = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const path = `coupons/${cleanCode}`;
  try {
    await setDoc(doc(db, 'coupons', cleanCode), {
      code: cleanCode,
      discountPercent: Number(coupon.discountPercent),
      active: Boolean(coupon.active),
      minOrder: Number(coupon.minOrder),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCouponFromDb(code: string): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchReviews(): Promise<ReviewRecord[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId ?? ''),
        productName: String(data.productName ?? ''),
        authorUid: String(data.authorUid ?? ''),
        authorName: String(data.authorName ?? ''),
        rating: Number(data.rating ?? 5),
        comment: String(data.comment ?? ''),
        createdAtText: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    console.warn('Reviews fetch fallback:', error);
    return [];
  }
}

export async function createReviewInDb(
  review: Omit<ReviewRecord, 'id' | 'createdAtText'>,
): Promise<ReviewRecord> {
  const reviewId = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      ...review,
      rating: Number(review.rating),
      createdAt: serverTimestamp(),
    });
    return {
      ...review,
      id: reviewId,
      createdAtText: new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitContactMessageInDb(payload: {
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<void> {
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `contactMessages/${msgId}`;
  try {
    await setDoc(doc(db, 'contactMessages', msgId), {
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      message: payload.message.trim(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllContactMessagesAsAdmin(): Promise<
  ContactMessageRecord[]
> {
  const path = 'contactMessages';
  try {
    const q = query(
      collection(db, 'contactMessages'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        email: String(data.email ?? ''),
        phone: String(data.phone ?? ''),
        message: String(data.message ?? ''),
        createdAtText: formatTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteContactMessageFromDb(msgId: string): Promise<void> {
  const path = `contactMessages/${msgId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', msgId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadProductImageFile(file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `products/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
