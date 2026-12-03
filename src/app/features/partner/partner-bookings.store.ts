import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { PartnerBooking } from '../../core/models';
import { errorMessage } from '../../core/errors';

@Injectable({ providedIn: 'root' })
export class PartnerBookingsStore {
  private readonly api = inject(ApiService);

  readonly bookings = signal<PartnerBooking[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly pendingCount = computed(() => this.bookings().filter((b) => b.status === 'PENDING').length);

  load(): void {
    this.loading.set(true);
    this.api.partnerBookings().subscribe({
      next: (list) => {
        this.bookings.set(list);
        this.error.set(null);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e));
        this.loading.set(false);
      }
    });
  }

  replace(updated: PartnerBooking): void {
    this.bookings.update((list) => list.map((b) => (b.id === updated.id ? updated : b)));
  }
}
