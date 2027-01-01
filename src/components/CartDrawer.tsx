import { useState, type FormEvent } from 'react';
import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatCurrency } from '../data/catalog';
import {
  ARTIST_PAYOUT_RATE,
  FIELD_LIMITS,
  type CartItem,
  type OrderRecord,
} from '../types/marketplace';
import { ArtworkImage } from './ArtworkImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemoveItem: (artworkId: string) => void;
  onUpdateQty: (artworkId: string, delta: number) => void;
  onClearBag: () => void;
  user: User | null;
  onSignIn: () => Promise<void>;
  onPlaceOrder: (details: {
    buyerName: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostal: string;
    subtotal: number;
    shippingFee: number;
    total: number;
    artistPayout: number;
  }) => Promise<OrderRecord>;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onRemoveItem,
  onUpdateQty,
  user,
  onSignIn,
  onPlaceOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [buyerName, setBuyerName] = useState(user?.displayName || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.artwork.price * item.quantity, 0);
  const shippingFee = subtotal === 0 ? 0 : subtotal >= 2500 ? 0 : 120;
  const total = subtotal + shippingFee;
  const artistPayout = Math.round(subtotal * ARTIST_PAYOUT_RATE);

  const handleClose = () => {
    setError('');
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('Please sign in with Google to record your order securely.');
      return;
    }

    const nameVal = buyerName.trim() || user.displayName || 'Collector';
    if (nameVal.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (shippingAddress.trim().length < 4 || shippingCity.trim().length < 2 || shippingPostal.trim().length < 2) {
      setError('Please complete your insured delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        buyerName: nameVal.slice(0, FIELD_LIMITS.displayName),
        shippingAddress: shippingAddress.trim().slice(0, FIELD_LIMITS.address),
        shippingCity: shippingCity.trim().slice(0, FIELD_LIMITS.city),
        shippingPostal: shippingPostal.trim().slice(0, FIELD_LIMITS.postal),
        subtotal,
        shippingFee,
        total,
        artistPayout,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
      setShippingAddress('');
      setShippingCity('');
      setShippingPostal('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Collector Bag"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E6E4DE]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 h-16 border-b border-[#E6E4DE] flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium text-[#141413]">
            {step === 'bag'
              ? 'Collector Bag'
              : step === 'checkout'
                ? 'Insured Delivery'
                : 'Order Confirmed'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="w-10 h-10 flex items-center justify-center text-[#5E5C57] hover:text-[#141413] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-6">
              <div className="w-11 h-11 bg-[#1E3A8A] text-white flex items-center justify-center mb-5">
                <Check className="w-5 h-5" />
              </div>
              <p className="font-mono text-xs text-[#5E5C57] mb-2 tabular-nums">
                {confirmedOrder.orderNumber}
              </p>
              <h3 className="font-serif text-3xl text-[#141413] mb-3">
                Thank you for supporting living artists
              </h3>
              <p className="text-sm text-[#5E5C57] leading-relaxed mb-6">
                Your acquisition is recorded in your order ledger with demo settlement. The artist
                studio receives notification to prepare museum-grade crating.
              </p>

              <dl className="border-t border-[#E6E4DE] text-sm mb-6">
                <div className="flex justify-between py-3 border-b border-[#E6E4DE]">
                  <dt className="text-[#5E5C57]">Works</dt>
                  <dd className="text-[#141413] text-right max-w-[200px]">
                    {confirmedOrder.itemTitles.join(', ')}
                  </dd>
                </div>
                <div className="flex justify-between py-3 border-b border-[#E6E4DE]">
                  <dt className="text-[#5E5C57]">Delivery</dt>
                  <dd className="text-[#141413] text-right">
                    {confirmedOrder.shippingCity}, {confirmedOrder.shippingPostal}
                  </dd>
                </div>
                <div className="flex justify-between py-3 border-b border-[#E6E4DE]">
                  <dt className="text-[#5E5C57]">Artist Payout (88%)</dt>
                  <dd className="font-mono text-[#141413] tabular-nums">
                    {formatCurrency(confirmedOrder.artistPayout)}
                  </dd>
                </div>
                <div className="flex justify-between py-3 border-b border-[#E6E4DE] font-medium">
                  <dt>Total Settled (Demo)</dt>
                  <dd className="font-mono tabular-nums">
                    {formatCurrency(confirmedOrder.total)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 px-4 bg-[#141413] text-white text-sm font-medium hover:bg-[#1E3A8A] transition-colors cursor-pointer"
              >
                Return to Gallery
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serif text-2xl text-[#141413] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#5E5C57] mb-6">
                Explore original works and numbered editions directly from independent studios.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2.5 text-sm font-medium border border-[#141413] text-[#141413] hover:bg-[#F4F3F0] transition-colors cursor-pointer"
              >
                Browse Collection
              </button>
            </div>
          ) : step === 'bag' ? (
            <div className="divide-y divide-[#E6E4DE]">
              {items.map(({ artwork, quantity }) => (
                <div key={artwork.id} className="py-5 first:pt-0 flex gap-4">
                  <div className="w-20 h-20 bg-[#F4F3F0] shrink-0 overflow-hidden">
                    <ArtworkImage
                      src={artwork.imageUrl}
                      alt={artwork.title}
                      title={artwork.title}
                      plateTheme={artwork.plateTheme}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg leading-snug text-[#141413] truncate">
                      {artwork.title}
                    </p>
                    <p className="text-xs text-[#5E5C57] mb-3">
                      {artwork.artistName} · {artwork.edition}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      {artwork.edition === 'Limited Edition' ? (
                        <div className="inline-flex items-center border border-[#E6E4DE]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(artwork.id, -1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F4F3F0] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(artwork.id, 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F4F3F0] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#5E5C57]">Unique work (1/1)</span>
                      )}
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-[#141413] tabular-nums">
                          {formatCurrency(artwork.price * quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(artwork.id)}
                          aria-label={`Remove ${artwork.title}`}
                          className="text-[#5E5C57] hover:text-[#9A3412] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {!user && (
                <div className="border border-[#E6E4DE] bg-[#F4F3F0] p-4 mb-2">
                  <p className="text-xs text-[#141413] mb-3 leading-relaxed">
                    Sign in to save your receipt and track insured crating status across devices.
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
                  >
                    Sign In with Google
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                  Collector Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.displayName}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder={user?.displayName || 'Your full name'}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.address}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="42 Gallery Lane, Apt 4B"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">City</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.city}
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="Chennai"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.postal}
                    value={shippingPostal}
                    onChange={(e) => setShippingPostal(e.target.value)}
                    placeholder="600004"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none font-mono"
                  />
                </div>
              </div>

              <p className="text-xs text-[#5E5C57] border-t border-[#E6E4DE] pt-4 leading-relaxed">
                Payment uses demo order settlement so no real card is charged. Complimentary insured
                gallery crating applies to acquisitions of $2,500 or more.
              </p>

              {error && <p className="text-xs text-[#9A3412] font-medium">{error}</p>}
            </form>
          )}
        </div>

        {items.length > 0 && step !== 'confirmed' && (
          <div className="border-t border-[#E6E4DE] px-6 py-5 bg-white">
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between text-[#5E5C57]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5E5C57]">
                <span>Insured Crating & Shipping</span>
                <span className="font-mono tabular-nums">
                  {shippingFee === 0 ? 'Complimentary' : formatCurrency(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-[#5E5C57] text-xs">
                <span>Artist Payout (88%)</span>
                <span className="font-mono tabular-nums">{formatCurrency(artistPayout)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E6E4DE] font-medium text-[#141413]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatCurrency(total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => {
                  if (!buyerName && user?.displayName) setBuyerName(user.displayName);
                  setStep('checkout');
                }}
                className="w-full py-3 px-4 bg-[#1E3A8A] text-white text-sm font-medium hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 border border-[#E6E4DE] text-sm font-medium text-[#141413] hover:bg-[#F4F3F0] transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !user}
                  className="flex-1 py-3 px-4 bg-[#1E3A8A] text-white text-sm font-medium hover:bg-[#172E6E] disabled:bg-[#E6E4DE] disabled:text-[#5E5C57] transition-colors cursor-pointer"
                >
                  {submitting ? 'Confirming...' : 'Place Demo Order'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
