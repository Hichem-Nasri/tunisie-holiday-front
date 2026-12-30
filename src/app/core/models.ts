export type OfferType = 'FLIGHT' | 'HOTEL' | 'CAR' | 'RENTAL' | 'ACTIVITY';
export type PartnerType = 'AGENCY' | 'HOTEL' | 'CAR_RENTAL' | 'HOST' | 'ACTIVITY';
export type PartnerStatus = 'PENDING' | 'VALIDATED' | 'ACTIVE' | 'SUSPENDED';
export type Role = 'ADMIN' | 'PARTNER';
export type Cabin = 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
export type Board = 'ROOM_ONLY' | 'BREAKFAST' | 'HALF_BOARD' | 'FULL_BOARD' | 'ALL_INCLUSIVE';
export type HotelType = 'HOTEL' | 'DAR' | 'RESIDENCE' | 'RESORT';
export type CarCategory = 'CITY' | 'COMPACT' | 'SEDAN' | 'SUV' | 'VAN' | 'LUXURY';
export type Transmission = 'MANUAL' | 'AUTOMATIC';
export type RentalType = 'VILLA' | 'APARTMENT' | 'DAR' | 'HOUSE' | 'CHALET';
export type StayKind = RentalType | 'GUEST_HOUSE';
export type ActivityCategory = 'DESERT' | 'WELLNESS' | 'WATER_SPORTS' | 'CULTURE' | 'NATURE' | 'GASTRONOMY';

export interface Partner {
  id: number;
  name: string;
  type: PartnerType;
  status: PartnerStatus;
  email: string;
  phone?: string;
  website?: string;
  city?: string;
  logoUrl?: string;
  description?: string;
  createdAt?: string;
  subscriptionEndsAt?: string;
  commissionRate?: number | null;
}

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  partner?: Partner;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

export interface Destination {
  id: number;
  name: string;
  slug: string;
  region?: string;
  tagline?: string;
  description?: string;
  imageUrl?: string;
  airportCode?: string;
  popular: boolean;
  sortOrder: number;
}

export interface Airport {
  code: string;
  name: string;
  city: string;
  cityCode: string;
  countryCode: string;
}

export interface Currency {
  code: string;
  label: string;
  symbol: string;
  rateToTnd: number;
  updatedAt?: string;
}

export interface Deal {
  type: OfferType;
  title: string;
  subtitle: string;
  badge: string;
  price: number;
  currency: string;
  priceUnit: string;
  imageUrl?: string;
  searchPath: string;
}

export interface SearchResponse<T> {
  results: T[];
  total: number;
  currency: string;
  nights?: number;
  days?: number;
  sources?: string[];
}

export interface FlightLeg {
  originCode: string;
  destinationCode: string;
  departureAt: string;
  arrivalAt: string;
  durationMinutes: number;
  stops: number;
  flightNumber?: string;
}

export interface FlightOption {
  offerKey: string;
  source: string;
  partnerName: string;
  price: number;
  currency: string;
  baggageIncluded: boolean;
  redirectUrl: string;
}

export interface FlightResult {
  id: string;
  airlineCode: string;
  airlineName: string;
  outbound: FlightLeg;
  inbound?: FlightLeg;
  offers: FlightOption[];
  minPrice: number;
  currency: string;
  totalDurationMinutes: number;
  maxStops: number;
}

export interface HotelOption {
  offerId: number;
  partnerName: string;
  board: Board;
  roomType: string;
  pricePerNight: number;
  totalPrice: number;
  currency: string;
  freeCancellation: boolean;
  redirectUrl: string;
  category: RoomCategory;
  capacity: number;
  available: number;
}

export interface HotelResult {
  hotelId: number;
  name: string;
  type: HotelType;
  stars: number;
  destination: string;
  destinationSlug: string;
  locationLabel?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount: number;
  amenities: string[];
  latitude?: number;
  longitude?: number;
  offers: HotelOption[];
  bestTotal: number;
  bestPerNight: number;
  currency: string;
  featured?: boolean;
}

export interface CarResult {
  offerId: number;
  partnerName: string;
  category: CarCategory;
  model: string;
  seats: number;
  doors: number;
  bags: number;
  transmission: Transmission;
  airConditioning: boolean;
  unlimitedMileage: boolean;
  freeCancellation: boolean;
  minDriverAge: number;
  imageUrl?: string;
  pickupLabel: string;
  agencyName?: string;
  agencyAddress?: string;
  openingHours?: string;
  pricePerDay: number;
  totalPrice: number;
  currency: string;
  redirectUrl: string;
  minLicenseYears: number;
  minRentalDays: number;
  depositAmount?: number;
  rentalConditions?: string;
  deliveryZones: string[];
  delivered: boolean;
  seasonalPricing: boolean;
  returnLabel?: string;
}

export interface PickupLocation {
  code: string;
  label: string;
}

export interface RentalResult {
  offerId: number;
  partnerName: string;
  title: string;
  type: RentalType;
  destination: string;
  capacity: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  minNights: number;
  description?: string;
  imageUrl?: string;
  pricePerNight: number;
  totalPrice: number;
  currency: string;
  featured?: boolean;
  redirectUrl: string;
  guestHouseId?: number;
  boardLabel?: string;
}

export interface ActivityResult {
  offerId: number;
  partnerName: string;
  title: string;
  category: ActivityCategory;
  destination: string;
  durationHours: number;
  meetingPoint?: string;
  description?: string;
  imageUrl?: string;
  pricePerPerson: number;
  totalPrice: number;
  currency: string;
  redirectUrl: string;
}

export interface Hotel {
  id: number;
  name: string;
  destinationId: number;
  destination: string;
  type: HotelType;
  featured?: boolean;
  stars: number;
  address?: string;
  locationLabel?: string;
  description?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount: number;
  latitude?: number;
  longitude?: number;
  amenities: string[];
  ownerId?: number;
  ownerName?: string;
  status: HotelStatus;
}

export interface DayCount {
  date: string;
  clicks: number;
}

export interface TypeCount {
  type: string;
  clicks: number;
}

export interface PartnerStats {
  partnerStatus: PartnerStatus;
  clicks30d: number;
  offers: Record<string, number>;
  perDay: DayCount[];
  perType: TypeCount[];
}

export interface AdminStats {
  activePartners: number;
  pendingPartners: number;
  clicks30d: number;
  perDay: DayCount[];
  perType: TypeCount[];
  topPartners: { partnerId: number; name: string; clicks: number }[];
}

export interface ApiError {
  status: number;
  message: string;
  details?: string[];
}

export type PartnerOffer = Record<string, unknown> & { id: number; active: boolean; clicks30d: number };

export interface Agency {
  id: number;
  name: string;
  locationCode: string;
  locationLabel: string;
  address?: string;
  phone?: string;
  openingHours?: string;
  airport: boolean;
  active: boolean;
  vehicles: number;
}

export type BookingStatus = 'AWAITING_PAYMENT' | 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type PaymentMethod = 'ONSITE' | 'ONLINE';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

export interface PickupChoice {
  code: string;
  label: string;
  delivery: boolean;
}

export interface BookingQuote {
  offerType: OfferType;
  offerId: number;
  partnerName: string;
  offerLabel: string;
  locationLabel?: string;
  details: string[];
  imageUrl?: string;
  pickupChoices: PickupChoice[];
  pickupCode?: string;
  returnCode?: string;
  conditions?: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  units: number;
  unitLabel: string;
  guests: number;
  rooms?: number;
  unitPrice: number;
  totalAmount: number;
  currency: string;
  onlinePaymentAvailable: boolean;
  onlineAmount?: number;
  onlineCurrency?: string;
}

export interface Booking {
  reference: string;
  accessToken: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  offerType: OfferType;
  offerId: number;
  partnerName: string;
  offerLabel: string;
  locationLabel?: string;
  returnLabel?: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  units: number;
  guests: number;
  rooms?: number;
  customerName: string;
  unitPrice: number;
  totalAmount: number;
  currency: string;
  onlineAmount?: number;
  onlineCurrency?: string;
  partnerNote?: string;
  createdAt: string;
  checkoutUrl?: string;
}

export interface PartnerBooking {
  id: number;
  reference: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  offerType: OfferType;
  offerLabel: string;
  locationLabel?: string;
  returnLabel?: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  units: number;
  guests: number;
  rooms?: number;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerMessage?: string;
  totalAmount: number;
  currency: string;
  commissionRate?: number;
  commissionAmount: number;
  partnerAmount: number;
  partnerNote?: string;
  createdAt: string;
  decidedAt?: string;
  settledAt?: string;
}

export interface AdminBooking {
  id: number;
  reference: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  partnerName: string;
  offerType: OfferType;
  offerLabel: string;
  startDate: string;
  customerName: string;
  totalAmount: number;
  currency: string;
  commissionRate?: number;
  commissionAmount: number;
  partnerAmount: number;
  onlineAmount?: number;
  onlineCurrency?: string;
  createdAt: string;
  settledAt?: string;
}

export interface FinanceLine {
  currency: string;
  commissionsEarned: number;
  commissionsToCollect: number;
  payoutsToPartners: number;
  bookings: number;
}

export interface AdminBookings {
  bookings: AdminBooking[];
  finance: FinanceLine[];
}

export type RoomCategory = 'SINGLE' | 'DOUBLE' | 'TWIN' | 'TRIPLE' | 'QUADRUPLE' | 'FAMILY' | 'SUITE' | 'OTHER';
export type PhotoCategory = 'HOTEL' | 'ROOM' | 'RESTAURANT' | 'POOL' | 'SPA' | 'COMMON' | 'BEACH' | 'OTHER';
export type HotelStatus = 'DRAFT' | 'PUBLISHED';

export interface RatePeriod {
  name: string;
  startDate: string;
  endDate: string;
  price: number;
}

export interface HotelPhoto {
  id: number;
  category: PhotoCategory;
  url: string;
  caption?: string;
  sortOrder: number;
  main: boolean;
  roomTypeId?: number;
}

export interface RoomTypeDef {
  id: number;
  category: RoomCategory;
  name: string;
  capacity: number;
  quantity: number;
  price: number;
  currency: string;
  board: Board;
  freeCancellation: boolean;
  description?: string;
  sizeM2?: number;
  active: boolean;
  ratePeriods: RatePeriod[];
}

export interface PartnerHotelSummary {
  id: number;
  name: string;
  destination: string;
  type: HotelType;
  stars: number;
  status: HotelStatus;
  imageUrl?: string;
  photos: number;
  roomTypes: number;
  rooms: number;
}

export interface PartnerHotel {
  id: number;
  name: string;
  destinationId: number;
  destination: string;
  type: HotelType;
  stars: number;
  address?: string;
  locationLabel?: string;
  description?: string;
  services?: string;
  practicalInfo?: string;
  checkInTime?: string;
  checkOutTime?: string;
  latitude?: number;
  longitude?: number;
  amenities: string[];
  status: HotelStatus;
  imageUrl?: string;
  photos: HotelPhoto[];
  roomTypes: RoomTypeDef[];
}

export interface AvailabilityDay {
  day: string;
  stock: number;
  override?: number;
  booked: number;
  free: number;
}

export interface RoomOffer {
  roomTypeId: number;
  category: RoomCategory;
  name: string;
  capacity: number;
  board: Board;
  freeCancellation: boolean;
  description?: string;
  sizeM2?: number;
  photos: string[];
  available?: number;
  fits: boolean;
  pricePerNight: number;
  totalPrice: number;
  currency: string;
}

export interface PublicHotel {
  id: number;
  name: string;
  type: HotelType;
  stars: number;
  destination: string;
  destinationSlug: string;
  address?: string;
  locationLabel?: string;
  description?: string;
  services?: string;
  practicalInfo?: string;
  checkInTime?: string;
  checkOutTime?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  reviewCount: number;
  amenities: string[];
  featured?: boolean;
  photos: HotelPhoto[];
  rooms: RoomOffer[];
  nights?: number;
  preview: boolean;
  status: HotelStatus;
}

export type CommissionCategory = 'HOTEL' | 'GUEST_HOUSE' | 'CAR' | 'RENTAL' | 'ACTIVITY' | 'FLIGHT';

export interface PlatformSettings {
  commissionPercents: Partial<Record<CommissionCategory, number>>;
  subscriptionEnabled: boolean;
  subscriptionPrice: number;
  subscriptionCurrency: string;
  subscriptionDays: number;
  onlinePaymentAvailable: boolean;
}

export interface SubscriptionPayment {
  id: number;
  method: 'ONLINE' | 'MANUAL';
  amount: number;
  currency: string;
  days: number;
  periodStart?: string;
  periodEnd?: string;
  paidAt?: string;
}

export interface SubscriptionInfo {
  required: boolean;
  status: PartnerStatus;
  endsAt?: string;
  active: boolean;
  price: number;
  currency: string;
  days: number;
  onlinePayment: boolean;
  payments: SubscriptionPayment[];
}

export interface AdminRental {
  id: number;
  title: string;
  type: RentalType;
  destination: string;
  partnerId: number;
  partnerName: string;
  price: number;
  currency: string;
  imageUrl?: string;
  active: boolean;
  featured: boolean;
}
