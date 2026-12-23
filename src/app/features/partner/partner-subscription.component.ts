import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { SubscriptionInfo } from '../../core/models';
import { errorMessage } from '../../core/errors';

@Component({
  selector: 'th-partner-subscription',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  template: `
    <section class="card pad">
      <h1>Mon abonnement</h1>
      @if (notice()) { <div class="alert alert-success" role="status">{{ notice() }}</div> }
      @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }

      @if (info(); as s) {
        @if (!s.required) {
          <p>Aucun abonnement n'est demandé pour le moment : vos offres sont publiées gratuitement.</p>
        } @else {
          <div class="summary">
            <div>
              <span class="muted small">Formule</span>
              <strong>{{ s.price | number: '1.0-2' }} {{ s.currency }} / {{ s.days }} jours</strong>
            </div>
            <div>
              <span class="muted small">État</span>
              @if (s.active) {
                <strong class="ok">Actif jusqu'au {{ s.endsAt | date: 'dd/MM/yyyy' }}</strong>
              } @else if (s.status === 'PENDING') {
                <strong class="warn">Compte en attente de validation</strong>
              } @else if (s.status === 'SUSPENDED') {
                <strong class="ko">Compte suspendu</strong>
              } @else {
                <strong class="warn">À payer pour publier vos offres</strong>
              }
            </div>
          </div>

          @if (s.status === 'PENDING') {
            <p class="muted">Notre équipe vérifie votre compte. Vous pourrez payer votre abonnement dès sa validation.</p>
          } @else if (s.status !== 'SUSPENDED') {
            <p class="muted">
              @if (s.active) {
                Vous pouvez prolonger votre abonnement à l'avance : la nouvelle période s'ajoute à la fin de la période en cours.
              } @else {
                Votre compte est validé. Payez votre abonnement pour que vos offres apparaissent sur le site.
              }
            </p>
            @if (s.onlinePayment) {
              <button type="button" class="btn btn-primary" [disabled]="paying()" (click)="pay()">
                {{ paying() ? 'Redirection vers le paiement…' : (s.active ? 'Prolonger mon abonnement' : 'Payer mon abonnement') }}
              </button>
            } @else {
              <p>Le paiement en ligne n'est pas encore disponible. Contactez-nous pour régler votre abonnement.</p>
            }
          }

          @if (s.payments.length) {
            <h2>Historique</h2>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th scope="col">Payé le</th><th scope="col">Période</th><th scope="col">Montant</th><th scope="col">Mode</th></tr></thead>
                <tbody>
                  @for (p of s.payments; track p.id) {
                    <tr>
                      <td>{{ p.paidAt | date: 'dd/MM/yyyy' }}</td>
                      <td>{{ p.periodStart | date: 'dd/MM/yyyy' }} → {{ p.periodEnd | date: 'dd/MM/yyyy' }}</td>
                      <td>{{ p.amount | number: '1.0-2' }} {{ p.currency }}</td>
                      <td>{{ p.method === 'ONLINE' ? 'Carte bancaire' : 'Enregistré par Tunisie-Holidays' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      } @else if (!error()) {
        <p class="muted">Chargement…</p>
      }
    </section>
  `,
  styles: [`
    .pad { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
    h1 { margin: 0; }
    h2 { margin: 8px 0 0; font-size: 18px; }
    .summary { display: flex; flex-wrap: wrap; gap: 16px 40px; }
    .summary div { display: flex; flex-direction: column; gap: 4px; }
    .ok { color: var(--green, #1a7f37); }
    .warn { color: var(--orange-dark, #b45309); }
    .ko { color: var(--red, #b91c1c); }
    .btn { align-self: flex-start; }
  `]
})
export class PartnerSubscriptionComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly info = signal<SubscriptionInfo | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly paying = signal(false);

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    const session = params.get('session');
    if (params.get('annule')) {
      this.notice.set('Paiement annulé : aucun montant n\'a été débité.');
    }
    if (session) {
      this.api.confirmSubscription(session).subscribe({
        next: (s) => {
          this.info.set(s);
          this.notice.set(s.active ? 'Paiement reçu, merci ! Votre abonnement est actif.' : 'Paiement en cours de confirmation, actualisez dans quelques instants.');
          this.auth.refreshMe();
          this.router.navigate([], { queryParams: {}, replaceUrl: true });
        },
        error: (e) => this.error.set(errorMessage(e))
      });
    } else {
      this.load();
    }
  }

  load(): void {
    this.api.partnerSubscription().subscribe({
      next: (s) => this.info.set(s),
      error: (e) => this.error.set(errorMessage(e))
    });
  }

  pay(): void {
    this.paying.set(true);
    this.error.set(null);
    this.api.subscriptionCheckout().subscribe({
      next: ({ url }) => (window.location.href = url),
      error: (e) => {
        this.paying.set(false);
        this.error.set(errorMessage(e));
      }
    });
  }
}
