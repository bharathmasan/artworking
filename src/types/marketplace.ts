export type ArtMedium = 'Painting' | 'Ceramics' | 'Printmaking' | 'Sculpture' | 'Textiles';

export type EditionType = 'Original 1/1' | 'Limited Edition';

export type ArtworkStatus = 'available' | 'reserved' | 'sold';

export type CommissionStatus = 'inquiry' | 'quoted' | 'in_progress' | 'completed' | 'declined';

export type OrderStatus = 'confirmed' | 'crated' | 'shipped' | 'delivered';

export type UserRole = 'collector' | 'artist';

export const MEDIUMS: ArtMedium[] = [
  'Painting',
  'Ceramics',
  'Printmaking',
  'Sculpture',
  'Textiles',
];

export const ARTIST_PAYOUT_RATE = 0.88;

export const FIELD_LIMITS = {
  id: 128,
  displayName: 80,
  studioName: 100,
  bio: 600,
  location: 80,
  title: 120,
  dimensions: 60,
  description: 800,
  provenance: 300,
  brief: 1200,
  studioNotes: 600,
  address: 200,
  city: 80,
  postal: 24,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  studioName?: string;
  bio?: string;
  location?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Artwork {
  id: string;
  accessionNo: string;
  sellerId: string;
  artistName: string;
  artistLocation?: string;
  title: string;
  medium: ArtMedium;
  dimensions: string;
  year: string;
  edition: EditionType;
  price: number;
  status: ArtworkStatus;
  description: string;
  provenance?: string;
  imageUrl?: string;
  plateTheme?: string;
  isCurated?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ArtistProfile {
  id: string;
  name: string;
  studio: string;
  location: string;
  discipline: ArtMedium;
  bio: string;
  commissionOpen: boolean;
  leadTime: string;
  signatureImage: string;
}

export interface Commission {
  id: string;
  collectorId: string;
  collectorName: string;
  artistId: string;
  artistName: string;
  medium: ArtMedium;
  dimensions: string;
  budget: number;
  timeline: string;
  brief: string;
  quoteAmount?: number;
  studioNotes?: string;
  status: CommissionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostal: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  artistPayout: number;
  status: OrderStatus;
  itemTitles: string[];
  sellerIds: string[];
  paymentMode: 'demo_settled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  artwork: Artwork;
  quantity: number;
}
