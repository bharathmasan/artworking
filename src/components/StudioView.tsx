import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { GALLERY_MEDIA_PRESETS, formatCurrency } from '../data/catalog';
import {
  ARTIST_PAYOUT_RATE,
  FIELD_LIMITS,
  MEDIUMS,
  type ArtMedium,
  type Artwork,
  type ArtworkStatus,
  type EditionType,
  type OrderRecord,
  type OrderStatus,
  type UserProfile,
} from '../types/marketplace';
import { ArtworkImage } from './ArtworkImage';

interface StudioViewProps {
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  myListings: Artwork[];
  orders: OrderRecord[];
  onSaveProfile: (updates: {
    displayName: string;
    role: 'collector' | 'artist';
    studioName: string;
    location: string;
    bio: string;
  }) => Promise<void>;
  onPublishArtwork: (payload: {
    title: string;
    artistName: string;
    artistLocation: string;
    medium: ArtMedium;
    dimensions: string;
    year: string;
    edition: EditionType;
    price: number;
    description: string;
    provenance: string;
    imageUrl: string;
    plateTheme: string;
  }) => Promise<void>;
  onUpdateArtworkStatus: (artwork: Artwork, status: ArtworkStatus) => Promise<void>;
  onDeleteArtwork: (artwork: Artwork) => Promise<void>;
  onAdvanceOrder: (order: OrderRecord, nextStatus: OrderStatus) => Promise<void>;
}

const NEXT_ORDER_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  confirmed: 'crated',
  crated: 'shipped',
  shipped: 'delivered',
};

export function StudioView({
  user,
  profile,
  onSignIn,
  onSignOut,
  myListings,
  orders,
  onSaveProfile,
  onPublishArtwork,
  onUpdateArtworkStatus,
  onDeleteArtwork,
  onAdvanceOrder,
}: StudioViewProps) {
  const [title, setTitle] = useState('');
  const [medium, setMedium] = useState<ArtMedium>('Painting');
  const [dimensions, setDimensions] = useState('90 × 70 cm');
  const [year, setYear] = useState('2026');
  const [edition, setEdition] = useState<EditionType>('Original 1/1');
  const [price, setPrice] = useState('1400');
  const [description, setDescription] = useState('');
  const [presetId, setPresetId] = useState<string>(GALLERY_MEDIA_PRESETS[0].id);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [studioName, setStudioName] = useState(profile?.studioName || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setStudioName(profile?.studioName || '');
    setLocation(profile?.location || '');
  }, [profile?.studioName, profile?.location]);

  if (!user) {
    return (
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-xl border border-[#E6E4DE] p-8 sm:p-12">
          <p className="font-mono text-xs tracking-wider uppercase text-[#5E5C57] mb-3">
            Artist Studio & Account
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#141413] leading-tight mb-4">
            Publish works, manage inventory, and fulfill collector orders.
          </h1>
          <p className="text-sm text-[#5E5C57] leading-relaxed mb-8">
            Sign in with Google to open your UYIRPPU studio workspace. Sellers retain 88% of every
            artwork sale and track insured crating milestones alongside buyers.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </section>
    );
  }

  const totalSales = orders
    .filter((o) => o.sellerIds.includes(user.uid))
    .reduce((sum, o) => sum + o.subtotal, 0);
  const estPayout = Math.round(totalSales * ARTIST_PAYOUT_RATE);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 1000000) {
      setNotice({ type: 'err', text: 'Enter a valid price between $1 and $1,000,000.' });
      return;
    }

    const preset =
      GALLERY_MEDIA_PRESETS.find((p) => p.id === presetId) || GALLERY_MEDIA_PRESETS[0];

    setPublishing(true);
    try {
      await onPublishArtwork({
        title: title.trim().slice(0, FIELD_LIMITS.title),
        artistName: (profile?.displayName || user.displayName || 'Independent Artist').slice(
          0,
          FIELD_LIMITS.displayName
        ),
        artistLocation: (profile?.location || location || 'Studio Direct').slice(
          0,
          FIELD_LIMITS.location
        ),
        medium,
        dimensions: dimensions.trim().slice(0, FIELD_LIMITS.dimensions),
        year: year.trim().slice(0, 10) || '2026',
        edition,
        price: numericPrice,
        description: description.trim().slice(0, FIELD_LIMITS.description),
        provenance: 'Signed by artist. Certificate of authenticity issued on dispatch.',
        imageUrl: preset.imageUrl,
        plateTheme: preset.plateTheme,
      });
      setTitle('');
      setDescription('');
      setNotice({
        type: 'ok',
        text: 'Artwork published live to the UYIRPPU gallery catalog.',
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to publish artwork.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onSaveProfile({
        displayName: profile?.displayName || user.displayName || 'Artist',
        role: 'artist',
        studioName: studioName.trim().slice(0, FIELD_LIMITS.studioName),
        location: location.trim().slice(0, FIELD_LIMITS.location),
        bio: profile?.bio || '',
      });
      setNotice({ type: 'ok', text: 'Studio details saved.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save studio details.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <section className="max-w-[1360px] mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E4DE] pb-6">
        <div>
          <p className="font-mono text-xs tracking-wider uppercase text-[#5E5C57] mb-2">
            Seller Studio & Account
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#141413]">
            {profile?.studioName || user.displayName || 'Your Studio'}
          </h1>
          <p className="text-sm text-[#5E5C57] mt-1">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E6E4DE] text-[#141413] hover:bg-[#F4F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[#E6E4DE] divide-y lg:divide-y-0 lg:divide-x divide-[#E6E4DE]">
        <div className="py-5 pr-4 lg:pr-6">
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
            {myListings.length}
          </p>
          <p className="text-xs text-[#5E5C57] mt-1">Published studio listings</p>
        </div>
        <div className="py-5 pl-4 lg:px-6">
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
            {orders.length}
          </p>
          <p className="text-xs text-[#5E5C57] mt-1">Orders in ledger</p>
        </div>
        <div className="py-5 pr-4 lg:px-6">
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
            {formatCurrency(totalSales)}
          </p>
          <p className="text-xs text-[#5E5C57] mt-1">Gross studio sales</p>
        </div>
        <div className="py-5 pl-4 lg:pl-6">
          <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums">
            {formatCurrency(estPayout)}
          </p>
          <p className="text-xs text-[#5E5C57] mt-1">Net artist payout (88%)</p>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 text-xs font-medium border ${
            notice.type === 'ok'
              ? 'border-[#14532D]/30 bg-[#14532D]/5 text-[#14532D]'
              : 'border-[#9A3412]/30 bg-[#9A3412]/5 text-[#9A3412]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Publish New Work Form */}
        <div className="lg:col-span-5 space-y-8">
          <form onSubmit={handlePublish} className="border border-[#E6E4DE] p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-[#141413]">Publish New Work</h2>

            <div>
              <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">Title</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={FIELD_LIMITS.title}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Evening Study in Ultramarine"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">Medium</label>
                <select
                  value={medium}
                  onChange={(e) => setMedium(e.target.value as ArtMedium)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] bg-white focus:border-[#1E3A8A] focus:outline-none"
                >
                  {MEDIUMS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">Edition</label>
                <select
                  value={edition}
                  onChange={(e) => setEdition(e.target.value as EditionType)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] bg-white focus:border-[#1E3A8A] focus:outline-none"
                >
                  <option value="Original 1/1">Original 1/1</option>
                  <option value="Limited Edition">Limited Edition</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                  Price (USD)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={1000000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-[#E6E4DE] font-mono tabular-nums focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                  Dimensions
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.dimensions}
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-[#E6E4DE] font-mono focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">Year</label>
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-[#E6E4DE] font-mono focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                Gallery Plate Presentation
              </label>
              <select
                value={presetId}
                onChange={(e) => setPresetId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] bg-white focus:border-[#1E3A8A] focus:outline-none"
              >
                {GALLERY_MEDIA_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                Curatorial Statement
              </label>
              <textarea
                rows={3}
                required
                maxLength={FIELD_LIMITS.description}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Surface materials, firing/pigment notes, and framing condition."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={publishing}
              className="w-full py-3 px-5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:bg-[#E6E4DE] disabled:text-[#5E5C57] transition-colors cursor-pointer"
            >
              {publishing ? 'Publishing...' : 'Publish to Gallery'}
            </button>
          </form>

          <form onSubmit={handleProfileSave} className="border border-[#E6E4DE] p-6 space-y-4">
            <h3 className="font-serif text-xl font-medium text-[#141413]">Studio Identity</h3>
            <input
              type="text"
              maxLength={FIELD_LIMITS.studioName}
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              placeholder="Studio name"
              className="w-full px-3.5 py-2 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
            />
            <input
              type="text"
              maxLength={FIELD_LIMITS.location}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
              className="w-full px-3.5 py-2 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2 text-xs font-medium border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Studio Details'}
            </button>
          </form>
        </div>

        {/* Right: Manage Listings + Orders */}
        <div className="lg:col-span-7 space-y-12">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#141413] border-b border-[#E6E4DE] pb-3 mb-4">
              Your Published Works
            </h2>
            {myListings.length === 0 ? (
              <p className="text-sm text-[#5E5C57] py-6">
                No works published from your account yet. Use the form on the left to add your
                first piece to the live gallery catalog.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E4DE]">
                {myListings.map((work) => (
                  <div key={work.id} className="py-4 flex items-center gap-4">
                    <div className="w-16 h-12 bg-[#F4F3F0] shrink-0 overflow-hidden">
                      <ArtworkImage
                        src={work.imageUrl}
                        alt={work.title}
                        title={work.title}
                        plateTheme={work.plateTheme}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-lg text-[#141413] truncate">{work.title}</p>
                      <p className="text-xs text-[#5E5C57] font-mono tabular-nums">
                        {formatCurrency(work.price)} · {work.medium} · {work.dimensions}
                      </p>
                    </div>
                    <select
                      aria-label={`Availability for ${work.title}`}
                      value={work.status}
                      onChange={(e) =>
                        onUpdateArtworkStatus(work, e.target.value as ArtworkStatus)
                      }
                      className="px-2.5 py-1.5 text-xs border border-[#E6E4DE] bg-white cursor-pointer"
                    >
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="sold">Sold</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteArtwork(work)}
                      aria-label={`Delete ${work.title}`}
                      className="p-2 text-[#5E5C57] hover:text-[#9A3412] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-serif text-2xl font-medium text-[#141413] border-b border-[#E6E4DE] pb-3 mb-4">
              Orders & Acquisitions
            </h2>
            {orders.length === 0 ? (
              <p className="text-sm text-[#5E5C57] py-6">
                Orders you place as a collector or receive as a studio will appear here with full
                fulfillment tracking.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E4DE]">
                {orders.map((order) => {
                  const isSeller = order.sellerIds.includes(user.uid);
                  const nextStatus = NEXT_ORDER_STATUS[order.status];
                  return (
                    <div
                      key={order.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-mono text-xs text-[#5E5C57] tabular-nums">
                          {order.orderNumber} · {isSeller ? 'Studio Sale' : 'Collector Acquisition'}
                        </p>
                        <p className="font-serif text-lg text-[#141413]">
                          {order.itemTitles.join(', ')}
                        </p>
                        <p className="text-xs text-[#5E5C57]">
                          {order.shippingCity}, {order.shippingPostal} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatCurrency(order.total)}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-[#1E3A8A] capitalize">
                          {order.status}
                        </span>
                        {isSeller && nextStatus && (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrder(order, nextStatus)}
                            className="px-3 py-1.5 text-xs font-medium bg-[#141413] text-white hover:bg-[#1E3A8A] capitalize cursor-pointer"
                          >
                            Mark {nextStatus}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
