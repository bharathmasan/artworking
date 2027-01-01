import { ShoppingBag } from 'lucide-react';

export type NavView = 'gallery' | 'artists' | 'commissions' | 'studio';

interface HeaderProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  bagCount: number;
  onOpenBag: () => void;
}

const NAV_ITEMS: { id: NavView; label: string }[] = [
  { id: 'gallery', label: 'Gallery' },
  { id: 'artists', label: 'Artists' },
  { id: 'commissions', label: 'Commissions' },
  { id: 'studio', label: 'Studio' },
];

export function Header({ activeView, onNavigate, bagCount, onOpenBag }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E6E4DE]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="font-serif text-2xl font-semibold tracking-[0.06em] text-[#141413] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-4"
        >
          UYIRPPU
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-4 ${
                  isActive ? 'text-[#141413]' : 'text-[#5E5C57] hover:text-[#141413]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#1E3A8A]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onOpenBag}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#141413] text-white hover:bg-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span className="tabular-nums">Bag{bagCount > 0 ? ` (${bagCount})` : ''}</span>
        </button>
      </div>
    </header>
  );
}
