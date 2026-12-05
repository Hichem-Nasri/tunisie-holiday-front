import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { RentalResult, RentalType } from '../../core/models';
import { RENTAL_AMENITY_LABELS, RENTAL_TYPE_LABELS, entries } from '../../core/labels';
import { SearchFormComponent } from '../search/search-form.component';
import { MoneyPipe } from '../../shared/money.pipe';
import { LabelPipe } from '../../shared/label.pipe';
import { SearchPage, toggleInSet } from '../../shared/search-page';
import { bookingParams } from '../../shared/booking-link';

@Component({
  selector: 'th-rental-results',
  standalone: true,
  imports: [SearchFormComponent, MoneyPipe, LabelPipe, RouterLink],
  templateUrl: './rental-results.component.html',
  styleUrl: '../../shared/listing.scss'
})
export class RentalResultsComponent {
  private readonly api = inject(ApiService);
  readonly page = new SearchPage<RentalResult>(['checkIn', 'checkOut'], (q, currency) =>
    this.api.searchRentals({ ...q, currency })
  );
  readonly bookParams = computed(() => bookingParams('RENTAL', this.page.query()));

  readonly types = entries(RENTAL_TYPE_LABELS);
  readonly selectedTypes = signal<Set<RentalType>>(new Set());
  readonly amenityOptions = entries(RENTAL_AMENITY_LABELS);
  readonly amenityLabels = RENTAL_AMENITY_LABELS;
  readonly selectedAmenities = signal<Set<string>>(new Set());

  readonly filtered = computed(() =>
    (this.page.response()?.results ?? [])
      .filter((r) => this.selectedTypes().size === 0 || this.selectedTypes().has(r.type))
      .filter((r) => [...this.selectedAmenities()].every((a) => r.amenities.includes(a)))
  );

  toggleAmenity(a: string): void {
    this.selectedAmenities.update((s) => toggleInSet(s, a));
  }

  toggleType(t: RentalType): void {
    this.selectedTypes.update((s) => toggleInSet(s, t));
  }
}
