import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FEATURES } from '../core/features';

@Component({
  selector: 'th-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="footer">
      <div class="container cols">
        <div>
          <div class="brand">Tunisie-Holidays<span>.com</span></div>
          <p>Le moteur de recherche du voyage en Tunisie : {{ features.flights ? 'vols, ' : '' }}hôtels, voitures, locations et loisirs.</p>
        </div>
        <nav aria-label="Rechercher">
          <strong>Rechercher</strong>
          @if (features.flights) {
            <a routerLink="/vols">Vols</a>
          }
          <a routerLink="/hotels">Hôtels</a>
          <a routerLink="/maisons-hotes">Maisons d'hôtes</a>
          <a routerLink="/voitures">Location de voitures</a>
          <a routerLink="/locations">Locations de vacances</a>
          <a routerLink="/loisirs">Loisirs</a>
        </nav>
        <nav aria-label="Partenaires">
          <strong>Partenaires</strong>
          <a routerLink="/devenir-partenaire">Devenir partenaire</a>
          <a routerLink="/connexion">Espace partenaire</a>
        </nav>
        <div>
          <strong>Comment ça marche ?</strong>
          <p>Tunisie-Holidays compare les offres de ses partenaires. Vous réservez directement sur le site, en payant sur place ou en ligne par carte, et le partenaire confirme votre réservation.</p>
        </div>
      </div>
      <div class="container copy">
        <span>© {{ year }} Tunisie-Holidays.com</span>
        <span class="credits">Photos de véhicules : Wikimedia Commons —
          <a href="https://commons.wikimedia.org/wiki/File:2019_Renault_Clio_Iconic_Front.jpg" target="_blank" rel="noopener">Renault Clio</a>,
          <a href="https://commons.wikimedia.org/wiki/File:2018_SEAT_Ibiza_SE_Technology_MPi_1.0_Front.jpg" target="_blank" rel="noopener">Seat Ibiza</a>,
          <a href="https://commons.wikimedia.org/wiki/File:2017_SEAT_Arona_FR_TSi_1.0_Front.jpg" target="_blank" rel="noopener">Seat Arona</a> par Vauxford
          (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a>) ·
          <a href="https://commons.wikimedia.org/wiki/File:%C5%A0koda_Fabia_IV_1.0_MPI_(2022)_(52197085072).jpg" target="_blank" rel="noopener">Škoda Fabia</a> par Charles from Port Chester
          (<a href="https://creativecommons.org/licenses/by/2.0/deed.fr" target="_blank" rel="noopener">CC BY 2.0</a>)
        </span>
      </div>
    </footer>
  `,
  styles: [`
    .footer { background: var(--navy); color: #C9D7EE; margin-top: 56px; }
    .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 32px; padding-top: 48px; padding-bottom: 32px; font-size: 14px; }
    .cols nav { display: flex; flex-direction: column; gap: 10px; }
    strong { color: #fff; display: block; margin-bottom: 4px; }
    a { color: #C9D7EE; text-decoration: none; }
    a:hover { color: #fff; text-decoration: underline; }
    p { line-height: 1.6; margin: 10px 0 0; }
    .brand { font: 900 22px var(--font-title); color: #fff; }
    .brand span { color: var(--orange); }
    .copy { border-top: 1px solid rgba(255,255,255,.15); padding-top: 16px; padding-bottom: 28px; font-size: 13px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; }
    .credits { font-size: 11px; opacity: .75; }
  `]
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
  readonly features = FEATURES;
}
