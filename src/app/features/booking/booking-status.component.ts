import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Booking, BookingStatus } from '../../core/models';
import { errorMessage } from '../../core/errors';
import { MoneyPipe } from '../../shared/money.pipe';

const STATUS: Record<BookingStatus, { label: string; tone: string; text: string }> = {
  AWAITING_PAYMENT: { label: 'Paiement en attente', tone: 'badge-orange', text: 'Votre paiement n\'est pas encore finalisé. Vous pouvez le reprendre ci-dessous.' },
  PENDING: { label: 'En attente de confirmation', tone: 'badge-blue', text: 'Votre demande est transmise au partenaire, qui va la confirmer très rapidement. Vous recevrez un e-mail.' },
  CONFIRMED: { label: 'Confirmée', tone: 'badge-green', text: 'Votre réservation est confirmée. Bon voyage !' },
  REJECTED: { label: 'Non disponible', tone: 'badge-red', text: 'Le partenaire n\'a pas pu accepter cette réservation.' },
  CANCELLED: { label: 'Annulée', tone: 'badge-gray', text: 'Cette réservation est annulée.' },
  COMPLETED: { label: 'Terminée', tone: 'badge-gray', text: 'Merci d\'avoir réservé avec Tunisie-Holidays.com.' }
};

@Component({
  selector: 'th-booking-status',
  standalone: true,
  imports: [RouterLink, MoneyPipe, DatePipe],
  template: `
    <div class="container status-page">
      @if (loading() && !booking()) {
        <div class="skeleton" style="height: 320px"></div>
      }
      @if (booking(); as b) {
        <div class="card status-card">
          @if (paymentCancelled() && b.status === 'AWAITING_PAYMENT') {
            <div class="alert alert-info">Le paiement a été interrompu. Votre réservation n'est pas encore envoyée au partenaire.</div>
          }
          <div class="head">
            <div>
              <div class="muted small">Réservation</div>
              <h1>{{ b.reference }}</h1>
            </div>
            <span class="badge" [class]="'badge ' + status().tone">{{ status().label }}</span>
          </div>
          <p>{{ status().text }}</p>
          @if (b.partnerNote) {
            <div class="note"><strong>Message de {{ b.partnerName }} :</strong> {{ b.partnerNote }}</div>
          }
          @if (b.paymentStatus === 'REFUNDED') {
            <div class="alert alert-success">Votre paiement est remboursé intégralement (délai bancaire de 5 à 10 jours).</div>
          }
          <dl class="recap">
            <dt>Offre</dt><dd>{{ b.offerLabel }} <span class="muted">— {{ b.partnerName }}</span></dd>
            @if (b.locationLabel) { <dt>Lieu</dt><dd>{{ b.locationLabel }}</dd> }
            @if (b.returnLabel) { <dt>Retour</dt><dd>{{ b.returnLabel }}</dd> }
            <dt>{{ b.endDate ? 'Du' : 'Le' }}</dt><dd>{{ b.startDate | date: 'EEEE d MMMM y' }}{{ b.startTime ? ' à ' + b.startTime.slice(0, 5) : '' }}</dd>
            @if (b.endDate) { <dt>Au</dt><dd>{{ b.endDate | date: 'EEEE d MMMM y' }}{{ b.endTime ? ' à ' + b.endTime.slice(0, 5) : '' }}</dd> }
            <dt>Client</dt><dd>{{ b.customerName }}</dd>
            <dt>Montant</dt><dd><strong>{{ b.totalAmount | money: b.currency: 2 }}</strong></dd>
            <dt>Paiement</dt>
            <dd>
              @if (b.paymentMethod === 'ONLINE') {
                En ligne par carte{{ b.onlineAmount ? ' (' + (b.onlineAmount | money: b.onlineCurrency ?? 'EUR': 2) + ')' : '' }}
                — {{ b.paymentStatus === 'PAID' ? 'payé' : b.paymentStatus === 'REFUNDED' ? 'remboursé' : 'non payé' }}
              } @else {
                Sur place
              }
            </dd>
          </dl>
          @if (error()) {
            <div class="alert alert-error" role="alert">{{ error() }}</div>
          }
          <div class="actions">
            @if (b.status === 'AWAITING_PAYMENT') {
              <button type="button" class="btn btn-primary" (click)="pay()" [disabled]="busy()">Payer maintenant</button>
            }
            @if (b.status === 'PENDING' || b.status === 'AWAITING_PAYMENT') {
              @if (confirmCancel()) {
                <span class="small">Annuler la réservation ?</span>
                <button type="button" class="btn btn-danger" (click)="cancel()" [disabled]="busy()">Oui, annuler</button>
                <button type="button" class="btn btn-ghost" (click)="confirmCancel.set(false)">Non</button>
              } @else {
                <button type="button" class="btn btn-ghost" (click)="confirmCancel.set(true)">Annuler la réservation</button>
              }
            }
            <a class="btn btn-ghost" routerLink="/">Retour à l'accueil</a>
          </div>
          <p class="muted small">Conservez ce lien : il permet de suivre votre réservation. Une question ? Écrivez à partenariat&#64;tunisie-holidays.com en indiquant votre référence.</p>
        </div>
      }
      @if (!loading() && !booking()) {
        <div class="card empty">
          <h1>Réservation introuvable</h1>
          <p class="muted">{{ error() || 'Vérifiez le lien reçu par e-mail.' }}</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .status-page { padding-top: 32px; padding-bottom: 56px; max-width: 760px; }
    .status-card { padding: 28px; display: flex; flex-direction: column; gap: 14px; }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    h1 { font-size: 30px; font-weight: 900; letter-spacing: .02em; }
    .note { background: #FBFCFE; border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; }
    .recap { display: grid; grid-template-columns: 110px 1fr; gap: 8px 16px; margin: 4px 0; }
    .recap dt { color: var(--muted); }
    .recap dd { margin: 0; }
    .recap dd:first-letter { text-transform: uppercase; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  `]
})
export class BookingStatusComponent {
  private readonly api = inject(ApiService);
  private readonly reference: string;
  private readonly token: string;

  readonly booking = signal<Booking | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly confirmCancel = signal(false);
  readonly paymentCancelled = signal(false);
  readonly status = computed(() => STATUS[this.booking()?.status ?? 'PENDING']);

  constructor() {
    const route = inject(ActivatedRoute).snapshot;
    this.reference = route.paramMap.get('reference') ?? '';
    this.token = route.queryParamMap.get('token') ?? '';
    const payment = route.queryParamMap.get('paiement');
    this.paymentCancelled.set(payment === 'annule');
    this.load(payment === 'ok' ? 4 : 0);
  }

  private load(retries: number): void {
    this.api.booking(this.reference, this.token).subscribe({
      next: (b) => {
        this.booking.set(b);
        this.loading.set(false);
        if (b.status === 'AWAITING_PAYMENT' && retries > 0) {
          setTimeout(() => this.load(retries - 1), 2500);
        }
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  pay(): void {
    this.busy.set(true);
    this.api.retryBookingPayment(this.reference, this.token).subscribe({
      next: (b) => {
        if (b.checkoutUrl) {
          window.location.href = b.checkoutUrl;
        } else {
          this.booking.set(b);
          this.busy.set(false);
        }
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      }
    });
  }

  cancel(): void {
    this.busy.set(true);
    this.api.cancelBooking(this.reference, this.token).subscribe({
      next: (b) => {
        this.booking.set(b);
        this.busy.set(false);
        this.confirmCancel.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      }
    });
  }
}
