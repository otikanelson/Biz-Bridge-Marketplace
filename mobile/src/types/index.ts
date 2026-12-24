// Shapes returned by the bizzbridge API (backend/src/models and controllers).

export type Role = 'customer' | 'artisan' | 'admin';
export type PricingType = 'fixed' | 'negotiate' | 'categorized';

export interface Tier {
  name: string;
  price: number;
  duration: string;
  description?: string;
}
export interface Pricing {
  type: PricingType;
  basePrice?: number;
  baseDuration?: string;
  categories?: Tier[];
  description?: string;
}
export interface Ratings {
  average: number;
  count: number;
}

/** What the auth endpoints return for the logged-in user. */
export interface SessionUser {
  _id: string;
  username: string;
  email: string;
  role: Role;
  profileImage: string | null;
  isEmailVerified: boolean;
  isDemo: boolean;
  createdAt: string;
  fullName?: string;
  customerLocation?: { city?: string; state?: string; lga?: string };
  contactName?: string;
  businessName?: string;
  phoneNumber?: string;
  location?: { address?: string; city?: string; state?: string; lga?: string };
}

/** The people attached to services, requests and bookings. */
export interface Person {
  _id: string;
  username?: string;
  fullName?: string;
  businessName?: string;
  contactName?: string;
  profileImage?: string | null;
  isDemo?: boolean;
  isSample?: boolean;
  phoneNumber?: string;
  businessDescription?: string;
  location?: { address?: string | null; city?: string; state?: string; lga?: string };
  customerLocation?: { lga?: string };
  professional?: { specialties?: string[] };
  analytics?: { averageRating?: number; totalReviews?: number };
}

export interface Profile extends Person {
  role: Role;
  email?: string;
  createdAt: string;
  displayName?: string;
  isEmailVerified?: boolean;
  whatsappNumber?: string | null;
  business?: {
    yearEstablished?: number;
    staffStrength?: number;
    isCACRegistered?: boolean;
    websiteURL?: string;
    socialMedia?: { instagram?: string; facebook?: string; twitter?: string };
  };
  professional?: { specialties?: string[]; experience?: string; certifications?: string[] };
  preferences?: { favoriteCategories?: string[] };
  settings?: { showPhoneNumber?: boolean; showWhatsApp?: boolean; showAddress?: boolean };
  analytics?: { averageRating?: number; totalReviews?: number; profileViews?: number };
  profileCompletionPercentage?: number;
}

export interface ServiceLocation {
  name: string;
  lga: string;
  type: 'lga' | 'locality';
}

export type IconName =
  | 'hammer' | 'ruler' | 'truck' | 'shield' | 'clock' | 'award' | 'leaf' | 'sparkles'
  | 'palette' | 'wrench' | 'star' | 'heart' | 'check-circle' | 'zap' | 'package' | 'users';

export type AdvertBlock = { id: string; order: number } & (
  | { type: 'banner'; data: { image: string; alt?: string } }
  | { type: 'heading'; data: { title: string; subtitle?: string } }
  | { type: 'featureStrip'; data: { items: { icon: IconName; title: string; text: string }[] } }
  | { type: 'imageText'; data: { image: string; alt?: string; title: string; text: string; imagePosition: 'left' | 'right' } }
  | { type: 'gallery'; data: { images: { image: string; alt?: string }[] } }
);
export interface RichContent {
  enabled: boolean;
  blocks: AdvertBlock[];
}

export interface Service {
  _id: string;
  title: string;
  description: string;
  category: string;
  pricing: Pricing;
  images: string[];
  ratings?: Ratings;
  locations?: ServiceLocation[];
  tags?: string[];
  isActive: boolean;
  isSample?: boolean;
  popular?: { bookingCount?: number };
  richContent?: RichContent;
  createdAt?: string;
}
/** Browse and detail endpoints include the artisan; "my services" only includes the id. */
export type ServiceWithArtisan = Service & { artisan?: Person };

/** The lighter card shape used on the home rails. */
export interface RailService {
  _id: string;
  title: string;
  category: string;
  image?: string | null;
  pricingType?: PricingType;
  basePrice?: number;
  ratings?: Ratings;
  artisan?: { businessName?: string; contactName?: string };
}
export interface HomeRails {
  categoryTiles: { _id: string; category: string; count: number; services: RailService[] }[];
  topRated: RailService[];
  newThisWeek: RailService[];
  underBudget: RailService[];
}

export interface JobLocation {
  lga?: string;
  address?: string;
  landmark?: string;
}

export type RequestStatus = 'pending' | 'booked' | 'declined' | 'cancelled' | 'expired';
export interface ServiceRequest {
  _id: string;
  customer: Person | null;
  artisan: Person | null;
  service: Service | null;
  message: string;
  selectedCategory?: string | null;
  budget?: number | null;
  preferredDate: string;
  location?: JobLocation;
  listedPrice?: number | null;
  status: RequestStatus;
  artisanResponse?: { message?: string; quotedPrice?: number; estimatedDuration?: string; declineReason?: string };
  booking?: { _id: string; status: BookingStatus } | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'awaiting_confirmation' | 'in_progress' | 'completed' | 'cancelled';
export type CancelReason =
  | 'schedule_conflict' | 'changed_mind' | 'price_disagreement'
  | 'artisan_unavailable' | 'customer_unresponsive' | 'other';
export interface BookingReview {
  rating: number;
  comment?: string;
  createdAt: string;
}
export interface Booking {
  _id: string;
  customer: Person | null;
  artisan: Person | null;
  service: Service | null;
  serviceRequest: string;
  title: string;
  notes?: string;
  scheduledDate: string;
  location?: JobLocation;
  price: { pricingType: PricingType; tier?: string | null; amount?: number | null };
  duration?: string;
  artisanMessage?: string;
  status: BookingStatus;
  timeline: { status: BookingStatus; at: string; note?: string }[];
  agreement?: { text?: string; customerAcceptedAt?: string };
  cancellation?: { by?: string; reason?: CancelReason; note?: string };
  completedAt?: string;
  reviews?: { byCustomer?: BookingReview; byArtisan?: BookingReview };
  createdAt: string;
  updatedAt: string;
}

export interface PublicReview {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  serviceTitle: string;
  author: { name: string; profileImage: string | null; isSample: boolean };
}
export interface ReviewPage {
  reviews: PublicReview[];
  average: number;
  breakdown: Record<'1' | '2' | '3' | '4' | '5', number>;
  total: number;
  page: number;
  pages: number;
}

export interface SavedAddress {
  _id: string;
  label: string;
  lga: string;
  locality?: string;
  address?: string;
  landmark?: string;
  isDefault?: boolean;
}

export type NotificationType =
  | 'request_new' | 'request_declined' | 'request_cancelled' | 'booking_accepted'
  | 'booking_confirmed' | 'booking_completed' | 'booking_cancelled' | 'review_new';
export interface AppNotification {
  _id: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: { requestId?: string; bookingId?: string };
  readAt: string | null;
  createdAt: string;
}

export interface Thread {
  requestId: string;
  bookingId: string | null;
  status: RequestStatus;
  service: { _id: string; title: string; image: string | null } | null;
  other: { _id: string; name: string; profileImage: string | null; role: Role } | null;
  closedReason?: string | null;
  lastMessage?: { text: string; at: string; fromMe: boolean };
  unread?: number;
}
export interface ChatMessage {
  _id: string;
  sender: string;
  text: string;
  readAt: string | null;
  createdAt: string;
  pending?: boolean;
}

export interface DashboardSummary {
  role: Role;
  counts: { requests: Partial<Record<RequestStatus, number>>; bookings: Partial<Record<BookingStatus, number>> };
  attention: { toConfirm?: Booking[]; toReview?: Booking[]; newRequests?: ServiceRequest[] };
  listings?: { total: number; active: number };
  rating?: Ratings;
}

/** A photo picked on this device, not uploaded yet. */
export interface LocalImage {
  uri: string;
  name: string;
  type: string;
  file?: File; // web only
}
