import { X } from 'lucide-react';
import { formatCurrency } from '../data/catalog';
import { ARTIST_PAYOUT_RATE, type Artwork } from '../types/marketplace';
import { ArtworkImage } from './ArtworkImage';

interface ArtworkDetailModalProps {
  artwork: Artwork | null;
  onClose: () => void;
  onAddToBag: (artwork: Artwork) => void;
  onRequestCommission: (artwork: Artwork) => void;
  inBag: boolean;
}

export function ArtworkDetailModal({
  artwork,
  onClose,
  onAddToBag,
  onRequestCommission,
  inBag,
}: ArtworkDetailModalProps) {
  if (!artwork) return null;

  const isAvailable = artwork.status === 'available';
  const artistTakeHome = Math.round(artwork.price * ARTIST_PAYOUT_RATE);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141413]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-modal-title"
      onClick={onClose}
    >
      <div
        className="relative bg-white w-full max-w-5xl max-h-[92vh] overflow-y-auto grid grid-cols-1 lg:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close artwork details"
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/95 border border-[#E6E4DE] flex items-center justify-center text-[#141413] hover:bg-[#F4F3F0] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="lg:col-span-7 bg-[#F4F3F0] flex items-center justify-center min-h-[300px] lg:min-h-[540px]">
          <ArtworkImage
            src={artwork.imageUrl}
            alt={`${artwork.title} by ${artwork.artistName}`}
            title={artwork.title}
            plateTheme={artwork.plateTheme}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
          <div>
            <p className="font-mono text-xs text-[#5E5C57] tracking-wide mb-2 tabular-nums">
              {artwork.accessionNo} · {artwork.edition}
            </p>
            <h2
              id="artwork-modal-title"
              className="font-serif text-3xl sm:text-4xl font-medium text-[#141413] leading-tight mb-2"
            >
              {artwork.title}
            </h2>
            <p className="text-sm text-[#5E5C57] mb-6">
              {artwork.artistName}
              {artwork.artistLocation ? ` · ${artwork.artistLocation}` : ''}
            </p>

            <p className="font-mono text-2xl font-medium text-[#141413] tabular-nums mb-1">
              {formatCurrency(artwork.price)}
            </p>
            <p className="text-xs text-[#5E5C57] mb-6 tabular-nums">
              {formatCurrency(artistTakeHome)} goes directly to the studio (88% payout)
            </p>

            <p className="text-sm text-[#141413]/85 leading-relaxed mb-6">
              {artwork.description}
            </p>

            <dl className="border-t border-[#E6E4DE] text-sm">
              <div className="flex justify-between gap-4 py-3 border-b border-[#E6E4DE]">
                <dt className="text-[#5E5C57]">Medium</dt>
                <dd className="text-[#141413] font-medium text-right">{artwork.medium}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3 border-b border-[#E6E4DE]">
                <dt className="text-[#5E5C57]">Dimensions</dt>
                <dd className="text-[#141413] font-mono text-xs pt-0.5 text-right tabular-nums">
                  {artwork.dimensions}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3 border-b border-[#E6E4DE]">
                <dt className="text-[#5E5C57]">Year</dt>
                <dd className="text-[#141413] font-mono text-xs pt-0.5 text-right tabular-nums">
                  {artwork.year}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3 border-b border-[#E6E4DE]">
                <dt className="text-[#5E5C57]">Availability</dt>
                <dd className="text-[#141413] font-medium text-right capitalize">
                  {artwork.status}
                </dd>
              </div>
              {artwork.provenance && (
                <div className="py-3 border-b border-[#E6E4DE]">
                  <dt className="text-[#5E5C57] mb-1">Provenance & Crating</dt>
                  <dd className="text-[#141413]/85 text-xs leading-relaxed">
                    {artwork.provenance}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={!isAvailable}
              onClick={() => onAddToBag(artwork)}
              className="w-full py-3 px-5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:bg-[#E6E4DE] disabled:text-[#5E5C57] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {!isAvailable
                ? artwork.status === 'sold'
                  ? 'Acquired'
                  : 'Currently Reserved'
                : inBag && artwork.edition === 'Original 1/1'
                  ? 'In Your Bag'
                  : 'Acquire Work'}
            </button>
            <button
              type="button"
              onClick={() => onRequestCommission(artwork)}
              className="w-full py-3 px-5 text-sm font-medium border border-[#141413] text-[#141413] hover:bg-[#F4F3F0] transition-colors cursor-pointer"
            >
              Commission Similar Work
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
