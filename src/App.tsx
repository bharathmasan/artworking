import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ArtistsView } from './components/ArtistsView';
import { ArtworkDetailModal } from './components/ArtworkDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CommissionsView } from './components/CommissionsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GalleryView } from './components/GalleryView';
import { Header, type NavView } from './components/Header';
import { StudioView } from './components/StudioView';
import { CURATED_ARTWORKS } from './data/catalog';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  sanitizeId,
  signInWithGoogle,
  signOutAccount,
  testConnection,
} from './lib/firebase';
import type {
  ArtMedium,
  ArtistProfile,
  Artwork,
  ArtworkStatus,
  CartItem,
  Commission,
  CommissionStatus,
  EditionType,
  OrderRecord,
  OrderStatus,
  UserProfile,
} from './types/marketplace';

function MarketplaceApp() {
  const [activeView, setActiveView] = useState<NavView>('gallery');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [dbArtworks, setDbArtworks] = useState<Artwork[]>([]);
  const [loadingArtworks, setLoadingArtworks] = useState(true);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const [preselectedArtistId, setPreselectedArtistId] = useState<string | null>(null);
  const [preselectedMedium, setPreselectedMedium] = useState<ArtMedium | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  // Boot connection check & auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public catalog (bounded, non-PII)
  const fetchPublicArtworks = async () => {
    setLoadingArtworks(true);
    try {
      const q = query(collection(db, 'artworks'), limit(40));
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) => ({
        ...(d.data() as Artwork),
        id: d.id,
      }));
      setDbArtworks(rows);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'artworks');
    } finally {
      setLoadingArtworks(false);
    }
  };

  useEffect(() => {
    fetchPublicArtworks().catch(() => {
      setLoadingArtworks(false);
    });
  }, []);

  // Load private profile, commissions, and orders when authenticated
  const fetchAccountData = async (currentUser: User) => {
    const uid = currentUser.uid;
    // 1. User profile
    try {
      const ref = doc(db, 'users', uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const created: UserProfile = {
          uid,
          displayName: (currentUser.displayName || 'Collector').slice(0, 80),
          email: (currentUser.email || '').slice(0, 160),
          role: 'collector',
          studioName: '',
          bio: '',
          location: '',
        };
        await setDoc(ref, {
          ...created,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(created);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    // 2. Commissions (scoped to collector OR artist)
    try {
      const [collectorSnap, artistSnap] = await Promise.all([
        getDocs(query(collection(db, 'commissions'), where('collectorId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'commissions'), where('artistId', '==', uid), limit(30))),
      ]);
      const map = new Map<string, Commission>();
      for (const d of [...collectorSnap.docs, ...artistSnap.docs]) {
        map.set(d.id, { ...(d.data() as Commission), id: d.id });
      }
      setCommissions(Array.from(map.values()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'commissions');
    }

    // 3. Orders (scoped to buyer OR participating seller)
    try {
      const [buyerSnap, sellerSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), where('buyerId', '==', uid), limit(30))),
        getDocs(
          query(collection(db, 'orders'), where('sellerIds', 'array-contains', uid), limit(30))
        ),
      ]);
      const map = new Map<string, OrderRecord>();
      for (const d of [...buyerSnap.docs, ...sellerSnap.docs]) {
        map.set(d.id, { ...(d.data() as OrderRecord), id: d.id });
      }
      setOrders(Array.from(map.values()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    }
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setCommissions([]);
      setOrders([]);
      return;
    }
    fetchAccountData(user).catch((err) => {
      console.error(err);
    });
  }, [authReady, user]);

  const allArtworks = useMemo(() => {
    const dbIds = new Set(dbArtworks.map((a) => a.id));
    return [...dbArtworks, ...CURATED_ARTWORKS.filter((c) => !dbIds.has(c.id))];
  }, [dbArtworks]);

  const myListings = useMemo(() => {
    if (!user) return [];
    return dbArtworks.filter((a) => a.sellerId === user.uid);
  }, [dbArtworks, user]);

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in to UYIRPPU');
    } catch (err) {
      console.error(err);
      showToast('Sign-in was cancelled or blocked.');
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setActiveView('gallery');
    showToast('Signed out');
  };

  const handleAddToBag = (artwork: Artwork) => {
    setBag((prev) => {
      const existing = prev.find((i) => i.artwork.id === artwork.id);
      if (existing) {
        if (artwork.edition === 'Original 1/1') {
          return prev;
        }
        return prev.map((i) =>
          i.artwork.id === artwork.id ? { ...i, quantity: Math.min(10, i.quantity + 1) } : i
        );
      }
      return [...prev, { artwork, quantity: 1 }];
    });
    setSelectedArtwork(null);
    setBagOpen(true);
  };

  const handleRemoveFromBag = (artworkId: string) => {
    setBag((prev) => prev.filter((i) => i.artwork.id !== artworkId));
  };

  const handleUpdateQty = (artworkId: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((i) =>
          i.artwork.id === artworkId
            ? { ...i, quantity: Math.min(10, Math.max(0, i.quantity + delta)) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    role: 'collector' | 'artist';
    studioName: string;
    location: string;
    bio: string;
  }) => {
    if (!user) return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: updates.displayName,
        role: updates.role,
        studioName: updates.studioName,
        location: updates.location,
        bio: updates.bio,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handlePublishArtwork = async (payload: {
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
  }) => {
    if (!user) return;
    const id = sanitizeId('art');
    const accessionNo = `UYR-2026-${String(Math.floor(100 + Math.random() * 899))}`;
    const docData: Artwork = {
      id,
      accessionNo,
      sellerId: user.uid,
      artistName: payload.artistName,
      artistLocation: payload.artistLocation,
      title: payload.title,
      medium: payload.medium,
      dimensions: payload.dimensions,
      year: payload.year,
      edition: payload.edition,
      price: payload.price,
      status: 'available',
      description: payload.description,
      provenance: payload.provenance,
      imageUrl: payload.imageUrl,
      plateTheme: payload.plateTheme,
    };
    try {
      await setDoc(doc(db, 'artworks', id), {
        ...docData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDbArtworks((prev) => [docData, ...prev]);
      showToast(`Published "${docData.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `artworks/${id}`);
    }
  };

  const handleUpdateArtworkStatus = async (artwork: Artwork, status: ArtworkStatus) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'artworks', artwork.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setDbArtworks((prev) =>
        prev.map((a) => (a.id === artwork.id ? { ...a, status } : a))
      );
      showToast(`Updated "${artwork.title}" to ${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `artworks/${artwork.id}`);
    }
  };

  const handleDeleteArtwork = async (artwork: Artwork) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artworks', artwork.id));
      setDbArtworks((prev) => prev.filter((a) => a.id !== artwork.id));
      showToast(`Removed "${artwork.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `artworks/${artwork.id}`);
    }
  };

  const handleCreateCommission = async (payload: {
    artistId: string;
    artistName: string;
    medium: ArtMedium;
    dimensions: string;
    budget: number;
    timeline: string;
    brief: string;
  }) => {
    if (!user) return;
    const id = sanitizeId('com');
    const record: Commission = {
      id,
      collectorId: user.uid,
      collectorName: (profile?.displayName || user.displayName || 'Collector').slice(0, 80),
      artistId: payload.artistId,
      artistName: payload.artistName,
      medium: payload.medium,
      dimensions: payload.dimensions,
      budget: payload.budget,
      timeline: payload.timeline,
      brief: payload.brief,
      status: 'inquiry',
    };
    try {
      await setDoc(doc(db, 'commissions', id), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCommissions((prev) => [record, ...prev]);
      showToast('Commission brief submitted');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `commissions/${id}`);
    }
  };

  const handleUpdateCommission = async (
    commission: Commission,
    updates: {
      status?: CommissionStatus;
      quoteAmount?: number;
      studioNotes?: string;
    }
  ) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'commissions', commission.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setCommissions((prev) =>
        prev.map((c) => (c.id === commission.id ? { ...c, ...updates } : c))
      );
      showToast('Commission updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `commissions/${commission.id}`);
    }
  };

  const handlePlaceOrder = async (details: {
    buyerName: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostal: string;
    subtotal: number;
    shippingFee: number;
    total: number;
    artistPayout: number;
  }): Promise<OrderRecord> => {
    if (!user) {
      throw new Error('Please sign in to place an order.');
    }
    const id = sanitizeId('ord');
    const orderNumber = `UYR-${String(Math.floor(10000 + Math.random() * 89999))}`;
    const itemTitles = bag.map((i) => i.artwork.title.slice(0, 140)).slice(0, 10);
    const sellerIds = Array.from(
      new Set(bag.map((i) => i.artwork.sellerId.replace(/[^a-zA-Z0-9_-]/g, '')))
    ).slice(0, 10);

    const order: OrderRecord = {
      id,
      orderNumber,
      buyerId: user.uid,
      buyerName: details.buyerName,
      shippingAddress: details.shippingAddress,
      shippingCity: details.shippingCity,
      shippingPostal: details.shippingPostal,
      subtotal: details.subtotal,
      shippingFee: details.shippingFee,
      total: details.total,
      artistPayout: details.artistPayout,
      status: 'confirmed',
      itemTitles,
      sellerIds,
      paymentMode: 'demo_settled',
    };

    try {
      await setDoc(doc(db, 'orders', id), {
        ...order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => [order, ...prev]);
      setBag([]);
      return order;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
    }
  };

  const handleAdvanceOrder = async (order: OrderRecord, nextStatus: OrderStatus) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
      showToast(`Order marked ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleNavigate = (view: NavView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCommissionForArtist = (artist: ArtistProfile) => {
    setPreselectedArtistId(artist.id);
    setPreselectedMedium(artist.discipline);
    handleNavigate('commissions');
  };

  const openCommissionForArtwork = (artwork: Artwork) => {
    setPreselectedArtistId(artwork.sellerId);
    setPreselectedMedium(artwork.medium);
    setSelectedArtwork(null);
    handleNavigate('commissions');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#141413]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
      />

      {/* Compact mobile view switcher */}
      <div className="md:hidden border-b border-[#E6E4DE] px-4 py-2 flex items-center gap-2 overflow-x-auto bg-white">
        {(['gallery', 'artists', 'commissions', 'studio'] as const).map((view) => (
          <button
            key={view}
            type="button"
            onClick={() => handleNavigate(view)}
            className={`px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === view ? 'bg-[#141413] text-white' : 'text-[#5E5C57]'
            }`}
          >
            {view}
          </button>
        ))}
      </div>

      <main className="flex-1">
        {activeView === 'gallery' && (
          <GalleryView
            artworks={allArtworks}
            user={user}
            onSignIn={handleSignIn}
            onSelectArtwork={setSelectedArtwork}
            onQuickAdd={handleAddToBag}
            onOpenCommissions={() => handleNavigate('commissions')}
            onOpenStudio={() => handleNavigate('studio')}
            loadingArtworks={loadingArtworks}
          />
        )}

        {activeView === 'artists' && (
          <ArtistsView
            artworks={allArtworks}
            onCommissionArtist={openCommissionForArtist}
            onViewArtwork={setSelectedArtwork}
          />
        )}

        {activeView === 'commissions' && (
          <CommissionsView
            user={user}
            onSignIn={handleSignIn}
            commissions={commissions}
            preselectedArtistId={preselectedArtistId}
            preselectedMedium={preselectedMedium}
            onCreateCommission={handleCreateCommission}
            onUpdateCommission={handleUpdateCommission}
          />
        )}

        {activeView === 'studio' && (
          <StudioView
            user={user}
            profile={profile}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            myListings={myListings}
            orders={orders}
            onSaveProfile={handleSaveProfile}
            onPublishArtwork={handlePublishArtwork}
            onUpdateArtworkStatus={handleUpdateArtworkStatus}
            onDeleteArtwork={handleDeleteArtwork}
            onAdvanceOrder={handleAdvanceOrder}
          />
        )}
      </main>

      <footer className="border-t border-[#E6E4DE] bg-white">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-xl font-semibold tracking-[0.06em] text-[#141413]">
              UYIRPPU
            </p>
            <p className="text-xs text-[#5E5C57] mt-1">
              Direct-from-studio contemporary art & bespoke commissions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#5E5C57]">
            <button
              type="button"
              onClick={() => handleNavigate('gallery')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('artists')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Artists
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('commissions')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Commissions
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('studio')}
              className="hover:text-[#141413] cursor-pointer"
            >
              Studio
            </button>
            <span>© 2026 UYIRPPU</span>
          </div>
        </div>
      </footer>

      <ArtworkDetailModal
        artwork={selectedArtwork}
        onClose={() => setSelectedArtwork(null)}
        onAddToBag={handleAddToBag}
        onRequestCommission={openCommissionForArtwork}
        inBag={Boolean(selectedArtwork && bag.some((i) => i.artwork.id === selectedArtwork.id))}
      />

      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={bag}
        onRemoveItem={handleRemoveFromBag}
        onUpdateQty={handleUpdateQty}
        onClearBag={() => setBag([])}
        user={user}
        onSignIn={handleSignIn}
        onPlaceOrder={handlePlaceOrder}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#141413] text-white text-xs font-medium tracking-wide whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplaceApp />
    </ErrorBoundary>
  );
}
