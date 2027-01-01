import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { CURATED_ARTISTS, formatCurrency } from '../data/catalog';
import {
  FIELD_LIMITS,
  MEDIUMS,
  type ArtMedium,
  type Commission,
  type CommissionStatus,
} from '../types/marketplace';

interface CommissionsViewProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  commissions: Commission[];
  preselectedArtistId?: string | null;
  preselectedMedium?: ArtMedium | null;
  onCreateCommission: (payload: {
    artistId: string;
    artistName: string;
    medium: ArtMedium;
    dimensions: string;
    budget: number;
    timeline: string;
    brief: string;
  }) => Promise<void>;
  onUpdateCommission: (
    commission: Commission,
    updates: {
      status?: CommissionStatus;
      quoteAmount?: number;
      studioNotes?: string;
    }
  ) => Promise<void>;
}

const STATUS_LABELS: Record<CommissionStatus, string> = {
  inquiry: 'Inquiry Received',
  quoted: 'Quote Sent',
  in_progress: 'In Progress',
  completed: 'Completed',
  declined: 'Declined',
};

export function CommissionsView({
  user,
  onSignIn,
  commissions,
  preselectedArtistId,
  preselectedMedium,
  onCreateCommission,
  onUpdateCommission,
}: CommissionsViewProps) {
  const [artistId, setArtistId] = useState(
    preselectedArtistId || CURATED_ARTISTS[0].id
  );
  const [medium, setMedium] = useState<ArtMedium>(preselectedMedium || 'Painting');
  const [dimensions, setDimensions] = useState('120 × 90 cm');
  const [budget, setBudget] = useState('2200');
  const [timeline, setTimeline] = useState('6 weeks');
  const [brief, setBrief] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (preselectedArtistId) {
      setArtistId(preselectedArtistId);
      const found = CURATED_ARTISTS.find((a) => a.id === preselectedArtistId);
      if (found) setMedium(found.discipline);
    }
    if (preselectedMedium) {
      setMedium(preselectedMedium);
    }
  }, [preselectedArtistId, preselectedMedium]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({ type: 'err', text: 'Sign in with Google to submit a persistent commission brief.' });
      return;
    }

    const numericBudget = Number(budget);
    if (!Number.isFinite(numericBudget) || numericBudget < 50 || numericBudget > 1000000) {
      setFeedback({ type: 'err', text: 'Enter a valid budget between $50 and $1,000,000.' });
      return;
    }

    if (brief.trim().length < 10) {
      setFeedback({ type: 'err', text: 'Please share at least a short sentence describing your vision.' });
      return;
    }

    const artist = CURATED_ARTISTS.find((a) => a.id === artistId) || CURATED_ARTISTS[0];
    setSubmitting(true);
    try {
      await onCreateCommission({
        artistId: artist.id,
        artistName: artist.name,
        medium,
        dimensions: dimensions.trim().slice(0, FIELD_LIMITS.dimensions),
        budget: numericBudget,
        timeline: timeline.trim().slice(0, 40),
        brief: brief.trim().slice(0, FIELD_LIMITS.brief),
      });
      setBrief('');
      setFeedback({
        type: 'ok',
        text: `Brief sent to ${artist.name}. Track quote status in your ledger.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save commission brief.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1360px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="max-w-2xl mb-12">
        <p className="font-mono text-xs tracking-wider uppercase text-[#5E5C57] mb-3">
          Bespoke Commissions
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#141413] leading-tight mb-4">
          Commission a work shaped for your space.
        </h1>
        <p className="text-[15px] text-[#5E5C57] leading-relaxed">
          Share dimensions, palette notes, and timeline directly with an artist studio. Briefs are
          private between you and the artist, advancing cleanly from inquiry to quote to finished
          piece.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Commission Brief Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 border border-[#E6E4DE] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-serif text-2xl font-medium text-[#141413]">New Commission Brief</h2>

          {!user && (
            <div className="bg-[#F4F3F0] p-4 border border-[#E6E4DE]">
              <p className="text-xs text-[#141413] leading-relaxed mb-3">
                Sign in with Google so your briefs and studio quotes stay saved securely.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
              Select Artist Studio
            </label>
            <select
              value={artistId}
              onChange={(e) => {
                setArtistId(e.target.value);
                const found = CURATED_ARTISTS.find((a) => a.id === e.target.value);
                if (found) setMedium(found.discipline);
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] bg-white focus:border-[#1E3A8A] focus:outline-none"
            >
              {CURATED_ARTISTS.map((artist) => (
                <option key={artist.id} value={artist.id}>
                  {artist.name} — {artist.discipline} ({artist.location})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                Target Dimensions
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.dimensions}
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="120 × 90 cm"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                Budget (USD)
              </label>
              <input
                type="number"
                required
                min={50}
                max={1000000}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
                Preferred Timeline
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                placeholder="6 weeks"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E5C57] mb-1.5">
              Project Brief & Light Notes
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              maxLength={FIELD_LIMITS.brief}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Describe the room lighting, color mood, wall or plinth placement, and any reference works you admire."
              className="w-full px-3.5 py-2.5 text-sm border border-[#E6E4DE] focus:border-[#1E3A8A] focus:outline-none resize-y"
            />
          </div>

          {feedback && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'ok' ? 'text-[#14532D]' : 'text-[#9A3412]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !user}
            className="w-full py-3 px-5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:bg-[#E6E4DE] disabled:text-[#5E5C57] transition-colors cursor-pointer"
          >
            {submitting ? 'Sending Brief...' : 'Submit Commission Brief'}
          </button>
        </form>

        {/* Right: Active Commission Ledger */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#E6E4DE] pb-3 mb-6">
            <h2 className="font-serif text-2xl font-medium text-[#141413]">Commission Ledger</h2>
            <span className="font-mono text-xs text-[#5E5C57] tabular-nums">
              {commissions.length} record{commissions.length === 1 ? '' : 's'}
            </span>
          </div>

          {!user ? (
            <div className="py-12 border border-[#E6E4DE] px-6 text-center">
              <p className="font-serif text-2xl text-[#141413] mb-2">Private studio thread</p>
              <p className="text-sm text-[#5E5C57] max-w-md mx-auto">
                Sign in to view submitted briefs, compare quotes, and approve studio milestones.
              </p>
            </div>
          ) : commissions.length === 0 ? (
            <div className="py-12 border border-[#E6E4DE] px-6 text-center">
              <p className="font-serif text-2xl text-[#141413] mb-2">No commissions yet</p>
              <p className="text-sm text-[#5E5C57] max-w-md mx-auto">
                Submit a brief on the left to begin a private conversation with an artist studio.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E4DE] border-b border-[#E6E4DE]">
              {commissions.map((comm) => {
                const isArtist = comm.artistId === user.uid;
                const isCollector = comm.collectorId === user.uid;
                const isTerminal = comm.status === 'completed' || comm.status === 'declined';
                return (
                  <div key={comm.id} className="py-6 first:pt-2 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="font-serif text-2xl text-[#141413]">
                          {comm.medium} for {comm.artistName}
                        </p>
                        <p className="text-xs text-[#5E5C57]">
                          {comm.dimensions} · {comm.timeline} · Budget{' '}
                          <span className="font-mono tabular-nums">
                            {formatCurrency(comm.budget)}
                          </span>
                        </p>
                      </div>
                      <span className="font-mono text-xs text-[#1E3A8A] font-medium">
                        {STATUS_LABELS[comm.status]}
                      </span>
                    </div>

                    <p className="text-sm text-[#141413]/85 leading-relaxed">{comm.brief}</p>

                    {comm.quoteAmount !== undefined && (
                      <p className="text-xs text-[#5E5C57]">
                        Studio Quote:{' '}
                        <span className="font-mono text-[#141413] font-medium tabular-nums">
                          {formatCurrency(comm.quoteAmount)}
                        </span>
                        {comm.studioNotes ? ` — ${comm.studioNotes}` : ''}
                      </p>
                    )}

                    {!isTerminal && (
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        {isArtist && comm.status === 'inquiry' && (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={50}
                              placeholder="Quote USD"
                              value={quoteDrafts[comm.id] || ''}
                              onChange={(e) =>
                                setQuoteDrafts((prev) => ({
                                  ...prev,
                                  [comm.id]: e.target.value,
                                }))
                              }
                              className="w-28 px-2.5 py-1.5 text-xs border border-[#E6E4DE] font-mono tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const q = Number(quoteDrafts[comm.id] || comm.budget);
                                onUpdateCommission(comm, {
                                  status: 'quoted',
                                  quoteAmount: q,
                                  studioNotes: 'Includes signed provenance and museum packing.',
                                });
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
                            >
                              Send Quote
                            </button>
                          </div>
                        )}

                        {isCollector && comm.status === 'quoted' && (
                          <button
                            type="button"
                            onClick={() => onUpdateCommission(comm, { status: 'in_progress' })}
                            className="px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
                          >
                            Accept Quote & Begin
                          </button>
                        )}

                        {isArtist && comm.status === 'in_progress' && (
                          <button
                            type="button"
                            onClick={() => onUpdateCommission(comm, { status: 'completed' })}
                            className="px-3 py-1.5 text-xs font-medium bg-[#141413] text-white hover:bg-[#1E3A8A] cursor-pointer"
                          >
                            Mark Completed
                          </button>
                        )}

                        {(isArtist || (isCollector && (comm.status === 'inquiry' || comm.status === 'quoted'))) && (
                          <button
                            type="button"
                            onClick={() => onUpdateCommission(comm, { status: 'declined' })}
                            className="px-3 py-1.5 text-xs font-medium border border-[#E6E4DE] text-[#5E5C57] hover:text-[#9A3412] hover:border-[#9A3412] cursor-pointer"
                          >
                            Close Brief
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
