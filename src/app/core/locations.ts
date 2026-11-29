export interface LocationOption {
  code: string;
  label: string;
  airport: boolean;
}

export const PICKUP_LOCATIONS: LocationOption[] = [
  { code: 'TUN', label: 'Aéroport Tunis-Carthage', airport: true },
  { code: 'NBE', label: 'Aéroport Enfidha-Hammamet', airport: true },
  { code: 'MIR', label: 'Aéroport Monastir', airport: true },
  { code: 'DJE', label: 'Aéroport Djerba-Zarzis', airport: true },
  { code: 'SFA', label: 'Aéroport Sfax-Thyna', airport: true },
  { code: 'TOE', label: 'Aéroport Tozeur-Nefta', airport: true },
  { code: 'TBJ', label: 'Aéroport Tabarka', airport: true },
  { code: 'GAF', label: 'Aéroport Gafsa', airport: true },
  { code: 'TUNIS', label: 'Tunis centre', airport: false },
  { code: 'LAC', label: 'Tunis – Les Berges du Lac', airport: false },
  { code: 'ARIANA', label: 'Ariana', airport: false },
  { code: 'BEN-AROUS', label: 'Ben Arous', airport: false },
  { code: 'BIZERTE', label: 'Bizerte', airport: false },
  { code: 'NABEUL', label: 'Nabeul', airport: false },
  { code: 'HAMMAMET', label: 'Hammamet', airport: false },
  { code: 'YASMINE', label: 'Yasmine Hammamet', airport: false },
  { code: 'SOUSSE', label: 'Sousse', airport: false },
  { code: 'KANTAOUI', label: 'Port El Kantaoui', airport: false },
  { code: 'MONASTIR', label: 'Monastir', airport: false },
  { code: 'MAHDIA', label: 'Mahdia', airport: false },
  { code: 'KAIROUAN', label: 'Kairouan', airport: false },
  { code: 'SFAX', label: 'Sfax', airport: false },
  { code: 'GABES', label: 'Gabès', airport: false },
  { code: 'DJERBA', label: 'Djerba – Houmt Souk', airport: false },
  { code: 'MIDOUN', label: 'Djerba – Midoun', airport: false },
  { code: 'ZARZIS', label: 'Zarzis', airport: false },
  { code: 'TOZEUR', label: 'Tozeur', airport: false },
  { code: 'DOUZ', label: 'Douz', airport: false },
  { code: 'TABARKA', label: 'Tabarka', airport: false },
  { code: 'BEJA', label: 'Béja', airport: false },
  { code: 'KEF', label: 'Le Kef', airport: false }
];
