import { Component, computed, inject } from '@angular/core';
import { PartnerBookingsStore } from './partner-bookings.store';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ALLOWED_TYPES, OFFER_CONFIGS } from './offer-config';
import { LabelPipe } from '../../shared/label.pipe';

@Component({
  selector: 'th-partner-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LabelPipe],
  template: `
    <div class="container layout">
      <nav class="card side" aria-label="Espace partenaire">
        <div class="who">
          <strong>{{ partner()?.name }}</strong>
          <span class="muted small">{{ partner()?.type | label: 'partnerType' }}</span>
        </div>
        <a routerLink="/partenaire" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Tableau de bord</a>
        <a routerLink="/partenaire/reservations" routerLinkActive="active" class="with-count">
          Réservations
          @if (pendingCount() > 0) { <span class="count" [attr.aria-label]="pendingCount() + ' à traiter'">{{ pendingCount() }}</span> }
        </a>
        @if (managesHotels()) {
          <a routerLink="/partenaire/hotels" routerLinkActive="active">Mes hôtels</a>
        }
        @if (managesGuestHouses()) {
          <a routerLink="/partenaire/maisons-hotes" routerLinkActive="active">Mes maisons d'hôtes</a>
        }
        @for (c of configs(); track c.slug) {
          <a [routerLink]="['/partenaire/offres', c.slug]" routerLinkActive="active">{{ c.title }}</a>
        }
        @if (hasAgencies()) {
          <a routerLink="/partenaire/agences" routerLinkActive="active">Mes agences</a>
        }
        <a routerLink="/partenaire/abonnement" routerLinkActive="active">Abonnement</a>
        <a routerLink="/partenaire/profil" routerLinkActive="active">Mon profil</a>
      </nav>
      <div class="content">
        @if (impersonating()) {
          <div class="alert alert-info impersonation" role="status">
            <span>Mode administrateur : vous gérez les annonces de <strong>{{ partner()?.name }}</strong>. Vos modifications sont enregistrées sur son compte.</span>
            <button type="button" class="btn btn-blue btn-sm" (click)="backToAdmin()">Revenir à l'administration</button>
          </div>
        }
        @if (partner()?.status === 'PENDING') {
          <div class="alert alert-info" role="status">Votre compte est en attente de validation par notre équipe. Vous pourrez publier vos offres dès son activation.</div>
        }
        @if (partner()?.status === 'VALIDATED') {
          <div class="alert alert-info" role="status">Votre compte est validé. Payez votre abonnement pour que vos offres apparaissent sur le site. <a routerLink="/partenaire/abonnement">Voir mon abonnement</a></div>
        }
        @if (partner()?.status === 'SUSPENDED') {
          <div class="alert alert-error" role="status">Votre compte est suspendu. Vos offres ne sont plus visibles. Contactez-nous pour le réactiver.</div>
        }
        <router-outlet />
      </div>
    </div>
  `,
  styles: [`
    .layout { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; padding-top: 32px; padding-bottom: 48px; }
    .side { flex: 1 1 220px; max-width: 260px; padding: 12px; display: flex; flex-direction: column; gap: 2px; }
    .who { display: flex; flex-direction: column; padding: 8px 12px 12px; border-bottom: 1px solid var(--line); margin-bottom: 6px; }
    .side a { padding: 10px 12px; border-radius: 10px; text-decoration: none; color: var(--navy); font-weight: 600; font-size: 15px; }
    .side a:hover { background: var(--bg); }
    .side a.active { background: var(--blue-soft); color: var(--blue-dark); }
    .with-count { display: flex; justify-content: space-between; align-items: center; }
    .count { background: var(--orange); color: var(--navy); border-radius: 999px; font-size: 12px; font-weight: 800; min-width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; padding: 0 6px; }
    .impersonation { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .content { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
    @media (max-width: 720px) { .side { max-width: none; } }
  `]
})
export class PartnerLayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly store = inject(PartnerBookingsStore);
  readonly pendingCount = this.store.pendingCount;
  readonly partner = computed(() => this.auth.user()?.partner);
  readonly impersonating = this.auth.impersonating;
  readonly managesHotels = computed(() => ['HOTEL', 'AGENCY'].includes(this.partner()?.type ?? ''));
  readonly managesGuestHouses = computed(() => ['HOTEL', 'AGENCY', 'HOST'].includes(this.partner()?.type ?? ''));
  readonly hasAgencies = computed(() => ['CAR_RENTAL', 'AGENCY'].includes(this.partner()?.type ?? ''));
  readonly configs = computed(() => {
    const type = this.partner()?.type;
    const allowed = type ? ALLOWED_TYPES[type] : [];
    return OFFER_CONFIGS.filter((c) => allowed.includes(c.type));
  });

  constructor() {
    this.store.load();
  }

  backToAdmin(): void {
    this.auth.stopImpersonating();
  }
}
