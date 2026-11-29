import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Currency } from './models';

const STORAGE_KEY = 'th.currency';
const DISPLAY_ORDER = ['EUR', 'USD', 'TND'];
const DEFAULT_CURRENCY = DISPLAY_ORDER[0];

function arrange(list: Currency[]): Currency[] {
  return list
    .filter((c) => DISPLAY_ORDER.includes(c.code))
    .sort((a, b) => DISPLAY_ORDER.indexOf(a.code) - DISPLAY_ORDER.indexOf(b.code));
}

@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly api = inject(ApiService);

  readonly currencies = signal<Currency[]>([
    { code: 'EUR', label: 'Euro', symbol: '€', rateToTnd: 3.4 },
    { code: 'USD', label: 'Dollar américain', symbol: '$', rateToTnd: 3.1 },
    { code: 'TND', label: 'Dinar tunisien', symbol: 'DT', rateToTnd: 1 }
  ]);
  readonly current = signal<string>(this.read());

  constructor() {
    this.api.currencies().subscribe({ next: (list) => list.length && this.currencies.set(arrange(list)), error: () => undefined });
  }

  set(code: string): void {
    this.current.set(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      return;
    }
  }

  private read(): string {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored && DISPLAY_ORDER.includes(stored) ? stored : DEFAULT_CURRENCY;
    } catch {
      return DEFAULT_CURRENCY;
    }
  }
}
