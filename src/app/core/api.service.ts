import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ActivityResult, AdminBookings, AdminStats, Agency, AvailabilityDay, Booking, BookingQuote, HotelPhoto, HotelStatus,
  PartnerBooking, PartnerHotel, PartnerHotelSummary, PhotoCategory, PublicHotel, RoomTypeDef, Airport, AuthResponse, CarResult, Currency, Deal, Destination, FlightResult, Hotel,
  HotelResult, OfferType, Partner, PartnerOffer, PartnerStats, PartnerStatus, PickupLocation, RentalResult,
  SearchResponse, User, PlatformSettings, SubscriptionInfo, AdminRental } from './models';

type ParamValue = string | number | boolean | null | undefined | (string | number)[];

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/auth/login`, { email, password });
  }

  registerPartner(payload: Record<string, unknown>): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/auth/register-partner`, payload);
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.base}/auth/me`);
  }

  destinations(): Observable<Destination[]> {
    return this.http.get<Destination[]>(`${this.base}/destinations`);
  }

  airports(q?: string): Observable<Airport[]> {
    return this.http.get<Airport[]>(`${this.base}/airports`, { params: this.params({ q }) });
  }

  currencies(): Observable<Currency[]> {
    return this.http.get<Currency[]>(`${this.base}/currencies`);
  }

  deals(currency: string): Observable<Deal[]> {
    return this.http.get<Deal[]>(`${this.base}/deals`, { params: this.params({ currency }) });
  }

  createAlert(payload: Record<string, unknown>): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.base}/alerts`, payload);
  }

  searchFlights(query: Record<string, ParamValue>): Observable<SearchResponse<FlightResult>> {
    return this.http.get<SearchResponse<FlightResult>>(`${this.base}/search/flights`, { params: this.params(query) });
  }

  searchHotels(query: Record<string, ParamValue>): Observable<SearchResponse<HotelResult>> {
    return this.http.get<SearchResponse<HotelResult>>(`${this.base}/search/hotels`, { params: this.params(query) });
  }

  carLocations(): Observable<PickupLocation[]> {
    return this.http.get<PickupLocation[]>(`${this.base}/search/cars/locations`);
  }

  searchCars(query: Record<string, ParamValue>): Observable<SearchResponse<CarResult>> {
    return this.http.get<SearchResponse<CarResult>>(`${this.base}/search/cars`, { params: this.params(query) });
  }

  searchRentals(query: Record<string, ParamValue>): Observable<SearchResponse<RentalResult>> {
    return this.http.get<SearchResponse<RentalResult>>(`${this.base}/search/rentals`, { params: this.params(query) });
  }

  searchActivities(query: Record<string, ParamValue>): Observable<SearchResponse<ActivityResult>> {
    return this.http.get<SearchResponse<ActivityResult>>(`${this.base}/search/activities`, { params: this.params(query) });
  }

  partnerSubscription(): Observable<SubscriptionInfo> {
    return this.http.get<SubscriptionInfo>(`${this.base}/partner/subscription`);
  }

  subscriptionCheckout(): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(`${this.base}/partner/subscription/checkout`, {});
  }

  confirmSubscription(session: string): Observable<SubscriptionInfo> {
    return this.http.post<SubscriptionInfo>(`${this.base}/partner/subscription/confirm`, {}, { params: { session } });
  }

  partnerMe(): Observable<Partner> {
    return this.http.get<Partner>(`${this.base}/partner/me`);
  }

  updatePartnerMe(payload: Record<string, unknown>): Observable<Partner> {
    return this.http.put<Partner>(`${this.base}/partner/me`, payload);
  }

  partnerStats(): Observable<PartnerStats> {
    return this.http.get<PartnerStats>(`${this.base}/partner/stats`);
  }

  partnerOffers(type: OfferType): Observable<PartnerOffer[]> {
    return this.http.get<PartnerOffer[]>(`${this.base}/partner/offers/${type}`);
  }

  createOffer(type: OfferType, payload: Record<string, unknown>): Observable<PartnerOffer> {
    return this.http.post<PartnerOffer>(`${this.base}/partner/offers/${type}`, payload);
  }

  updateOffer(type: OfferType, id: number, payload: Record<string, unknown>): Observable<PartnerOffer> {
    return this.http.put<PartnerOffer>(`${this.base}/partner/offers/${type}/${id}`, payload);
  }

  setOfferActive(type: OfferType, id: number, active: boolean): Observable<PartnerOffer> {
    return this.http.patch<PartnerOffer>(`${this.base}/partner/offers/${type}/${id}/active`, { active });
  }

  deleteOffer(type: OfferType, id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/partner/offers/${type}/${id}`);
  }

  partnerHotels(q?: string): Observable<Hotel[]> {
    return this.http.get<Hotel[]>(`${this.base}/partner/hotels`, { params: this.params({ q }) });
  }

  createHotel(payload: Record<string, unknown>): Observable<Hotel> {
    return this.http.post<Hotel>(`${this.base}/partner/hotels`, payload);
  }

  partnerAgencies(): Observable<Agency[]> {
    return this.http.get<Agency[]>(`${this.base}/partner/agencies`);
  }

  createAgency(payload: Record<string, unknown>): Observable<Agency> {
    return this.http.post<Agency>(`${this.base}/partner/agencies`, payload);
  }

  updateAgency(id: number, payload: Record<string, unknown>): Observable<Agency> {
    return this.http.put<Agency>(`${this.base}/partner/agencies/${id}`, payload);
  }

  deleteAgency(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/partner/agencies/${id}`);
  }

  hotel(id: number, query: Record<string, ParamValue>): Observable<PublicHotel> {
    return this.http.get<PublicHotel>(`${this.base}/hotels/${id}`, { params: this.params(query) });
  }

  myHotels(): Observable<PartnerHotelSummary[]> {
    return this.http.get<PartnerHotelSummary[]>(`${this.base}/partner/hotels`);
  }

  myHotel(id: number): Observable<PartnerHotel> {
    return this.http.get<PartnerHotel>(`${this.base}/partner/hotels/${id}`);
  }

  createMyHotel(payload: Record<string, unknown>): Observable<PartnerHotel> {
    return this.http.post<PartnerHotel>(`${this.base}/partner/hotels`, payload);
  }

  updateMyHotel(id: number, payload: Record<string, unknown>): Observable<PartnerHotel> {
    return this.http.put<PartnerHotel>(`${this.base}/partner/hotels/${id}`, payload);
  }

  setMyHotelStatus(id: number, status: HotelStatus): Observable<PartnerHotel> {
    return this.http.patch<PartnerHotel>(`${this.base}/partner/hotels/${id}/status`, { status });
  }

  previewMyHotel(id: number, query: Record<string, ParamValue>): Observable<PublicHotel> {
    return this.http.get<PublicHotel>(`${this.base}/partner/hotels/${id}/preview`, { params: this.params(query) });
  }

  uploadHotelPhoto(id: number, file: File, category: PhotoCategory, roomTypeId?: number | null): Observable<HotelPhoto> {
    const body = new FormData();
    body.append('file', file);
    body.append('category', category);
    if (roomTypeId) {
      body.append('roomTypeId', String(roomTypeId));
    }
    return this.http.post<HotelPhoto>(`${this.base}/partner/hotels/${id}/photos`, body);
  }

  updateHotelPhoto(id: number, photoId: number, payload: { category: PhotoCategory; caption?: string | null; roomTypeId?: number | null }): Observable<HotelPhoto> {
    return this.http.put<HotelPhoto>(`${this.base}/partner/hotels/${id}/photos/${photoId}`, payload);
  }

  setMainHotelPhoto(id: number, photoId: number): Observable<HotelPhoto[]> {
    return this.http.post<HotelPhoto[]>(`${this.base}/partner/hotels/${id}/photos/${photoId}/main`, null);
  }

  reorderHotelPhotos(id: number, ids: number[]): Observable<HotelPhoto[]> {
    return this.http.put<HotelPhoto[]>(`${this.base}/partner/hotels/${id}/photos/order`, ids);
  }

  deleteHotelPhoto(id: number, photoId: number): Observable<HotelPhoto[]> {
    return this.http.delete<HotelPhoto[]>(`${this.base}/partner/hotels/${id}/photos/${photoId}`);
  }

  createRoomType(id: number, payload: Record<string, unknown>): Observable<RoomTypeDef> {
    return this.http.post<RoomTypeDef>(`${this.base}/partner/hotels/${id}/rooms`, payload);
  }

  updateRoomType(id: number, roomId: number, payload: Record<string, unknown>): Observable<RoomTypeDef> {
    return this.http.put<RoomTypeDef>(`${this.base}/partner/hotels/${id}/rooms/${roomId}`, payload);
  }

  deleteRoomType(id: number, roomId: number): Observable<{ deleted: boolean; message?: string }> {
    return this.http.delete<{ deleted: boolean; message?: string }>(`${this.base}/partner/hotels/${id}/rooms/${roomId}`);
  }

  roomAvailability(id: number, roomId: number, from: string, to: string): Observable<AvailabilityDay[]> {
    return this.http.get<AvailabilityDay[]>(`${this.base}/partner/hotels/${id}/rooms/${roomId}/availability`, { params: this.params({ from, to }) });
  }

  setRoomAvailability(id: number, roomId: number, payload: { from: string; to: string; available: number | null }): Observable<AvailabilityDay[]> {
    return this.http.put<AvailabilityDay[]>(`${this.base}/partner/hotels/${id}/rooms/${roomId}/availability`, payload);
  }

  adminHotels(q?: string): Observable<Hotel[]> {
    return this.http.get<Hotel[]>(`${this.base}/admin/hotels`, { params: this.params({ q }) });
  }

  adminAssignHotel(id: number, ownerId: number | null, status: HotelStatus | null): Observable<Hotel> {
    return this.http.patch<Hotel>(`${this.base}/admin/hotels/${id}/owner`, { ownerId, status });
  }

  bookingQuote(query: Record<string, ParamValue>): Observable<BookingQuote> {
    return this.http.get<BookingQuote>(`${this.base}/bookings/quote`, { params: this.params(query) });
  }

  createBooking(payload: Record<string, unknown>): Observable<Booking> {
    return this.http.post<Booking>(`${this.base}/bookings`, payload);
  }

  booking(reference: string, token: string): Observable<Booking> {
    return this.http.get<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}`, { params: this.params({ token }) });
  }

  retryBookingPayment(reference: string, token: string): Observable<Booking> {
    return this.http.post<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}/payment`, null, { params: this.params({ token }) });
  }

  cancelBooking(reference: string, token: string): Observable<Booking> {
    return this.http.post<Booking>(`${this.base}/bookings/${encodeURIComponent(reference)}/cancel`, null, { params: this.params({ token }) });
  }

  partnerBookings(): Observable<PartnerBooking[]> {
    return this.http.get<PartnerBooking[]>(`${this.base}/partner/bookings`);
  }

  partnerBookingAction(id: number, action: 'confirm' | 'reject' | 'complete' | 'cancel', note?: string): Observable<PartnerBooking> {
    return this.http.post<PartnerBooking>(`${this.base}/partner/bookings/${id}/${action}`, note === undefined ? null : { note });
  }

  adminBookings(): Observable<AdminBookings> {
    return this.http.get<AdminBookings>(`${this.base}/admin/bookings`);
  }

  settleBooking(id: number): Observable<AdminBookings> {
    return this.http.post<AdminBookings>(`${this.base}/admin/bookings/${id}/settle`, null);
  }

  adminStats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${this.base}/admin/stats`);
  }

  adminPartners(status?: PartnerStatus): Observable<Partner[]> {
    return this.http.get<Partner[]>(`${this.base}/admin/partners`, { params: this.params({ status }) });
  }

  adminSettings(): Observable<PlatformSettings> {
    return this.http.get<PlatformSettings>(`${this.base}/admin/settings`);
  }

  adminUpdateSettings(settings: Pick<PlatformSettings, 'commissionPercents' | 'subscriptionEnabled' | 'subscriptionPrice' | 'subscriptionDays'>): Observable<PlatformSettings> {
    return this.http.put<PlatformSettings>(`${this.base}/admin/settings`, settings);
  }

  adminSetPartnerCommission(id: number, percent: number | null): Observable<Partner> {
    return this.http.patch<Partner>(`${this.base}/admin/partners/${id}/commission`, { percent });
  }

  adminRentals(): Observable<AdminRental[]> {
    return this.http.get<AdminRental[]>(`${this.base}/admin/rentals`);
  }

  adminSetRentalFeatured(id: number, featured: boolean): Observable<void> {
    return this.http.patch<void>(`${this.base}/admin/rentals/${id}/featured`, { featured });
  }

  adminSetHotelFeatured(id: number, featured: boolean): Observable<Hotel> {
    return this.http.patch<Hotel>(`${this.base}/admin/hotels/${id}/featured`, { featured });
  }

  adminImpersonate(id: number): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/admin/partners/${id}/impersonate`, {});
  }

  adminGrantSubscription(id: number, days: number, amount: number | null): Observable<Partner> {
    return this.http.post<Partner>(`${this.base}/admin/partners/${id}/subscription`, { days, amount });
  }

  adminSetPartnerStatus(id: number, status: PartnerStatus): Observable<Partner> {
    return this.http.patch<Partner>(`${this.base}/admin/partners/${id}/status`, { status });
  }

  adminCreateDestination(payload: Record<string, unknown>): Observable<Destination> {
    return this.http.post<Destination>(`${this.base}/admin/destinations`, payload);
  }

  adminUpdateDestination(id: number, payload: Record<string, unknown>): Observable<Destination> {
    return this.http.put<Destination>(`${this.base}/admin/destinations/${id}`, payload);
  }

  adminUpdateRate(code: string, rateToTnd: number): Observable<Currency> {
    return this.http.put<Currency>(`${this.base}/admin/currencies/${code}`, { rateToTnd });
  }

  private params(values: Record<string, ParamValue>): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value === null || value === undefined || value === '') {
        continue;
      }
      if (Array.isArray(value)) {
        value.forEach((v) => (params = params.append(key, String(v))));
      } else {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
