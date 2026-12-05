import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CurrencyService } from '../../core/currency.service';
import { HotelPhoto, PhotoCategory, PublicHotel, RoomOffer } from '../../core/models';
import { AMENITY_LABELS, BOARD_LABELS, HOTEL_TYPE_LABELS, PHOTO_CATEGORY_LABELS, ROOM_CATEGORY_LABELS } from '../../core/labels';
import { addDays } from '../../core/dates';
import { errorMessage } from '../../core/errors';
import { MoneyPipe } from '../../shared/money.pipe';
import { StarsComponent } from '../../shared/stars.component';

@Component({
  selector: 'th-hotel-detail',
  standalone: true,
  imports: [FormsModule, RouterLink, MoneyPipe, StarsComponent],
  templateUrl: './hotel-detail.component.html',
  styleUrl: './hotel-detail.component.scss'
})
export class HotelDetailComponent {
  private readonly api = inject(ApiService);
  private readonly currency = inject(CurrencyService);

  readonly previewId = input<number | null>(null);

  readonly hotel = signal<PublicHotel | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly category = signal<PhotoCategory | 'ALL'>('ALL');
  readonly current = signal(0);
  readonly lightbox = signal(false);

  readonly amenityLabels = AMENITY_LABELS;
  readonly boardLabels = BOARD_LABELS;
  readonly typeLabels = HOTEL_TYPE_LABELS;
  readonly roomLabels = ROOM_CATEGORY_LABELS;
  readonly photoLabels = PHOTO_CATEGORY_LABELS;

  stay = { checkIn: addDays(30), checkOut: addDays(33), adults: 2, children: 0, rooms: 1 };

  private hotelId = 0;

  readonly categories = computed(() => {
    const cats = new Set((this.hotel()?.photos ?? []).map((p) => p.category));
    return [...cats];
  });

  readonly gallery = computed<HotelPhoto[]>(() => {
    const photos = this.hotel()?.photos ?? [];
    const c = this.category();
    return c === 'ALL' ? photos : photos.filter((p) => p.category === c);
  });

  readonly mapUrl = computed(() => {
    const h = this.hotel();
    return h?.latitude && h?.longitude
      ? `https://www.openstreetmap.org/?mlat=${h.latitude}&mlon=${h.longitude}#map=16/${h.latitude}/${h.longitude}`
      : null;
  });

  constructor() {
    const route = inject(ActivatedRoute).snapshot;
    const q = route.queryParamMap;
    this.stay = {
      checkIn: q.get('checkIn') ?? this.stay.checkIn,
      checkOut: q.get('checkOut') ?? this.stay.checkOut,
      adults: Number(q.get('adults')) || 2,
      children: Number(q.get('children')) || 0,
      rooms: Number(q.get('rooms')) || 1
    };
    this.hotelId = Number(route.paramMap.get('id'));
    queueMicrotask(() => this.load());
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    const id = this.previewId() ?? this.hotelId;
    const params = { ...this.stay, currency: this.currency.current() };
    const request = this.previewId() ? this.api.previewMyHotel(id, params) : this.api.hotel(id, params);
    request.subscribe({
      next: (h) => {
        this.hotel.set(h);
        this.current.set(0);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  select(c: PhotoCategory | 'ALL'): void {
    this.category.set(c);
    this.current.set(0);
  }

  move(step: number): void {
    const n = this.gallery().length;
    if (n) {
      this.current.set((this.current() + step + n) % n);
    }
  }

  bookParams(): Record<string, string | number> {
    return {
      startDate: this.stay.checkIn,
      endDate: this.stay.checkOut,
      guests: this.stay.adults + this.stay.children,
      rooms: this.stay.rooms
    };
  }

  bookable(r: RoomOffer): boolean {
    return !this.previewId() && r.fits && (r.available ?? 0) >= this.stay.rooms;
  }
}
