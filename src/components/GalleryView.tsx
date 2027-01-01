import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { User } from 'firebase/auth';
import { CURATED_ARTISTS, HERO_IMAGE, formatCurrency } from '../data/catalog';
import { MEDIUMS, type ArtMedium, type Artwork } from '../types/marketplace';
import { ArtworkImage } from './ArtworkImage';

interface GalleryViewProps {
  artworks: Artwork[];
  user: User | null;
  onSignIn: () => Promise<void>;
  onSelectArtwork: (artwork: Artwork) => void;
  onQuickAdd: (artwork: Artwork) => void;
  onOpenCommissions: () => void;
  onOpenStudio: () => void;
  loadingArtworks: boolean;
}

export function GalleryView({
  artworks,
  user,
  onSignIn,
  onSelectArtwork,
  onQuickAdd,
  onOpenCommissions,
  onOpenStudio,
  loadingArtworks,
}: GalleryViewProps) {
  const [selectedMedium, setSelectedMedium] = useState<'All' | ArtMedium>('All');
  const [queryText, setQueryText] = useState('');

  const filtered = artworks.filter((work) => {
    const matchesMedium = selectedMedium === 'All' || work.medium === selectedMedium;
    const q = queryText.trim().toLowerCase();
    const matchesQuery =
      !q ||
      work.title.toLowerCase().includes(q) ||
      work.artistName.toLowerCase().includes(q) ||
      work.medium.toLowerCase().includes(q);
    return matchesMedium && matchesQuery;
  });

  const openStudiosCount = CURATED_ARTISTS.filter((a) => a.commissionOpen).length;

  return (
    <div>
      {/* Exhibition Hero Split */}
      <section className="max-w-[1360px] mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-8">
            <div>
              <p className="font-mono text-xs tracking-wider uppercase text-[#5E5C57] mb-5">
                Spring Exhibition · 2026
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl xl:text-[3.75rem] font-medium leading-[1.06] tracking-[-0.015em] text-[#141413] mb-6">
                Original works, direct from living studios.
              </h1>
              <p className="text-[15px] sm:text-base text-[#5E5C57] leading-relaxed max-w-[44ch] mb-8">
                A gallery-led marketplace built for sustainable artist livelihoods. Acquire
                museum-grade originals, numbered editions, or commission bespoke works directly
                from independent makers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <a
                href="#collection"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0"
              >
                Explore Collection
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onOpenCommissions}
                className="text-sm font-medium text-[#141413] border-b border-[#141413] pb-0.5 hover:text-[#1E3A8A] hover:border-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Request a Commission
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#F4F3F0] aspect-[16/10] lg:aspect-auto lg:min-h-[460px] overflow-hidden">
            <ArtworkImage
              src={HERO_IMAGE}
              alt="Sunlit contemporary art gallery featuring a large ultramarine and ochre abstract oil painting"
              title="UYIRPPU Spring Exhibition"
              plateTheme="lapis"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width Curatorial Utility Row */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[#E6E4DE] divide-y lg:divide-y-0 lg:divide-x divide-[#E6E4DE]">
          <div className="py-5 pr-4 lg:pr-6">
            <p className="font-mono text-xl sm:text-2xl font-medium text-[#141413] tabular-nums">
              88%
            </p>
            <p className="text-xs text-[#5E5C57] mt-1">Direct-to-artist studio payout</p>
          </div>
          <div className="py-5 pl-4 lg:px-6">
            <p className="font-mono text-xl sm:text-2xl font-medium text-[#141413] tabular-nums">
              {artworks.length}
            </p>
            <p className="text-xs text-[#5E5C57] mt-1">Curated works in catalog</p>
          </div>
          <div className="py-5 pr-4 lg:px-6">
            <p className="font-mono text-xl sm:text-2xl font-medium text-[#141413] tabular-nums">
              {openStudiosCount}
            </p>
            <p className="text-xs text-[#5E5C57] mt-1">Studios accepting commissions</p>
          </div>
          <div className="py-5 pl-4 lg:pl-6">
            <p className="font-mono text-xl sm:text-2xl font-medium text-[#141413] tabular-nums">
              $2,500+
            </p>
            <p className="text-xs text-[#5E5C57] mt-1">Complimentary insured crating</p>
          </div>
        </div>
      </section>

      {/* Featured Collection */}
      <section id="collection" className="max-w-[1360px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413]">
              Featured Collection
            </h2>
            <p className="text-sm text-[#5E5C57] mt-1">
              Original canvases, stoneware vessels, relief prints, bronze sculpture, and woven silk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial min-w-[210px]">
              <Search className="w-4 h-4 text-[#5E5C57] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search title or artist"
                aria-label="Search artworks"
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#E6E4DE] bg-white focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            {user ? (
              <button
                type="button"
                onClick={onOpenStudio}
                className="px-3.5 py-2 text-xs font-medium border border-[#E6E4DE] text-[#141413] hover:bg-[#F4F3F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.displayName?.split(' ')[0] || 'Account'} · Studio
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-3.5 py-2 text-xs font-medium border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Interactive Medium Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter artworks by medium"
          className="flex items-center gap-1 overflow-x-auto pb-2 mb-8 border-b border-[#E6E4DE]"
        >
          {(['All', ...MEDIUMS] as const).map((medium) => {
            const active = selectedMedium === medium;
            return (
              <button
                key={medium}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedMedium(medium)}
                className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#141413] text-white'
                    : 'text-[#5E5C57] hover:text-[#141413] hover:bg-[#F4F3F0]'
                }`}
              >
                {medium}
              </button>
            );
          })}
        </div>

        {loadingArtworks && artworks.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {[1, 2, 3].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[4/3] bg-[#F4F3F0] mb-4" />
                <div className="h-3 w-1/2 bg-[#F4F3F0] mb-2" />
                <div className="h-6 w-3/4 bg-[#F4F3F0]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center border border-[#E6E4DE]">
            <p className="font-serif text-2xl text-[#141413] mb-2">No matching works found</p>
            <p className="text-sm text-[#5E5C57] mb-5">
              Try clearing your search or selecting another medium.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedMedium('All');
                setQueryText('');
              }}
              className="px-4 py-2 text-xs font-medium border border-[#141413] text-[#141413] hover:bg-[#F4F3F0] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {filtered.map((work) => (
              <article key={work.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectArtwork(work)}
                  className="block w-full aspect-[4/3] bg-[#F4F3F0] overflow-hidden mb-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
                >
                  <ArtworkImage
                    src={work.imageUrl}
                    alt={`${work.title} by ${work.artistName}`}
                    title={work.title}
                    plateTheme={work.plateTheme}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                <div className="flex flex-col flex-1">
                  <p className="text-xs text-[#5E5C57] mb-1">
                    {work.artistName} · {work.medium} · {work.dimensions}
                  </p>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <button
                      type="button"
                      onClick={() => onSelectArtwork(work)}
                      className="font-serif text-[22px] leading-snug text-[#141413] hover:text-[#1E3A8A] transition-colors text-left cursor-pointer"
                    >
                      {work.title}
                    </button>
                    <span className="font-mono text-sm font-medium text-[#141413] pt-1 tabular-nums whitespace-nowrap shrink-0">
                      {formatCurrency(work.price)}
                    </span>
                  </div>

                  <div className="mt-auto pt-3 border-t border-[#E6E4DE] flex items-center justify-between gap-3 text-xs">
                    <span className="text-[#5E5C57]">
                      {work.edition} · {work.status === 'available' ? 'Available' : work.status}
                    </span>
                    {work.status === 'available' ? (
                      <button
                        type="button"
                        onClick={() => onQuickAdd(work)}
                        className="font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Add to Bag
                      </button>
                    ) : (
                      <span className="text-[#5E5C57] capitalize">{work.status}</span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Editorial Mission & Seller Invitation */}
      <section className="border-t border-[#E6E4DE] bg-[#F8F7F4]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs tracking-wider uppercase text-[#5E5C57] mb-3">
              For Independent Artists
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#141413] leading-tight mb-4 max-w-[20ch]">
              Built so artists keep the value of their practice.
            </h2>
            <p className="text-sm sm:text-[15px] text-[#5E5C57] leading-relaxed max-w-[58ch]">
              Publish original listings, respond to collector commission briefs with structured
              quotes, manage availability in real time, and track museum-grade fulfillment from a
              single calm studio console.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-4">
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-6 py-3 text-sm font-medium bg-[#141413] text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Seller Studio
            </button>
            <button
              type="button"
              onClick={onOpenCommissions}
              className="px-6 py-3 text-sm font-medium border border-[#141413] text-[#141413] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start a Commission
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
