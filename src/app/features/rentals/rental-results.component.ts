import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { HotelResult, RentalResult, SearchResponse, StayKind } from '../../core/models';
import { BOARD_LABELS, RENTAL_AMENITY_LABELS, STAY_KIND_LABELS, entries } from '../../core/labels';
import { SearchFormComponent } from '../search/search-form.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { SearchPage, toggleInSet } from '../../shared/search-page';
import { bookingParams } from '../../shared/booking-link';

@Component({
  selector: 'th-rental-results',
  standalone: true,
  imports: [SearchFormComponent, MoneyPipe, RouterLink],
  templateUrl: './rental-results.component.html',
  styleUrl: '../../shared/listing.scss'
})
export class RentalResultsComponent {
  private readonly api = inject(ApiService);
  readonly page = new SearchPage<RentalResult>(['checkIn', 'checkOut'], (q, currency) => {
    const kind = typeof q['types'] === 'string' ? q['types'] : '';
    const guests = Math.max(1, Number(q['guests'] ?? 2));
    const rentals$ = kind === 'GUEST_HOUSE'
      ? of(null)
      : this.api.searchRentals({ ...q, currency });
    const houses$ = kind && kind !== 'GUEST_HOUSE'
      ? of(null)
      : this.api.searchHotels({
          q: q['q'], checkIn: q['checkIn'], checkOut: q['checkOut'], adults: guests,
          rooms: guests > 4 ? Math.ceil(guests / 4) : 1, currency, category: 'GUEST_HOUSE'
        }).pipe(catchError(() => of(null)));
    return forkJoin([rentals$, houses$]).pipe(map(([rentals, houses]) => this.merge(rentals, houses, currency)));
  });
  readonly bookParams = computed(() => bookingParams('RENTAL', this.page.query()));
  readonly houseParams = computed(() => {
    const q = this.page.query();
    const guests = Math.max(1, Number(q['guests'] ?? 2));
    return { checkIn: q['checkIn'], checkOut: q['checkOut'], adults: guests, rooms: guests > 4 ? Math.ceil(guests / 4) : 1 };
  });

  readonly kindLabels = STAY_KIND_LABELS;
  readonly types = entries(STAY_KIND_LABELS);
  readonly selectedTypes = signal<Set<StayKind>>(new Set());
  readonly amenityOptions = entries(RENTAL_AMENITY_LABELS);
  readonly amenityLabels = RENTAL_AMENITY_LABELS;
  readonly selectedAmenities = signal<Set<string>>(new Set());

  readonly filtered = computed(() =>
    (this.page.response()?.results ?? [])
      .filter((r) => this.selectedTypes().size === 0 || this.selectedTypes().has(this.kindOf(r)))
      .filter((r) => [...this.selectedAmenities()].every((a) => r.amenities.includes(a)))
  );

  toggleAmenity(a: string): void {
    this.selectedAmenities.update((s) => toggleInSet(s, a));
  }

  toggleType(t: StayKind): void {
    this.selectedTypes.update((s) => toggleInSet(s, t));
  }

  kindOf(r: RentalResult): StayKind {
    return r.guestHouseId ? 'GUEST_HOUSE' : r.type;
  }

  trackKey(r: RentalResult): string {
    return (r.guestHouseId ? 'g' : 'r') + r.offerId;
  }

  private merge(rentals: SearchResponse<RentalResult> | null, houses: SearchResponse<HotelResult> | null,
                currency: string): SearchResponse<RentalResult> {
    const fromHouses: RentalResult[] = (houses?.results ?? []).map((h) => ({
      offerId: h.hotelId,
      guestHouseId: h.hotelId,
      partnerName: '',
      title: h.name,
      type: 'DAR',
      destination: h.destination,
      capacity: Math.max(0, ...h.offers.map((o) => o.capacity ?? 0)),
      bedrooms: h.offers.length,
      bathrooms: 0,
      amenities: h.amenities ?? [],
      minNights: 1,
      imageUrl: h.imageUrl,
      pricePerNight: h.bestPerNight,
      totalPrice: h.bestTotal,
      currency: h.currency,
      featured: h.featured,
      redirectUrl: '',
      boardLabel: h.offers[0] ? BOARD_LABELS[h.offers[0].board] : undefined
    }));
    const results = [...(rentals?.results ?? []), ...fromHouses]
      .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || a.totalPrice - b.totalPrice);
    return {
      results,
      total: results.length,
      currency: rentals?.currency ?? houses?.currency ?? currency,
      nights: rentals?.nights ?? houses?.nights
    };
  }
}
