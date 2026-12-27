import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RatePeriod } from '../core/models';

const PRESETS = ['Basse saison', 'Moyenne saison', 'Haute saison', 'Très haute saison'];

function shiftYear(date: string, years: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(Date.UTC(y + years, m - 1, d));
  if (target.getUTCMonth() !== m - 1) {
    target.setUTCDate(0);
  }
  return target.toISOString().slice(0, 10);
}

function frDate(iso: string): string {
  if (!iso) return '?';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

@Component({
  selector: 'th-periods-editor',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="periods">
      <div class="head">
        <div>
          <strong>{{ title() }}</strong>
          <p class="muted small">Le tarif de chaque période s'applique automatiquement aux dates choisies par le client. En dehors des périodes, le prix de base ({{ unitLabel() }}) s'applique.</p>
        </div>
      </div>
      @if (periods().length) {
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">Saison</th>
                <th scope="col">Du</th>
                <th scope="col">Au</th>
                <th scope="col">Prix / {{ unitLabel() }}</th>
                <th scope="col"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (p of periods(); track $index; let i = $index) {
                <tr [class.overlap]="overlaps().has(i)">
                  <td>
                    <input [attr.list]="'presets-' + uid" [ngModel]="p.name" (ngModelChange)="update(i, 'name', $event)" aria-label="Nom de la saison" placeholder="Haute saison">
                  </td>
                  <td><input type="date" [ngModel]="p.startDate" (ngModelChange)="update(i, 'startDate', $event)" aria-label="Date de début"></td>
                  <td><input type="date" [ngModel]="p.endDate" [min]="p.startDate" (ngModelChange)="update(i, 'endDate', $event)" aria-label="Date de fin"></td>
                  <td><input type="number" min="0.01" step="0.01" [ngModel]="p.price" (ngModelChange)="update(i, 'price', $event)" aria-label="Prix"></td>
                  <td><button type="button" class="btn btn-danger btn-sm" (click)="remove(i)" [attr.aria-label]="'Supprimer ' + p.name">Supprimer</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <datalist [id]="'presets-' + uid">
          @for (n of presets; track n) { <option [value]="n"></option> }
        </datalist>
      } @else {
        <p class="muted small">Aucune période : le prix de base s'applique toute l'année.</p>
      }
      @if (overlaps().size) {
        <div class="alert alert-error small" role="alert">
          Des périodes se chevauchent (lignes en rouge). Une même date ne peut appartenir qu'à une seule période :
          <ul>
            @for (m of conflictMessages(); track m) { <li>{{ m }}</li> }
          </ul>
        </div>
      }
      @for (msg of longPeriods(); track msg) {
        <div class="alert alert-info small" role="status">{{ msg }}</div>
      }
      @for (msg of invalid(); track msg) {
        <div class="alert alert-error small" role="alert">{{ msg }}</div>
      }
      <div class="actions">
        <button type="button" class="btn btn-ghost btn-sm" (click)="add()">+ Ajouter une période</button>
        @if (periods().length) {
          <button type="button" class="btn btn-ghost btn-sm" (click)="copyNextYear()">Copier sur l'année suivante</button>
        }
        @if (!periods().length) {
          <button type="button" class="btn btn-ghost btn-sm" (click)="example()">Créer les 4 saisons d'exemple</button>
        }
      </div>
    </div>
  `,
  styles: [`
    .periods { display: flex; flex-direction: column; gap: 10px; border: 1.5px solid var(--field); border-radius: 14px; padding: 14px 16px; }
    .table td { padding: 6px; }
    .table input { width: 100%; min-width: 110px; border: 1.5px solid var(--field); border-radius: 10px; padding: 8px 10px; font: inherit; }
    tr.overlap td { background: #FDE7E5; }
    .alert ul { margin: 6px 0 0; padding-left: 18px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  `]
})
export class PeriodsEditorComponent {
  private static seq = 0;
  readonly uid = ++PeriodsEditorComponent.seq;
  readonly presets = PRESETS;

  readonly periods = input<RatePeriod[]>([]);
  readonly basePrice = input<number | null>(null);
  readonly unitLabel = input('jour');
  readonly title = input('Périodes tarifaires');
  readonly periodsChange = output<RatePeriod[]>();

  readonly conflicts = computed(() => {
    const list = this.periods()
      .map((p, i) => ({ ...p, i }))
      .filter((p) => p.startDate && p.endDate && p.endDate >= p.startDate);
    const pairs: [number, number][] = [];
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        if (list[a].startDate <= list[b].endDate && list[b].startDate <= list[a].endDate) {
          pairs.push([list[a].i, list[b].i]);
        }
      }
    }
    return pairs;
  });

  readonly overlaps = computed(() => new Set(this.conflicts().flat()));

  readonly conflictMessages = computed(() => {
    const ps = this.periods();
    const describe = (i: number) => `« ${ps[i].name || 'Ligne ' + (i + 1)} » (${frDate(ps[i].startDate)} → ${frDate(ps[i].endDate)})`;
    const msgs = this.conflicts().slice(0, 5).map(([a, b]) => `${describe(a)} chevauche ${describe(b)}.`);
    if (this.conflicts().length > 5) {
      msgs.push(`… et ${this.conflicts().length - 5} autre(s) chevauchement(s).`);
    }
    return msgs;
  });

  readonly longPeriods = computed(() =>
    this.periods()
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.startDate && p.endDate && daysBetween(p.startDate, p.endDate) > 366)
      .map(({ p, i }) => `Ligne ${i + 1} : « ${p.name || 'sans nom'} » dure plus d'un an (du ${frDate(p.startDate)} au ${frDate(p.endDate)}). Vérifiez l'année de fin.`)
  );

  readonly invalid = computed(() => {
    const msgs: string[] = [];
    this.periods().forEach((p, i) => {
      if (!p.name?.trim() || !p.startDate || !p.endDate || !(Number(p.price) > 0)) {
        msgs.push(`Ligne ${i + 1} : nom, dates et prix sont obligatoires.`);
      } else if (p.endDate < p.startDate) {
        msgs.push(`Ligne ${i + 1} : la date de fin précède la date de début.`);
      }
    });
    return msgs;
  });

  update(index: number, key: keyof RatePeriod, value: string | number): void {
    this.periodsChange.emit(this.periods().map((p, i) => (i === index ? { ...p, [key]: value } : p)));
  }

  remove(index: number): void {
    this.periodsChange.emit(this.periods().filter((_, i) => i !== index));
  }

  add(): void {
    const list = this.periods();
    const last = [...list].sort((a, b) => (a.endDate ?? '').localeCompare(b.endDate ?? '')).at(-1);
    let start = new Date().toISOString().slice(0, 10);
    if (last?.endDate) {
      const d = new Date(last.endDate + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + 1);
      start = d.toISOString().slice(0, 10);
    }
    const endDate = new Date(start + 'T00:00:00Z');
    endDate.setUTCMonth(endDate.getUTCMonth() + 1);
    endDate.setUTCDate(endDate.getUTCDate() - 1);
    this.periodsChange.emit([...list, { name: '', startDate: start, endDate: endDate.toISOString().slice(0, 10), price: this.basePrice() ?? 0 }]);
  }

  copyNextYear(): void {
    const list = this.periods();
    const copies = list
      .filter((p) => p.startDate && p.endDate)
      .map((p) => ({ ...p, startDate: shiftYear(p.startDate, 1), endDate: shiftYear(p.endDate, 1) }))
      .filter((c) => !list.some((p) => p.startDate === c.startDate));
    this.periodsChange.emit([...list, ...copies]);
  }

  example(): void {
    const y = new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0);
    const base = Number(this.basePrice()) || 100;
    const r = (k: number) => Math.round(base * k);
    this.periodsChange.emit([
      { name: 'Basse saison', startDate: `${y}-01-01`, endDate: `${y}-03-31`, price: r(1) },
      { name: 'Moyenne saison', startDate: `${y}-04-01`, endDate: `${y}-06-30`, price: r(1.2) },
      { name: 'Haute saison', startDate: `${y}-07-01`, endDate: `${y}-08-31`, price: r(1.5) },
      { name: 'Basse saison', startDate: `${y}-09-01`, endDate: `${y}-12-31`, price: r(1) }
    ]);
  }
}
