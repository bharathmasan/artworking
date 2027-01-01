import { ArrowUpRight } from 'lucide-react';
import { CURATED_ARTISTS } from '../data/catalog';
import type { ArtistProfile, Artwork } from '../types/marketplace';
import { ArtworkImage } from './ArtworkImage';

interface ArtistsViewProps {
  artworks: Artwork[];
  onCommissionArtist: (artist: ArtistProfile) => void;
  onViewArtwork: (artwork: Artwork) => void;
}

export function ArtistsView({ artworks, onCommissionArtist, onViewArtwork }: ArtistsViewProps) {
  return (
    <section className="max-w-[1360px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="max-w-2xl mb-12">
        <p className="font-mono text-xs tracking-wider uppercase text-[#5E5C57] mb-3">
          Studio Roster
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#141413] leading-tight mb-4">
          Living artists represented directly on UYIRPPU.
        </h1>
        <p className="text-[15px] text-[#5E5C57] leading-relaxed">
          Every listing and commission connects you directly with the maker’s studio—no hidden
          brokerages, transparent 88% payouts, and signed provenance certificates.
        </p>
      </div>

      <div className="divide-y divide-[#E6E4DE] border-t border-b border-[#E6E4DE]">
        {CURATED_ARTISTS.map((artist, index) => {
          const works = artworks.filter((w) => w.sellerId === artist.id);
          return (
            <div
              key={artist.id}
              className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              <div className="lg:col-span-3 aspect-[4/3] bg-[#F4F3F0] overflow-hidden">
                <ArtworkImage
                  src={artist.signatureImage}
                  alt={`Signature work by ${artist.name}`}
                  title={artist.name}
                />
              </div>

              <div className="lg:col-span-6">
                <p className="font-mono text-xs text-[#5E5C57] mb-2 tabular-nums">
                  {String(index + 1).padStart(2, '0')} · {artist.discipline} · {artist.location}
                </p>
                <h2 className="font-serif text-3xl font-medium text-[#141413] mb-1">
                  {artist.name}
                </h2>
                <p className="text-xs font-medium text-[#5E5C57] mb-4">{artist.studio}</p>
                <p className="text-sm text-[#141413]/85 leading-relaxed max-w-[58ch] mb-5">
                  {artist.bio}
                </p>
                {works.length > 0 && (
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                    {works.map((work) => (
                      <button
                        key={work.id}
                        type="button"
                        onClick={() => onViewArtwork(work)}
                        className="inline-flex items-center gap-1 text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        {work.title}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-3 flex flex-col lg:items-end justify-between gap-4">
                <div className="lg:text-right text-xs text-[#5E5C57] space-y-1">
                  <p className="tabular-nums">
                    {works.length} catalog work{works.length === 1 ? '' : 's'}
                  </p>
                  <p>
                    {artist.commissionOpen
                      ? `Commissions open · ${artist.leadTime}`
                      : `Commissions paused · ${artist.leadTime}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCommissionArtist(artist)}
                  className="px-5 py-2.5 text-sm font-medium bg-[#141413] text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {artist.commissionOpen ? 'Request Commission' : 'Join Studio Waitlist'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
