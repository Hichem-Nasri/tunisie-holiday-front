import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { BookingStatus, PartnerBooking } from '../../core/models';
import { errorMessage } from '../../core/errors';
import { MoneyPipe } from '../../shared/money.pipe';
import { PartnerBookingsStore } from './partner-bookings.store';

type Filter = 'TODO' | 'UPCOMING' | 'ALL';
type Action = 'confirm' | 'reject' | 'complete' | 'cancel';

const STATUS_LABELS: Record<BookingStatus, { label: string; tone: string }> = {
  AWAITING_PAYMENT: { label: 'Paiement en cours', tone: 'badge-gray' },
  PENDING: { label: 'À confirmer', tone: 'badge-orange' },
  CONFIRMED: { label: 'Confirmée', tone: 'badge-green' },
  REJECTED: { label: 'Refusée', tone: 'badge-red' },
  CANCELLED: { label: 'Annulée', tone: 'badge-gray' },
  COMPLETED: { label: 'Terminée', tone: 'badge-blue' }
};

@Component({
  selector: 'th-partner-bookings',
  standalone: true,
  imports: [DatePipe, FormsModule, MoneyPipe],
  template: `
    <div class="head">
      <h1>Réservations</h1>
      <div class="tabs" role="tablist">
        <button type="button" class="tab" role="tab" [class.active]="filter() === 'TODO'" (click)="filter.set('TODO')">À traiter ({{ store.pendingCount() }})</button>
        <button type="button" class="tab" role="tab" [class.active]="filter() === 'UPCOMING'" (click)="filter.set('UPCOMING')">Confirmées</button>
        <button type="button" class="tab" role="tab" [class.active]="filter() === 'ALL'" (click)="filter.set('ALL')">Toutes</button>
      </div>
    </div>
    <p class="muted small">Commission Tunisie-Holidays : 7 % du montant de chaque réservation. Les coordonnées du client s'affichent dès que vous confirmez.</p>

    @if (store.error() || error()) {
      <div class="alert alert-error" role="alert">{{ store.error() || error() }}</div>
    }
    @if (store.loading() && !store.bookings().length) {
      <div class="skeleton" style="height: 220px"></div>
    }
    @for (b of visible(); track b.id) {
      <article class="card booking">
        <div class="top">
          <div>
            <span class="badge" [class]="'badge ' + statusOf(b).tone">{{ statusOf(b).label }}</span>
            <h2>{{ b.offerLabel }}</h2>
            <div class="muted small">Réf. {{ b.reference }} · reçue le {{ b.createdAt | date: 'd MMM y à HH:mm' }}</div>
          </div>
          <div class="amount">
            <strong>{{ b.totalAmount | money: b.currency: 2 }}</strong>
            <span class="muted small">{{ b.paymentMethod === 'ONLINE' ? (b.paymentStatus === 'REFUNDED' ? 'Remboursé' : 'Payé en ligne') : 'À encaisser sur place' }}</span>
            <span class="muted small">Commission{{ b.commissionRate != null ? ' ' + ratePercent(b.commissionRate) : '' }} : {{ b.commissionAmount | money: b.currency: 2 }} · Net {{ b.partnerAmount | money: b.currency: 2 }}</span>
          </div>
        </div>
        <dl class="info">
          <dt>{{ b.endDate ? 'Du' : 'Le' }}</dt><dd>{{ b.startDate | date: 'EEE d MMM y' }}{{ b.startTime ? ' à ' + b.startTime.slice(0, 5) : '' }}</dd>
          @if (b.endDate) { <dt>Au</dt><dd>{{ b.endDate | date: 'EEE d MMM y' }}{{ b.endTime ? ' à ' + b.endTime.slice(0, 5) : '' }}</dd> }
          @if (b.locationLabel) { <dt>Lieu</dt><dd>{{ b.locationLabel }}</dd> }
          @if (b.returnLabel) { <dt>Retour</dt><dd>{{ b.returnLabel }}</dd> }
          <dt>Client</dt>
          <dd>
            {{ b.customerName }}
            @if (b.customerPhone) { · <a [href]="'tel:' + b.customerPhone">{{ b.customerPhone }}</a> }
            @if (b.customerEmail) { · <a [href]="'mailto:' + b.customerEmail">{{ b.customerEmail }}</a> }
          </dd>
          @if (b.offerType !== 'CAR') { <dt>Personnes</dt><dd>{{ b.guests }}{{ b.rooms ? ' · ' + b.rooms + ' chambre(s)' : '' }}</dd> }
          @if (b.customerMessage) { <dt>Message</dt><dd class="msg">{{ b.customerMessage }}</dd> }
          @if (b.partnerNote) { <dt>Votre réponse</dt><dd class="msg">{{ b.partnerNote }}</dd> }
        </dl>
        @if (b.status === 'PENDING' || b.status === 'CONFIRMED') {
          <div class="actions">
            @if (activeId() === b.id) {
              <textarea [(ngModel)]="note" rows="2" placeholder="Message au client (facultatif) : lieu exact, consignes…" aria-label="Message au client"></textarea>
              <div class="buttons">
                <button type="button" class="btn btn-ghost" (click)="activeId.set(null)">Fermer</button>
                @if (b.status === 'PENDING') {
                  <button type="button" class="btn btn-danger" (click)="act(b, 'reject')" [disabled]="busy()">Refuser</button>
                  <button type="button" class="btn btn-primary" (click)="act(b, 'confirm')" [disabled]="busy()">Confirmer</button>
                } @else {
                  <button type="button" class="btn btn-danger" (click)="act(b, 'cancel')" [disabled]="busy()">Annuler la réservation</button>
                }
              </div>
            } @else {
              <div class="buttons">
                @if (b.status === 'PENDING') {
                  <button type="button" class="btn btn-primary" (click)="open(b)">Répondre</button>
                } @else {
                  <button type="button" class="btn btn-ghost" (click)="open(b)">Annuler…</button>
                  <button type="button" class="btn btn-blue" (click)="act(b, 'complete')" [disabled]="busy()">Marquer comme terminée</button>
                }
              </div>
            }
          </div>
        }
      </article>
    } @empty {
      @if (!store.loading()) {
        <div class="card empty">
          <h2>Aucune réservation {{ filter() === 'TODO' ? 'à traiter' : '' }}</h2>
          <p class="muted">Les réservations faites par les clients sur Tunisie-Holidays.com apparaissent ici. Vous recevez aussi un e-mail à chaque nouvelle demande.</p>
        </div>
      }
    }
  `,
  styles: [`
    .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    h1 { font-size: 28px; font-weight: 900; }
    .booking { padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; }
    .top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; }
    .top h2 { font-size: 19px; font-weight: 800; margin: 6px 0 2px; }
    .amount { display: flex; flex-direction: column; align-items: flex-end; text-align: right; }
    .amount strong { font: 900 22px var(--font-title); }
    .info { display: grid; grid-template-columns: 110px 1fr; gap: 6px 14px; margin: 0; font-size: 14px; }
    .info dt { color: var(--muted); }
    .info dd { margin: 0; text-transform: none; }
    .msg { white-space: pre-line; }
    .actions { display: flex; flex-direction: column; gap: 10px; border-top: 1px solid var(--line); padding-top: 12px; }
    .actions textarea { width: 100%; border: 1.5px solid var(--field); border-radius: 12px; padding: 10px 12px; font: inherit; }
    .buttons { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
  `]
})
export class PartnerBookingsComponent {
  private readonly api = inject(ApiService);
  readonly store = inject(PartnerBookingsStore);

  readonly filter = signal<Filter>('TODO');
  readonly activeId = signal<number | null>(null);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  note = '';

  readonly visible = computed(() => {
    const list = this.store.bookings();
    switch (this.filter()) {
      case 'TODO': return list.filter((b) => b.status === 'PENDING');
      case 'UPCOMING': return list.filter((b) => b.status === 'CONFIRMED');
      default: return list;
    }
  });

  constructor() {
    this.store.load();
  }

  statusOf(b: PartnerBooking): { label: string; tone: string } {
    return STATUS_LABELS[b.status];
  }

  open(b: PartnerBooking): void {
    this.note = '';
    this.activeId.set(b.id);
  }

  act(b: PartnerBooking, action: Action): void {
    this.busy.set(true);
    this.error.set(null);
    const note = action === 'complete' ? undefined : this.note.trim() || undefined;
    this.api.partnerBookingAction(b.id, action, action === 'complete' ? undefined : note ?? '').subscribe({
      next: (updated) => {
        this.store.replace(updated);
        this.activeId.set(null);
        this.busy.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.busy.set(false);
      }
    });
  }

  ratePercent(rate?: number | null): string {
    return rate == null ? '' : (rate * 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
  }
}
