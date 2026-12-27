import { Routes } from '@angular/router';
import { adminGuard, partnerGuard } from './core/guards';
import { FEATURES } from './core/features';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent), title: 'Tunisie-Holidays.com — Le comparateur du voyage en Tunisie' },
  FEATURES.flights
    ? { path: 'vols', loadComponent: () => import('./features/flights/flight-results.component').then((m) => m.FlightResultsComponent), title: 'Vols — Tunisie-Holidays.com' }
    : { path: 'vols', redirectTo: '', pathMatch: 'full' },
  { path: 'hotels', loadComponent: () => import('./features/hotels/hotel-results.component').then((m) => m.HotelResultsComponent), title: 'Hôtels — Tunisie-Holidays.com' },
  { path: 'maisons-hotes', loadComponent: () => import('./features/hotels/hotel-results.component').then((m) => m.HotelResultsComponent), data: { guestHouses: true }, title: 'Maisons d\'hôtes — Tunisie-Holidays.com' },
  { path: 'hotel/:id', loadComponent: () => import('./features/hotel-detail/hotel-detail.component').then((m) => m.HotelDetailComponent), title: 'Hôtel — Tunisie-Holidays.com' },
  { path: 'voitures', loadComponent: () => import('./features/cars/car-results.component').then((m) => m.CarResultsComponent), title: 'Location de voitures — Tunisie-Holidays.com' },
  { path: 'locations', loadComponent: () => import('./features/rentals/rental-results.component').then((m) => m.RentalResultsComponent), title: 'Locations de vacances — Tunisie-Holidays.com' },
  { path: 'loisirs', loadComponent: () => import('./features/activities/activity-results.component').then((m) => m.ActivityResultsComponent), title: 'Loisirs — Tunisie-Holidays.com' },
  { path: 'reserver/:type/:id', loadComponent: () => import('./features/booking/booking.component').then((m) => m.BookingComponent), title: 'Réserver — Tunisie-Holidays.com' },
  { path: 'reservation/:reference', loadComponent: () => import('./features/booking/booking-status.component').then((m) => m.BookingStatusComponent), title: 'Ma réservation — Tunisie-Holidays.com' },
  { path: 'connexion', loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent), title: 'Connexion — Tunisie-Holidays.com' },
  { path: 'devenir-partenaire', loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent), title: 'Devenir partenaire — Tunisie-Holidays.com' },
  {
    path: 'partenaire',
    canActivate: [partnerGuard],
    loadComponent: () => import('./features/partner/partner-layout.component').then((m) => m.PartnerLayoutComponent),
    children: [
      { path: '', loadComponent: () => import('./features/partner/partner-dashboard.component').then((m) => m.PartnerDashboardComponent), title: 'Espace partenaire' },
      { path: 'reservations', loadComponent: () => import('./features/partner/partner-bookings.component').then((m) => m.PartnerBookingsComponent), title: 'Mes réservations' },
      { path: 'hotels', loadComponent: () => import('./features/partner/hotels/partner-hotels.component').then((m) => m.PartnerHotelsComponent), title: 'Mes hôtels' },
      { path: 'hotels/:id', loadComponent: () => import('./features/partner/hotels/partner-hotel-edit.component').then((m) => m.PartnerHotelEditComponent), title: 'Mon hôtel' },
      { path: 'maisons-hotes', loadComponent: () => import('./features/partner/hotels/partner-hotels.component').then((m) => m.PartnerHotelsComponent), data: { guestHouses: true }, title: 'Mes maisons d\'hôtes' },
      { path: 'maisons-hotes/:id', loadComponent: () => import('./features/partner/hotels/partner-hotel-edit.component').then((m) => m.PartnerHotelEditComponent), data: { guestHouses: true }, title: 'Ma maison d\'hôtes' },
      { path: 'agences', loadComponent: () => import('./features/partner/partner-agencies.component').then((m) => m.PartnerAgenciesComponent), title: 'Mes agences' },
      { path: 'offres/:type', loadComponent: () => import('./features/partner/partner-offers.component').then((m) => m.PartnerOffersComponent), title: 'Mes offres' },
      { path: 'abonnement', loadComponent: () => import('./features/partner/partner-subscription.component').then((m) => m.PartnerSubscriptionComponent), title: 'Mon abonnement' },
      { path: 'profil', loadComponent: () => import('./features/partner/partner-profile.component').then((m) => m.PartnerProfileComponent), title: 'Mon profil' }
    ]
  },
  { path: 'admin', canActivate: [adminGuard], loadComponent: () => import('./features/admin/admin.component').then((m) => m.AdminComponent), title: 'Administration' },
  { path: '**', redirectTo: '' }
];
