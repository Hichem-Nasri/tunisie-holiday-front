import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { CurrencyService } from '../../core/currency.service';
import { AuthService } from '../../core/auth.service';
import { Router } from '@angular/router';
import { AdminRental, AdminBooking, AdminBookings, AdminStats, BookingStatus, Currency, CommissionCategory, Destination, Hotel, HotelStatus, Partner, PartnerStatus, PlatformSettings } from '../../core/models';
import { MoneyPipe } from '../../shared/money.pipe';
import { errorMessage } from '../../core/errors';
import { LabelPipe } from '../../shared/label.pipe';
import { ClickChartComponent } from '../../shared/click-chart.component';

type Tab = 'overview' | 'bookings' | 'partners' | 'hotels' | 'rentals' | 'settings' | 'destinations' | 'currencies';

@Component({
  selector: 'th-admin',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, LabelPipe, ClickChartComponent, MoneyPipe],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss'
})
export class AdminComponent {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly currencyService = inject(CurrencyService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly tab = signal<Tab>('overview');
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly stats = signal<AdminStats | null>(null);
  readonly partners = signal<Partner[]>([]);
  readonly partnerFilter = signal<PartnerStatus | ''>('PENDING');
  readonly destinations = signal<Destination[]>([]);
  readonly currencies = signal<Currency[]>([]);
  readonly rateDrafts = signal<Record<string, number>>({});
  readonly editingDestination = signal<number | null | 'new'>(null);
  readonly bookingData = signal<AdminBookings | null>(null);
  readonly hotels = signal<Hotel[]>([]);
  readonly hotelQuery = signal('');
  readonly hotelOwners = signal<Partner[]>([]);
  readonly settings = signal<PlatformSettings | null>(null);
  readonly rentals = signal<AdminRental[]>([]);
  readonly savingSettings = signal(false);
  readonly commissionTypes: { type: CommissionCategory; label: string }[] = [
    { type: 'HOTEL', label: 'Hôtels' },
    { type: 'GUEST_HOUSE', label: 'Maisons d\'hôtes' },
    { type: 'CAR', label: 'Location de voitures' },
    { type: 'RENTAL', label: 'Locations de vacances' },
    { type: 'ACTIVITY', label: 'Loisirs' }
  ];
  readonly grantDays = signal(30);
  readonly bookingStatusLabels: Record<BookingStatus, string> = {
    AWAITING_PAYMENT: 'Paiement en cours',
    PENDING: 'À confirmer',
    CONFIRMED: 'Confirmée',
    REJECTED: 'Refusée',
    CANCELLED: 'Annulée',
    COMPLETED: 'Terminée'
  };

  readonly destinationForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]{2,120}$/)]],
    region: [''],
    tagline: [''],
    description: [''],
    imageUrl: [''],
    airportCode: [''],
    popular: [false],
    sortOrder: [0]
  });

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Vue d\'ensemble' },
    { id: 'bookings', label: 'Réservations' },
    { id: 'partners', label: 'Partenaires' },
    { id: 'hotels', label: 'Hôtels & maisons d\'hôtes' },
    { id: 'rentals', label: 'Locations' },
    { id: 'settings', label: 'Commissions & abonnement' },
    { id: 'destinations', label: 'Destinations' },
    { id: 'currencies', label: 'Devises' }
  ];

  constructor() {
    this.loadStats();
    this.loadPartners();
    this.loadDestinations();
    this.loadCurrencies();
  }

  select(tab: Tab): void {
    this.tab.set(tab);
    this.error.set(null);
    this.notice.set(null);
    if (tab === 'bookings') {
      this.loadBookings();
    }
    if (tab === 'hotels') {
      this.loadHotels();
    }
    if (tab === 'settings') {
      this.loadSettings();
    }
    if (tab === 'rentals') {
      this.api.adminRentals().subscribe({ next: (r) => this.rentals.set(r), error: (e) => this.error.set(errorMessage(e)) });
    }
  }

  loadBookings(): void {
    this.api.adminBookings().subscribe({ next: (b) => this.bookingData.set(b), error: (e) => this.error.set(errorMessage(e)) });
  }

  settle(b: AdminBooking): void {
    this.api.settleBooking(b.id).subscribe({ next: (d) => this.bookingData.set(d), error: (e) => this.error.set(errorMessage(e)) });
  }

  settleLabel(b: AdminBooking): string | null {
    if (b.status !== 'CONFIRMED' && b.status !== 'COMPLETED') return null;
    if (b.paymentMethod === 'ONLINE') {
      return b.paymentStatus === 'PAID' ? (b.settledAt ? 'Reversé' : 'À reverser') : null;
    }
    return b.status === 'COMPLETED' ? (b.settledAt ? 'Commission encaissée' : 'Commission à encaisser') : null;
  }

  loadStats(): void {
    this.api.adminStats().subscribe({ next: (s) => this.stats.set(s), error: (e) => this.error.set(errorMessage(e)) });
  }

  loadPartners(): void {
    const status = this.partnerFilter() || undefined;
    this.api.adminPartners(status).subscribe({ next: (p) => this.partners.set(p), error: (e) => this.error.set(errorMessage(e)) });
  }

  onPartnerFilter(value: string): void {
    this.partnerFilter.set(value as PartnerStatus | '');
    this.loadPartners();
  }

  setStatus(partner: Partner, status: PartnerStatus): void {
    this.api.adminSetPartnerStatus(partner.id, status).subscribe({
      next: (updated) => {
        const filter = this.partnerFilter();
        this.partners.update((list) =>
          filter && updated.status !== filter ? list.filter((p) => p.id !== updated.id) : list.map((p) => (p.id === updated.id ? updated : p))
        );
        this.notice.set(`${updated.name} : ${updated.status === 'ACTIVE' ? 'compte activé' : updated.status === 'VALIDATED' ? 'compte validé, en attente du paiement de l\'abonnement' : updated.status === 'SUSPENDED' ? 'compte suspendu' : 'remis en attente'}.`);
        this.loadStats();
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  loadDestinations(): void {
    this.api.destinations().subscribe({ next: (d) => this.destinations.set(d), error: (e) => this.error.set(errorMessage(e)) });
  }

  editDestination(d: Destination | null): void {
    this.editingDestination.set(d ? d.id : 'new');
    this.destinationForm.reset({
      name: d?.name ?? '',
      slug: d?.slug ?? '',
      region: d?.region ?? '',
      tagline: d?.tagline ?? '',
      description: d?.description ?? '',
      imageUrl: d?.imageUrl ?? '',
      airportCode: d?.airportCode ?? '',
      popular: d?.popular ?? false,
      sortOrder: d?.sortOrder ?? this.destinations().length + 1
    });
  }

  saveDestination(): void {
    if (this.destinationForm.invalid) {
      this.destinationForm.markAllAsTouched();
      this.error.set('Nom et slug (minuscules, chiffres et tirets) obligatoires.');
      return;
    }
    const v = this.destinationForm.getRawValue();
    const payload = { ...v, airportCode: v.airportCode ? v.airportCode.toUpperCase() : null, sortOrder: +v.sortOrder };
    const id = this.editingDestination();
    const request = id === 'new' || id === null ? this.api.adminCreateDestination(payload) : this.api.adminUpdateDestination(id, payload);
    request.subscribe({
      next: () => {
        this.editingDestination.set(null);
        this.error.set(null);
        this.notice.set('Destination enregistrée.');
        this.loadDestinations();
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  loadCurrencies(): void {
    this.api.currencies().subscribe({
      next: (c) => {
        this.currencies.set(c);
        this.rateDrafts.set(Object.fromEntries(c.map((x) => [x.code, x.rateToTnd])));
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  setDraft(code: string, value: string): void {
    this.rateDrafts.update((d) => ({ ...d, [code]: +value }));
  }

  saveRate(code: string): void {
    const rate = this.rateDrafts()[code];
    if (!rate || rate <= 0) {
      this.error.set('Le taux doit être positif.');
      return;
    }
    this.api.adminUpdateRate(code, rate).subscribe({
      next: () => {
        this.notice.set(`Taux ${code} mis à jour.`);
        this.loadCurrencies();
        this.currencyService.currencies.update((list) => list.map((c) => (c.code === code ? { ...c, rateToTnd: rate } : c)));
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  loadHotels(): void {
    this.api.adminHotels(this.hotelQuery() || undefined).subscribe({
      next: (list) => this.hotels.set(list),
      error: (e) => this.error.set(errorMessage(e))
    });
    if (!this.hotelOwners().length) {
      this.api.adminPartners('ACTIVE').subscribe({
        next: (list) => this.hotelOwners.set(list.filter((p) => p.type === 'HOTEL' || p.type === 'AGENCY' || p.type === 'HOST')),
        error: (e) => this.error.set(errorMessage(e))
      });
    }
  }

  onHotelQuery(value: string): void {
    this.hotelQuery.set(value.trim());
    this.loadHotels();
  }

  assignHotel(hotel: Hotel, ownerValue: string | null, status: HotelStatus | null): void {
    const ownerId = ownerValue === null ? hotel.ownerId ?? null : ownerValue ? Number(ownerValue) : null;
    this.api.adminAssignHotel(hotel.id, ownerId, status ?? hotel.status).subscribe({
      next: (updated) => {
        this.hotels.update((list) => list.map((h) => (h.id === updated.id ? updated : h)));
        this.notice.set(`« ${updated.name} » mis à jour.`);
        this.error.set(null);
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  loadSettings(): void {
    this.api.adminSettings().subscribe({
      next: (s) => this.settings.set(s),
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  setCommission(type: CommissionCategory, value: string): void {
    const percent = Number(value);
    this.settings.update((s) => (s ? { ...s, commissionPercents: { ...s.commissionPercents, [type]: percent } } : s));
  }

  patchSettings(patch: Partial<PlatformSettings>): void {
    this.settings.update((s) => (s ? { ...s, ...patch } : s));
  }

  saveSettings(): void {
    const s = this.settings();
    if (!s) {
      return;
    }
    const invalid = this.commissionTypes.some(({ type }) => {
      const v = s.commissionPercents[type];
      return v === undefined || v === null || isNaN(v) || v < 0 || v > 100;
    });
    if (invalid || isNaN(s.subscriptionPrice) || s.subscriptionPrice < 0 || !(s.subscriptionDays >= 1)) {
      this.error.set('Vérifiez les valeurs : commissions entre 0 et 100 %, prix positif, durée d\'au moins 1 jour.');
      return;
    }
    this.savingSettings.set(true);
    this.api.adminUpdateSettings({
      commissionPercents: s.commissionPercents,
      subscriptionEnabled: s.subscriptionEnabled,
      subscriptionPrice: s.subscriptionPrice,
      subscriptionDays: s.subscriptionDays
    }).subscribe({
      next: (updated) => {
        this.settings.set(updated);
        this.savingSettings.set(false);
        this.error.set(null);
        this.notice.set('Réglages enregistrés. Les nouvelles commissions s\'appliquent aux prochaines réservations.');
      },
      error: (e) => {
        this.savingSettings.set(false);
        this.error.set(errorMessage(e));
      }
    });
  }

  setPartnerCommission(partner: Partner, value: string): void {
    const trimmed = value.trim();
    const percent = trimmed === '' ? null : Number(trimmed);
    if (percent !== null && (isNaN(percent) || percent < 0 || percent > 100)) {
      this.error.set('La commission doit être comprise entre 0 et 100 %.');
      return;
    }
    this.api.adminSetPartnerCommission(partner.id, percent).subscribe({
      next: (updated) => {
        this.partners.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        this.error.set(null);
        this.notice.set(percent === null
          ? `${updated.name} : taux de la rubrique appliqué.`
          : `${updated.name} : commission de ${percent} % sur ses prochaines réservations.`);
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  setHotelFeatured(hotel: Hotel, featured: boolean): void {
    this.api.adminSetHotelFeatured(hotel.id, featured).subscribe({
      next: (updated) => this.hotels.update((list) => list.map((h) => (h.id === updated.id ? updated : h))),
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  setRentalFeatured(rental: AdminRental, featured: boolean): void {
    this.api.adminSetRentalFeatured(rental.id, featured).subscribe({
      next: () => this.rentals.update((list) => list.map((r) => (r.id === rental.id ? { ...r, featured } : r))),
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  editRental(rental: AdminRental): void {
    this.api.adminImpersonate(rental.partnerId).subscribe({
      next: (res) => {
        this.auth.impersonate(res);
        this.router.navigate(['/partenaire/offres', 'locations']);
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  manageListings(partner: Partner): void {
    this.api.adminImpersonate(partner.id).subscribe({
      next: (res) => {
        this.auth.impersonate(res);
        this.router.navigate(['/partenaire']);
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  editHotel(hotel: Hotel): void {
    if (!hotel.ownerId) {
      this.error.set('Attribuez d\'abord un partenaire à cet établissement.');
      return;
    }
    this.api.adminImpersonate(hotel.ownerId).subscribe({
      next: (res) => {
        this.auth.impersonate(res);
        this.router.navigate([hotel.type === 'DAR' ? '/partenaire/maisons-hotes' : '/partenaire/hotels', hotel.id]);
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  grantSubscription(partner: Partner): void {
    const days = this.grantDays();
    if (!(days >= 1)) {
      return;
    }
    this.api.adminGrantSubscription(partner.id, days, null).subscribe({
      next: (updated) => {
        this.partners.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        this.notice.set(`${updated.name} : abonnement prolongé de ${days} jours.`);
        this.loadStats();
      },
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  ratePercent(rate?: number | null): string {
    return rate == null ? '' : (rate * 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
  }
}
