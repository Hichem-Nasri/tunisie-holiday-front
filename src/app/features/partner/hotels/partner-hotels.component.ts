import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { PartnerHotelSummary } from '../../../core/models';
import { errorMessage } from '../../../core/errors';
import { StarsComponent } from '../../../shared/stars.component';

@Component({
  selector: 'th-partner-hotels',
  standalone: true,
  imports: [RouterLink, StarsComponent],
  template: `
    <div class="head">
      <h1>{{ title }}</h1>
      <a class="btn btn-primary" [routerLink]="[base, 'nouveau']">{{ addLabel }}</a>
    </div>
    <p class="muted small">Vous ne voyez et ne gérez que vos propres établissements. Chaque fiche se publie quand elle a au moins une photo et une chambre en vente.</p>
    @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }
    @if (loading()) { <div class="skeleton" style="height: 200px"></div> }
    <div class="list">
      @for (h of visible(); track h.id) {
        <a class="card hotel" [routerLink]="[base, h.id]">
          <img [src]="h.imageUrl || 'assets/img/pool.svg'" [alt]="h.name">
          <div class="body">
            @if (h.stars > 0) { <th-stars [count]="h.stars" /> }
            <h2>{{ h.name }}</h2>
            <div class="muted small">{{ h.destination }}</div>
            <div class="small">{{ h.roomTypes }} type{{ h.roomTypes > 1 ? 's' : '' }} de chambre · {{ h.rooms }} chambre{{ h.rooms > 1 ? 's' : '' }} · {{ h.photos }} photo{{ h.photos > 1 ? 's' : '' }}</div>
          </div>
          <span class="badge" [class.badge-green]="h.status === 'PUBLISHED'" [class.badge-gray]="h.status !== 'PUBLISHED'">{{ h.status === 'PUBLISHED' ? 'Publié' : 'Brouillon' }}</span>
        </a>
      } @empty {
        @if (!loading()) {
          <div class="card empty">
            <h2>{{ emptyTitle }}</h2>
            <p class="muted">Créez la fiche de votre établissement, ajoutez vos photos et vos chambres, puis publiez-la.</p>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    h1 { font-size: 28px; font-weight: 900; }
    .list { display: flex; flex-direction: column; gap: 12px; }
    .hotel { display: flex; gap: 16px; align-items: center; padding: 12px; text-decoration: none; color: inherit; }
    .hotel:hover { border-color: var(--blue); }
    .hotel img { width: 120px; height: 84px; object-fit: cover; border-radius: 10px; flex-shrink: 0; }
    .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .body h2 { font-size: 18px; font-weight: 800; }
  `]
})
export class PartnerHotelsComponent {
  private readonly api = inject(ApiService);
  readonly guestHouses = inject(ActivatedRoute).snapshot.data['guestHouses'] === true;
  readonly base = this.guestHouses ? '/partenaire/maisons-hotes' : '/partenaire/hotels';
  readonly title = this.guestHouses ? 'Mes maisons d\'hôtes' : 'Mes hôtels';
  readonly addLabel = this.guestHouses ? '+ Ajouter une maison d\'hôtes' : '+ Ajouter un hôtel';
  readonly emptyTitle = this.guestHouses ? 'Aucune maison d\'hôtes pour le moment' : 'Aucun hôtel pour le moment';
  readonly hotels = signal<PartnerHotelSummary[]>([]);
  readonly visible = computed(() => this.hotels().filter((h) => (h.type === 'DAR') === this.guestHouses));
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    this.api.myHotels().subscribe({
      next: (h) => {
        this.hotels.set(h);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      }
    });
  }
}
