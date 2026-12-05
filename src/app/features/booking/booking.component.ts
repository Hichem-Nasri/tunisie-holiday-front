import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { BookingQuote, OfferType, PaymentMethod } from '../../core/models';
import { errorMessage } from '../../core/errors';
import { MoneyPipe } from '../../shared/money.pipe';

const TYPES: OfferType[] = ['CAR', 'HOTEL', 'RENTAL', 'ACTIVITY'];

function isoDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'th-booking',
  standalone: true,
  imports: [FormsModule, RouterLink, MoneyPipe, DatePipe],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.scss'
})
export class BookingComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly type = signal<OfferType>('CAR');
  readonly offerId = signal(0);
  readonly quote = signal<BookingQuote | null>(null);
  readonly loading = signal(true);
  readonly quoteError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);
  readonly submitting = signal(false);

  stay = {
    startDate: isoDate(7),
    endDate: isoDate(10),
    startTime: '10:00',
    endTime: '10:00',
    guests: 2,
    rooms: 1,
    pickupCode: '',
    returnCode: ''
  };

  customer = { name: '', email: '', phone: '', message: '' };
  payment: PaymentMethod = 'ONSITE';
  accepted = false;

  readonly hasEnd = computed(() => this.type() !== 'ACTIVITY');
  readonly hasTimes = computed(() => this.type() === 'CAR');
  readonly guestsLabel = computed(() => (this.type() === 'ACTIVITY' ? 'Participants' : 'Voyageurs'));
  readonly backLink = computed(() => {
    switch (this.type()) {
      case 'CAR': return '/voitures';
      case 'HOTEL': return '/hotels';
      case 'RENTAL': return '/locations';
      default: return '/loisirs';
    }
  });

  constructor() {
    const route = inject(ActivatedRoute);
    const params = route.snapshot.paramMap;
    const q = route.snapshot.queryParamMap;
    const type = (params.get('type') ?? '').toUpperCase() as OfferType;
    this.type.set(TYPES.includes(type) ? type : 'CAR');
    this.offerId.set(Number(params.get('id')));
    if (type === 'ACTIVITY') {
      this.stay.guests = 1;
    }
    this.stay.startDate = q.get('startDate') ?? this.stay.startDate;
    this.stay.endDate = q.get('endDate') ?? this.stay.endDate;
    this.stay.startTime = q.get('startTime') ?? this.stay.startTime;
    this.stay.endTime = q.get('endTime') ?? this.stay.endTime;
    this.stay.guests = Number(q.get('guests')) || this.stay.guests;
    this.stay.rooms = Number(q.get('rooms')) || this.stay.rooms;
    this.stay.pickupCode = q.get('pickupCode') ?? '';
    this.stay.returnCode = q.get('returnCode') ?? '';
    this.refresh(true);
  }

  returnText(): string | null {
    const q = this.quote();
    if (!q || this.type() !== 'CAR' || !q.returnCode || q.returnCode === q.pickupCode) {
      return null;
    }
    return q.pickupChoices.find((c) => c.code === q.returnCode)?.label ?? null;
  }

  refresh(track = false): void {
    this.loading.set(true);
    this.quoteError.set(null);
    const t = this.type();
    this.api
      .bookingQuote({
        type: t,
        offerId: this.offerId(),
        startDate: this.stay.startDate,
        endDate: this.hasEnd() ? this.stay.endDate : null,
        startTime: this.hasTimes() ? this.stay.startTime : null,
        endTime: this.hasTimes() ? this.stay.endTime : null,
        guests: t === 'CAR' ? null : this.stay.guests,
        rooms: t === 'HOTEL' ? this.stay.rooms : null,
        pickupCode: t === 'CAR' ? this.stay.pickupCode : null,
        returnCode: t === 'CAR' ? this.stay.returnCode : null,
        track
      })
      .subscribe({
        next: (q) => {
          this.quote.set(q);
          if (q.pickupCode) {
            this.stay.pickupCode = q.pickupCode;
          }
          if (q.returnCode) {
            this.stay.returnCode = q.returnCode;
          }
          if (!q.onlinePaymentAvailable) {
            this.payment = 'ONSITE';
          }
          this.loading.set(false);
        },
        error: (e) => {
          this.quoteError.set(errorMessage(e));
          this.loading.set(false);
          if ((this.stay.pickupCode || this.stay.returnCode) && track) {
            this.stay.pickupCode = '';
            this.stay.returnCode = '';
            this.refresh();
          }
        }
      });
  }

  submit(): void {
    const q = this.quote();
    if (!q) return;
    if (!this.customer.name.trim() || !this.customer.email.trim() || this.customer.phone.trim().length < 6) {
      this.submitError.set('Indiquez votre nom, votre e-mail et votre téléphone.');
      return;
    }
    if (!this.accepted) {
      this.submitError.set('Merci d\'accepter les conditions de réservation.');
      return;
    }
    this.submitting.set(true);
    this.submitError.set(null);
    const t = this.type();
    this.api
      .createBooking({
        offerType: t,
        offerId: this.offerId(),
        startDate: this.stay.startDate,
        endDate: this.hasEnd() ? this.stay.endDate : null,
        startTime: this.hasTimes() ? this.stay.startTime : null,
        endTime: this.hasTimes() ? this.stay.endTime : null,
        guests: t === 'CAR' ? null : this.stay.guests,
        rooms: t === 'HOTEL' ? this.stay.rooms : null,
        pickupCode: t === 'CAR' ? this.stay.pickupCode : null,
        returnCode: t === 'CAR' ? this.stay.returnCode : null,
        customerName: this.customer.name.trim(),
        customerEmail: this.customer.email.trim(),
        customerPhone: this.customer.phone.trim(),
        customerMessage: this.customer.message.trim() || null,
        paymentMethod: this.payment
      })
      .subscribe({
        next: (b) => {
          if (b.checkoutUrl) {
            window.location.href = b.checkoutUrl;
            return;
          }
          this.router.navigate(['/reservation', b.reference], { queryParams: { token: b.accessToken } });
        },
        error: (e) => {
          this.submitting.set(false);
          this.submitError.set(errorMessage(e));
        }
      });
  }
}
