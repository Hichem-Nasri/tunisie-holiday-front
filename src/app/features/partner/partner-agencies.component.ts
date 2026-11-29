import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Agency } from '../../core/models';
import { errorMessage } from '../../core/errors';
import { PICKUP_LOCATIONS } from '../../core/locations';

const OTHER = '__OTHER__';

@Component({
  selector: 'th-partner-agencies',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="head">
      <h1>Mes agences</h1>
      @if (!showForm()) {
        <button type="button" class="btn btn-primary" (click)="openCreate()" [disabled]="!canPublish()">Ajouter une agence</button>
      }
    </div>
    <p class="muted intro">Vos agences sont les lieux où les clients récupèrent les véhicules (aéroport ou ville). Chaque voiture publiée est rattachée à l'une d'elles.</p>

    @if (error()) {
      <div class="alert alert-error" role="alert">{{ error() }}</div>
    }

    @if (showForm()) {
      <form class="card form" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <h2>{{ editingId() === null ? 'Nouvelle agence' : 'Modifier l\\'agence' }}</h2>
        <div class="grid">
          <div class="field">
            <label for="a-name">Nom de l'agence *</label>
            <input id="a-name" formControlName="name" placeholder="Ex. Carthage Rent Aéroport">
          </div>
          <div class="field">
            <label for="a-loc">Lieu de prise en charge *</label>
            <select id="a-loc" formControlName="location" (change)="onLocationChange()">
              <optgroup label="Aéroports">
                @for (l of airports; track l.code) {
                  <option [value]="l.code">{{ l.label }}</option>
                }
              </optgroup>
              <optgroup label="Villes">
                @for (l of cities; track l.code) {
                  <option [value]="l.code">{{ l.label }}</option>
                }
              </optgroup>
              <option [value]="other">Autre lieu…</option>
            </select>
          </div>
          @if (form.controls.location.value === other) {
            <div class="field">
              <label for="a-label">Nom du lieu *</label>
              <input id="a-label" formControlName="customLabel" placeholder="Ex. Hammamet – Yasmine Médina">
            </div>
          }
          <div class="field wide">
            <label for="a-addr">Adresse</label>
            <input id="a-addr" formControlName="address" placeholder="Rue, quartier, ville">
          </div>
          <div class="field">
            <label for="a-phone">Téléphone / WhatsApp</label>
            <input id="a-phone" type="tel" formControlName="phone" placeholder="+216 …">
          </div>
          <div class="field">
            <label for="a-hours">Horaires</label>
            <input id="a-hours" formControlName="openingHours" placeholder="7j/7, 08:00 – 20:00">
          </div>
          <label class="check"><input type="checkbox" formControlName="active"> Agence ouverte (visible sur le site)</label>
        </div>
        @if (formError()) {
          <div class="alert alert-error" role="alert">{{ formError() }}</div>
        }
        <div class="actions">
          <button type="button" class="btn btn-ghost" (click)="closeForm()">Annuler</button>
          <button type="submit" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'Enregistrement…' : 'Enregistrer' }}</button>
        </div>
      </form>
    }

    <div class="card">
      @if (loading()) {
        <div class="skeleton" style="height: 160px"></div>
      } @else if (agencies().length === 0) {
        <div class="empty">
          <h2>Aucune agence pour le moment</h2>
          <p class="muted">Ajoutez votre première agence, puis vos véhicules dans <a routerLink="/partenaire/offres/voitures">Voitures</a>.</p>
        </div>
      } @else {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr><th scope="col">Agence</th><th scope="col">Lieu</th><th scope="col">Contact</th><th scope="col">Véhicules</th><th scope="col">Statut</th><th scope="col"><span class="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              @for (a of agencies(); track a.id) {
                <tr>
                  <td><strong>{{ a.name }}</strong>@if (a.address) {<br><span class="muted small">{{ a.address }}</span>}</td>
                  <td>{{ a.locationLabel }}</td>
                  <td>{{ a.phone }}@if (a.openingHours) {<br><span class="muted small">{{ a.openingHours }}</span>}</td>
                  <td>{{ a.vehicles }}</td>
                  <td><span class="badge" [class.badge-green]="a.active" [class.badge-gray]="!a.active">{{ a.active ? 'Ouverte' : 'Fermée' }}</span></td>
                  <td class="row-actions">
                    @if (confirmDeleteId() === a.id) {
                      <span class="small">Supprimer ?</span>
                      <button type="button" class="btn btn-danger" (click)="remove(a)">Oui</button>
                      <button type="button" class="btn btn-ghost" (click)="confirmDeleteId.set(null)">Non</button>
                    } @else {
                      <button type="button" class="btn btn-ghost" (click)="openEdit(a)">Modifier</button>
                      <button type="button" class="btn btn-danger" (click)="confirmDeleteId.set(a.id)">Supprimer</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    h1 { font-size: 28px; font-weight: 900; }
    .intro { margin: 0; }
    .form { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
    .form h2 { font-size: 20px; font-weight: 800; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; align-items: end; }
    .wide { grid-column: 1 / -1; }
    .actions { display: flex; justify-content: flex-end; gap: 10px; }
    .row-actions { white-space: nowrap; text-align: right; }
    .row-actions .btn { margin-left: 6px; min-height: 36px; }
  `]
})
export class PartnerAgenciesComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly other = OTHER;
  readonly airports = PICKUP_LOCATIONS.filter((l) => l.airport);
  readonly cities = PICKUP_LOCATIONS.filter((l) => !l.airport);

  readonly agencies = signal<Agency[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly confirmDeleteId = signal<number | null>(null);
  readonly canPublish = computed(() => this.auth.user()?.partner?.status === 'ACTIVE');

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    location: ['TUN', Validators.required],
    customLabel: [''],
    address: [''],
    phone: [''],
    openingHours: [''],
    active: [true]
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.partnerAgencies().subscribe({
      next: (list) => {
        this.agencies.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  openCreate(): void {
    this.form.reset({ name: '', location: 'TUN', customLabel: '', address: '', phone: '', openingHours: '', active: true });
    this.editingId.set(null);
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEdit(a: Agency): void {
    const known = PICKUP_LOCATIONS.find((l) => l.code === a.locationCode);
    this.form.reset({
      name: a.name,
      location: known ? known.code : OTHER,
      customLabel: known ? '' : a.locationLabel,
      address: a.address ?? '',
      phone: a.phone ?? '',
      openingHours: a.openingHours ?? '',
      active: a.active
    });
    this.editingId.set(a.id);
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  onLocationChange(): void {
    if (this.form.controls.location.value !== OTHER) {
      this.form.controls.customLabel.setValue('');
    }
  }

  save(): void {
    const v = this.form.getRawValue();
    const known = PICKUP_LOCATIONS.find((l) => l.code === v.location);
    const customLabel = v.customLabel.trim();
    if (!v.name.trim() || (!known && !customLabel)) {
      this.formError.set('Indiquez le nom de l\'agence et son lieu de prise en charge.');
      return;
    }
    const payload = {
      name: v.name.trim(),
      locationCode: known ? known.code : this.slug(customLabel),
      locationLabel: known ? known.label : customLabel,
      address: v.address.trim() || null,
      phone: v.phone.trim() || null,
      openingHours: v.openingHours.trim() || null,
      airport: known ? known.airport : false,
      active: v.active
    };
    const id = this.editingId();
    this.saving.set(true);
    this.formError.set(null);
    const request = id === null ? this.api.createAgency(payload) : this.api.updateAgency(id, payload);
    request.subscribe({
      next: (saved) => {
        this.agencies.update((list) =>
          (id === null ? [...list, saved] : list.map((a) => (a.id === id ? saved : a))).sort((a, b) => a.name.localeCompare(b.name))
        );
        this.saving.set(false);
        this.closeForm();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(errorMessage(e));
      }
    });
  }

  remove(a: Agency): void {
    this.api.deleteAgency(a.id).subscribe({
      next: () => {
        this.agencies.update((list) => list.filter((x) => x.id !== a.id));
        this.confirmDeleteId.set(null);
      },
      error: (e) => {
        this.confirmDeleteId.set(null);
        this.error.set(errorMessage(e));
      }
    });
  }

  private slug(label: string): string {
    const s = label
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20)
      .replace(/-+$/g, '');
    return s.length >= 2 ? s : 'LIEU-' + Date.now().toString().slice(-6);
  }
}
