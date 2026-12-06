import {
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useEffect, useState } from 'react';
import {
  buildWhatsAppOrderLink,
  CartItem,
  CouponRecord,
  formatPKR,
  OrderRecord,
  SiteConfig,
} from '../data/store';
import { createOrderInDb, lookupCoupon } from '../lib/firestoreService';
import { WatchImage } from './WatchImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  siteConfig: SiteConfig;
  currentUid: string | null;
  onClose: () => void;
  onUpdateQuantity: (watchId: string, color: string, delta: number) => void;
  onRemoveItem: (watchId: string, color: string) => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export function CartDrawer({
  isOpen,
  items,
  siteConfig,
  currentUid,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onOrderCreated,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponMessage, setCouponMessage] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(
    siteConfig.paymentMethods[0] ?? 'Cash on Delivery',
  );

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (
      siteConfig.paymentMethods.length > 0 &&
      !siteConfig.paymentMethods.includes(paymentMethod)
    ) {
      setPaymentMethod(siteConfig.paymentMethods[0]);
    }
  }, [siteConfig.paymentMethods, paymentMethod]);

  const subtotal = items.reduce(
    (sum, item) => sum + item.watch.price * item.quantity,
    0,
  );

  const discountAmount =
    appliedCoupon && subtotal >= appliedCoupon.minOrder
      ? Math.round((subtotal * appliedCoupon.discountPercent) / 100)
      : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleApplyCoupon = async () => {
    setCouponMessage('');
    if (!couponInput.trim()) return;
    const found = await lookupCoupon(couponInput);
    if (!found || !found.active) {
      setAppliedCoupon(null);
      setCouponMessage('Coupon code not found or inactive.');
      return;
    }
    if (subtotal < found.minOrder) {
      setAppliedCoupon(null);
      setCouponMessage(
        `Requires minimum order of ${formatPKR(found.minOrder)}.`,
      );
      return;
    }
    setAppliedCoupon(found);
    setCouponMessage(`Applied ${found.code} (${found.discountPercent}% off).`);
  };

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) {
      setFormError('Your shopping bag is empty.');
      return;
    }
    if (
      customerName.trim().length < 2 ||
      phone.trim().length < 7 ||
      city.trim().length < 2 ||
      address.trim().length < 5
    ) {
      setFormError(
        'Please provide a valid full name, phone number, city, and delivery address.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = `MW-${Date.now().toString().slice(-7)}`;
      const savedOrder = await createOrderInDb({
        orderNumber,
        customerUid: currentUid,
        customerName: customerName.trim(),
        phone: phone.trim(),
        whatsapp: (whatsapp || phone).trim(),
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim(),
        paymentMethod,
        couponCode: discountAmount > 0 && appliedCoupon ? appliedCoupon.code : '',
        discountAmount,
        subtotal,
        total,
        items: items.map((item) => ({
          productId: item.watch.id,
          sku: item.watch.sku,
          name: item.watch.name,
          color: item.selectedColor,
          price: item.watch.price,
          quantity: item.quantity,
          image: item.watch.images[0] ?? '',
        })),
        status: 'Pending',
      });

      setConfirmedOrder(savedOrder);
      onOrderCreated(savedOrder);
      setCustomerName('');
      setPhone('');
      setWhatsapp('');
      setCity('');
      setAddress('');
      setNotes('');
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMessage('');
    } catch (err) {
      console.error('Order submission error:', err);
      setFormError(
        'Unable to save your order right now. Please try again or place directly via WhatsApp.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setFormError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg h-full bg-[#FFFFFF] border-l border-[#111111]/10 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#111111]/10 flex items-center justify-between">
              <div>
                <h2
                  id="cart-drawer-title"
                  className="font-serif text-2xl font-semibold text-[#111111]"
                >
                  {confirmedOrder ? 'Order Confirmation' : 'Shopping Bag'}
                </h2>
                {!confirmedOrder && (
                  <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'} · Free Nationwide Shipping
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close shopping bag"
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F8F7F3] text-[#111111] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {confirmedOrder ? (
                <div className="space-y-6">
                  <div className="p-6 bg-[#F8F7F3] border border-[#C6A66B]/40 rounded-2xl">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-6 h-6 text-[#8E703B] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-mono text-xs text-[#8E703B]">
                          Order #{confirmedOrder.orderNumber}
                        </p>
                        <h3 className="font-serif text-2xl font-semibold text-[#111111] mt-1">
                          Thank You, {confirmedOrder.customerName}
                        </h3>
                        <p className="text-xs text-[#5C5C5C] mt-1.5 leading-relaxed">
                          Your order has been saved securely ({confirmedOrder.paymentMethod}) for delivery to {confirmedOrder.city}.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#111111]/10 space-y-2 text-xs">
                      {confirmedOrder.items.map((item, idx) => (
                        <div
                          key={`${item.productId}-${idx}`}
                          className="flex justify-between text-[#111111]"
                        >
                          <span>
                            {item.name} ({item.color}) × {item.quantity}
                          </span>
                          <span className="tabular-nums font-medium">
                            {formatPKR(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}

                      {confirmedOrder.discountAmount > 0 && (
                        <div className="flex justify-between text-[#8E703B]">
                          <span>Coupon ({confirmedOrder.couponCode})</span>
                          <span className="tabular-nums">
                            -{formatPKR(confirmedOrder.discountAmount)}
                          </span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#111111]/10 flex justify-between text-sm font-semibold text-[#111111]">
                        <span>Total Payable</span>
                        <span className="tabular-nums">
                          {formatPKR(confirmedOrder.total)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <a
                      href={buildWhatsAppOrderLink(
                        siteConfig.contactWhatsApp,
                        confirmedOrder,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-12 inline-flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#292929] text-white font-medium text-sm rounded-full transition-colors"
                    >
                      <span>Send Official Invoice on WhatsApp</span>
                      <ExternalLink className="w-4 h-4 text-[#C6A66B]" />
                    </a>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="w-full h-11 border border-[#111111]/15 hover:border-[#111111] text-[#111111] text-sm font-medium rounded-full transition-colors"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <p className="font-serif text-3xl text-[#111111]">
                    Your bag is empty
                  </p>
                  <p className="text-sm text-[#777777] mt-2 max-w-xs">
                    Explore our signature white luxury collection to select a timepiece.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 px-6 py-3 bg-[#111111] hover:bg-[#292929] text-white text-sm font-medium rounded-full transition-colors"
                  >
                    Browse Timepieces
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Cart Items */}
                  <ul className="divide-y divide-[#111111]/10">
                    {items.map(({ watch, selectedColor, quantity }) => (
                      <li
                        key={`${watch.id}-${selectedColor}`}
                        className="py-4 first:pt-0 flex gap-4"
                      >
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#111111] shrink-0">
                          <WatchImage
                            src={watch.images[0] ?? ''}
                            alt={watch.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-serif text-lg font-semibold text-[#111111] truncate">
                                {watch.name}
                              </h3>
                              <p className="text-xs text-[#777777]">
                                {selectedColor} · {formatPKR(watch.price)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(watch.id, selectedColor)}
                              aria-label={`Remove ${watch.name}`}
                              className="p-1.5 text-[#777777] hover:text-[#111111] transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-[#111111]/15 rounded-full bg-[#F8F7F3]">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(watch.id, selectedColor, -1)
                                }
                                aria-label="Decrease quantity"
                                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white text-[#111111]"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs font-semibold tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(watch.id, selectedColor, 1)
                                }
                                aria-label="Increase quantity"
                                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white text-[#111111]"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-semibold text-[#111111] tabular-nums">
                              {formatPKR(watch.price * quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Coupon Box */}
                  <div className="p-4 bg-[#F8F7F3] rounded-2xl border border-[#111111]/8 space-y-2">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-[#8E703B]" aria-hidden="true" />
                      <label htmlFor="coupon-code" className="text-xs font-semibold text-[#111111]">
                        Discount Coupon
                      </label>
                      <span className="ml-auto text-[11px] text-[#777777]">
                        Try MYWATCH10
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        id="coupon-code"
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code"
                        className="flex-1 h-10 bg-white border border-[#111111]/12 rounded-full px-4 text-xs text-[#111111] focus:outline-none focus:border-[#C6A66B]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="h-10 px-4 bg-[#111111] hover:bg-[#292929] text-white text-xs font-medium rounded-full transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                    {couponMessage && (
                      <p className="text-[11px] text-[#8E703B] font-medium">
                        {couponMessage}
                      </p>
                    )}
                  </div>

                  {/* Subtotal & Total */}
                  <div className="pt-3 border-t border-[#111111]/10 space-y-2 text-sm">
                    <div className="flex justify-between text-[#5C5C5C]">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatPKR(subtotal)}</span>
                    </div>
                    {discountAmount > 0 && appliedCoupon && (
                      <div className="flex justify-between text-[#8E703B]">
                        <span>Discount ({appliedCoupon.code})</span>
                        <span className="tabular-nums">-{formatPKR(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#5C5C5C]">
                      <span>Delivery</span>
                      <span className="text-[#8E703B] font-medium">Free</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold text-[#111111] pt-1">
                      <span>Total</span>
                      <span className="tabular-nums">{formatPKR(total)}</span>
                    </div>
                  </div>

                  {/* Checkout Form */}
                  <form
                    onSubmit={handleCheckout}
                    className="pt-4 border-t border-[#111111]/10 space-y-3"
                  >
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5C5C]">
                      Delivery &amp; Payment Details
                    </h3>

                    {formError && (
                      <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                        {formError}
                      </p>
                    )}

                    <input
                      type="text"
                      placeholder="Customer Full Name *"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                      className="w-full h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="tel"
                        placeholder="Phone Number *"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="w-full h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none"
                      />
                      <input
                        type="tel"
                        placeholder="WhatsApp Number"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        className="w-full h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none"
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="City (e.g. Lahore, Karachi, Islamabad) *"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                      className="w-full h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none"
                    />

                    <textarea
                      rows={2}
                      placeholder="Complete Delivery Address *"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                      className="w-full bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 py-3 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none resize-none"
                    />

                    <input
                      type="text"
                      placeholder="Order Notes (Optional gift note or delivery timing)"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm text-[#111111] placeholder:text-[#777777] focus:outline-none"
                    />

                    <div>
                      <label
                        htmlFor="checkout-payment"
                        className="block text-xs font-medium text-[#5C5C5C] mb-1.5"
                      >
                        Payment Method
                      </label>
                      <select
                        id="checkout-payment"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full h-11 bg-[#F8F7F3] border border-[#111111]/12 focus:border-[#C6A66B] rounded-xl px-4 text-sm text-[#111111] focus:outline-none"
                      >
                        {siteConfig.paymentMethods.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-12 bg-[#111111] hover:bg-[#292929] disabled:opacity-50 text-white font-medium text-sm rounded-full transition-colors"
                    >
                      {submitting
                        ? 'Saving Order...'
                        : `Place Order · ${formatPKR(total)}`}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
