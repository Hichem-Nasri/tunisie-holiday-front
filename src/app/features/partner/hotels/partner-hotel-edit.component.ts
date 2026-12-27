import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import {
  AvailabilityDay, Board, Destination, HotelPhoto, HotelType, PartnerHotel, PhotoCategory, RatePeriod, RoomCategory, RoomTypeDef
} from '../../../core/models';
import {
  AMENITY_LABELS, BOARD_LABELS, HOTEL_TYPE_LABELS, PHOTO_CATEGORY_LABELS, ROOM_CATEGORY_LABELS, entries
} from '../../../core/labels';
import { addDays } from '../../../core/dates';
import { errorMessage } from '../../../core/errors';
import { MoneyPipe } from '../../../shared/money.pipe';
import { PeriodsEditorComponent } from '../../../shared/periods-editor.component';
import { HotelDetailComponent } from '../../hotel-detail/hotel-detail.component';

type Tab = 'fiche' | 'photos' | 'chambres' | 'dispo' | 'apercu';

interface HotelDraft {
  name: string;
  destinationId: number | null;
  type: HotelType;
  stars: number;
  address: string;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  services: string;
  practicalInfo: string;
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];
}

interface RoomDraft {
  id: number | null;
  category: RoomCategory;
  name: string;
  capacity: number;
  quantity: number;
  price: number | null;
  currency: string;
  board: Board;
  freeCancellation: boolean;
  description: string;
  sizeM2: number | null;
  active: boolean;
  ratePeriods: RatePeriod[];
}

const CAPACITY: Partial<Record<RoomCategory, number>> = { SINGLE: 1, DOUBLE: 2, TWIN: 2, TRIPLE: 3, QUADRUPLE: 4, FAMILY: 5 };

function emptyRoom(): RoomDraft {
  return {
    id: null, category: 'DOUBLE', name: 'Chambre double', capacity: 2, quantity: 5, price: null, currency: 'TND',
    board: 'BREAKFAST', freeCancellation: true, description: '', sizeM2: null, active: true, ratePeriods: []
  };
}

@Component({
  selector: 'th-partner-hotel-edit',
  standalone: true,
  imports: [FormsModule, RouterLink, MoneyPipe, PeriodsEditorComponent, HotelDetailComponent],
  templateUrl: './partner-hotel-edit.component.html',
  styleUrl: './partner-hotel-edit.component.scss'
})
export class PartnerHotelEditComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  private readonly routeGuestHouses = inject(ActivatedRoute).snapshot.data['guestHouses'] === true;
  readonly hotelTypes = entries(HOTEL_TYPE_LABELS);
  readonly amenityOptions = entries(AMENITY_LABELS);
  readonly roomCategories = entries(ROOM_CATEGORY_LABELS);
  readonly boards = entries(BOARD_LABELS);
  readonly photoCategories = entries(PHOTO_CATEGORY_LABELS);
  readonly roomLabels = ROOM_CATEGORY_LABELS;
  readonly boardLabels = BOARD_LABELS;
  readonly photoLabels = PHOTO_CATEGORY_LABELS;

  readonly id = signal<number | null>(null);
  readonly hotel = signal<PartnerHotel | null>(null);
  readonly destinations = signal<Destination[]>([]);
  readonly tab = signal<Tab>('fiche');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  draft: HotelDraft = {
    name: '', destinationId: null, type: 'HOTEL', stars: 3, address: '', locationLabel: '', latitude: null, longitude: null,
    description: '', services: '', practicalInfo: '', checkInTime: '14:00', checkOutTime: '12:00', amenities: []
  };

  uploadCategory: PhotoCategory = 'HOTEL';
  uploadRoomId: number | null = null;
  readonly uploading = signal(0);
  readonly photos = signal<HotelPhoto[]>([]);

  readonly rooms = signal<RoomTypeDef[]>([]);
  room: RoomDraft | null = null;

  availRoomId: number | null = null;
  availFrom = addDays(0);
  availTo = addDays(60);
  readonly calendar = signal<AvailabilityDay[]>([]);
  rangeFrom = addDays(0);
  rangeTo = addDays(7);
  rangeAvailable: number | null = 0;

  readonly isNew = computed(() => this.id() === null);
  readonly guestHouse = computed(() => (this.hotel() ? this.hotel()!.type === 'DAR' : this.routeGuestHouses));
  readonly base = computed(() => (this.guestHouse() ? '/partenaire/maisons-hotes' : '/partenaire/hotels'));
  readonly noun = computed(() => (this.guestHouse() ? 'maison d\'hôtes' : 'hôtel'));
  readonly published = computed(() => this.hotel()?.status === 'PUBLISHED');
  readonly missing = computed(() => {
    const todo: string[] = [];
    if (!this.photos().length) {
      todo.push('ajoutez au moins une photo (onglet Photos)');
    }
    if (!this.rooms().some((r) => r.active)) {
      todo.push('ajoutez au moins une chambre avec son tarif (onglet Chambres et tarifs)');
    }
    return todo;
  });

  constructor() {
    const param = inject(ActivatedRoute).snapshot.paramMap.get('id');
    this.api.destinations().subscribe({ next: (d) => this.destinations.set(d), error: () => undefined });
    if (this.routeGuestHouses) {
      this.draft.type = 'DAR';
      this.draft.stars = 0;
    }
    if (param && param !== 'nouveau') {
      this.id.set(Number(param));
      this.reload();
    } else {
      this.loading.set(false);
    }
  }

  private reload(): void {
    const id = this.id();
    if (id === null) return;
    this.loading.set(true);
    this.api.myHotel(id).subscribe({
      next: (h) => this.apply(h),
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  private apply(h: PartnerHotel): void {
    this.hotel.set(h);
    this.photos.set(h.photos);
    this.rooms.set(h.roomTypes);
    this.draft = {
      name: h.name, destinationId: h.destinationId, type: h.type, stars: h.stars, address: h.address ?? '',
      locationLabel: h.locationLabel ?? '', latitude: h.latitude ?? null, longitude: h.longitude ?? null,
      description: h.description ?? '', services: h.services ?? '', practicalInfo: h.practicalInfo ?? '',
      checkInTime: h.checkInTime ?? '', checkOutTime: h.checkOutTime ?? '', amenities: [...h.amenities]
    };
    if (this.availRoomId === null && h.roomTypes.length) {
      this.availRoomId = h.roomTypes[0].id;
    }
    this.loading.set(false);
  }

  select(tab: Tab): void {
    this.tab.set(tab);
    this.error.set(null);
    this.notice.set(null);
    if (tab === 'dispo') {
      this.loadCalendar();
    }
  }

  toggleAmenity(a: string): void {
    this.draft.amenities = this.draft.amenities.includes(a)
      ? this.draft.amenities.filter((x) => x !== a)
      : [...this.draft.amenities, a];
  }

  saveHotel(): void {
    if (!this.draft.name.trim() || !this.draft.destinationId) {
      this.error.set('Le nom et la destination sont obligatoires.');
      return;
    }
    const payload = {
      ...this.draft,
      checkInTime: this.draft.checkInTime || null,
      checkOutTime: this.draft.checkOutTime || null
    };
    this.saving.set(true);
    this.error.set(null);
    const id = this.id();
    const request = id === null ? this.api.createMyHotel(payload) : this.api.updateMyHotel(id, payload);
    request.subscribe({
      next: (h) => {
        this.saving.set(false);
        if (id === null) {
          this.router.navigate([h.type === 'DAR' ? '/partenaire/maisons-hotes' : '/partenaire/hotels', h.id], { replaceUrl: true });
          this.id.set(h.id);
          this.apply(h);
          this.notice.set((h.type === 'DAR' ? 'Maison d\'hôtes créée' : 'Hôtel créé') + '. Ajoutez maintenant vos photos et vos chambres.');
          this.tab.set('photos');
        } else {
          this.apply(h);
          this.notice.set('Fiche enregistrée.');
        }
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(errorMessage(e));
      }
    });
  }

  setStatus(publish: boolean): void {
    const id = this.id();
    if (id === null) return;
    this.api.setMyHotelStatus(id, publish ? 'PUBLISHED' : 'DRAFT').subscribe({
      next: (h) => {
        this.apply(h);
        this.notice.set(publish ? 'Votre hôtel est publié sur le site.' : 'Votre hôtel est repassé en brouillon.');
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  onFiles(input: HTMLInputElement): void {
    const id = this.id();
    const files = Array.from(input.files ?? []);
    if (id === null || !files.length) return;
    this.error.set(null);
    this.uploading.set(files.length);
    for (const file of files) {
      this.api.uploadHotelPhoto(id, file, this.uploadCategory, this.uploadCategory === 'ROOM' ? this.uploadRoomId : null).subscribe({
        next: (p) => {
          this.photos.update((list) => [...list, p]);
          this.uploading.update((n) => n - 1);
          if (p.main) {
            this.hotel.update((h) => (h ? { ...h, imageUrl: p.url } : h));
          }
        },
        error: (e) => {
          this.error.set(`${file.name} : ${errorMessage(e)}`);
          this.uploading.update((n) => n - 1);
        }
      });
    }
    input.value = '';
  }

  savePhoto(p: HotelPhoto): void {
    const id = this.id();
    if (id === null) return;
    this.api.updateHotelPhoto(id, p.id, { category: p.category, caption: p.caption || null, roomTypeId: p.category === 'ROOM' ? p.roomTypeId ?? null : null })
      .subscribe({ next: (u) => this.photos.update((list) => list.map((x) => (x.id === u.id ? u : x))), error: (e) => this.error.set(errorMessage(e)) });
  }

  setMain(p: HotelPhoto): void {
    const id = this.id();
    if (id === null) return;
    this.api.setMainHotelPhoto(id, p.id).subscribe({ next: (list) => this.photos.set(list), error: (e) => this.error.set(errorMessage(e)) });
  }

  move(index: number, step: number): void {
    const id = this.id();
    const list = [...this.photos()];
    const target = index + step;
    if (id === null || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    this.photos.set(list);
    this.api.reorderHotelPhotos(id, list.map((p) => p.id)).subscribe({ error: (e) => this.error.set(errorMessage(e)) });
  }

  deletePhoto(p: HotelPhoto): void {
    const id = this.id();
    if (id === null || !confirm('Supprimer cette photo ?')) return;
    this.api.deleteHotelPhoto(id, p.id).subscribe({ next: (list) => this.photos.set(list), error: (e) => this.error.set(errorMessage(e)) });
  }

  newRoom(): void {
    this.room = emptyRoom();
  }

  editRoom(r: RoomTypeDef): void {
    this.room = {
      id: r.id, category: r.category, name: r.name, capacity: r.capacity, quantity: r.quantity, price: r.price,
      currency: r.currency, board: r.board, freeCancellation: r.freeCancellation, description: r.description ?? '',
      sizeM2: r.sizeM2 ?? null, active: r.active, ratePeriods: r.ratePeriods.map((p) => ({ ...p }))
    };
  }

  onCategory(): void {
    if (!this.room) return;
    const cap = CAPACITY[this.room.category];
    if (cap) {
      this.room.capacity = cap;
    }
    if (!this.room.id) {
      this.room.name = 'Chambre ' + ROOM_CATEGORY_LABELS[this.room.category].toLowerCase();
    }
  }

  saveRoom(): void {
    const id = this.id();
    const r = this.room;
    if (id === null || !r) return;
    if (!r.name.trim() || !r.price || r.price <= 0) {
      this.error.set('Le nom et le tarif de base de la chambre sont obligatoires.');
      return;
    }
    const payload = { ...r, ratePeriods: r.ratePeriods.map((p) => ({ ...p, price: Number(p.price) })) };
    this.saving.set(true);
    this.error.set(null);
    const request = r.id ? this.api.updateRoomType(id, r.id, payload) : this.api.createRoomType(id, payload);
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.rooms.update((list) => (r.id ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved]));
        if (this.availRoomId === null) {
          this.availRoomId = saved.id;
        }
        this.room = null;
        this.notice.set('Chambre enregistrée.');
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(errorMessage(e));
      }
    });
  }

  reactivateRoom(r: RoomTypeDef): void {
    const id = this.id();
    if (id === null) return;
    this.api.updateRoomType(id, r.id, { ...r, description: r.description ?? '', active: true }).subscribe({
      next: (saved) => {
        this.rooms.update((list) => list.map((x) => (x.id === saved.id ? saved : x)));
        this.notice.set('Chambre remise en vente.');
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  deleteRoom(r: RoomTypeDef): void {
    const id = this.id();
    if (id === null || !confirm(`Supprimer « ${r.name} » ?`)) return;
    this.api.deleteRoomType(id, r.id).subscribe({
      next: (res) => {
        if (res.deleted) {
          this.rooms.update((list) => list.filter((x) => x.id !== r.id));
          this.notice.set('Chambre supprimée.');
        } else {
          this.rooms.update((list) => list.map((x) => (x.id === r.id ? { ...x, active: false } : x)));
          this.notice.set(res.message ?? 'Chambre retirée de la vente.');
        }
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  loadCalendar(): void {
    const id = this.id();
    if (id === null || this.availRoomId === null) return;
    this.api.roomAvailability(id, this.availRoomId, this.availFrom, this.availTo).subscribe({
      next: (days) => this.calendar.set(days),
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  applyRange(reset = false): void {
    const id = this.id();
    if (id === null || this.availRoomId === null) return;
    if (this.rangeTo < this.rangeFrom) {
      this.error.set('La date de fin doit suivre la date de début.');
      return;
    }
    const available = reset || this.rangeAvailable === null || (this.rangeAvailable as unknown) === '' ? null : Number(this.rangeAvailable);
    this.api.setRoomAvailability(id, this.availRoomId, { from: this.rangeFrom, to: this.rangeTo, available }).subscribe({
      next: () => {
        this.notice.set(available === null ? 'Stock habituel rétabli sur ces dates.' : available === 0 ? 'Dates fermées à la vente.' : `${available} chambre(s) ouvertes à la vente sur ces dates.`);
        this.loadCalendar();
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  roomName(id: number | null | undefined): string {
    return this.rooms().find((r) => r.id === id)?.name ?? '';
  }
}
