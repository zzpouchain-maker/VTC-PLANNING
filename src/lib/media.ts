import {ServiceType} from '../types';

export const VTC_MEDIA = {
  heroBanner: '/src/assets/images/vtc_hero_banner_1798037828172.jpg',
  roadTwilight: '/src/assets/images/vtc_road_twilight_1798037829483.jpg',
  airport: '/src/assets/images/service_airport_plane_1798038030585.jpg',
  station: '/src/assets/images/service_station_train_1798038032723.jpg',
  corporate: '/src/assets/images/service_corporate_1798037828763.jpg',
  event: '/src/assets/images/service_event_1798037828225.jpg',
  leisure: '/src/assets/images/service_leisure_1798038030800.jpg',
} as const;

export const SERVICE_TYPE_IMAGES: Record<ServiceType, string> = {
  [ServiceType.AIRPORT]: VTC_MEDIA.airport,
  [ServiceType.STATION]: VTC_MEDIA.station,
  [ServiceType.CITY]: VTC_MEDIA.corporate,
  [ServiceType.HOURLY]: VTC_MEDIA.corporate,
  [ServiceType.CORPORATE]: VTC_MEDIA.corporate,
  [ServiceType.EVENT]: VTC_MEDIA.event,
  [ServiceType.LEISURE]: VTC_MEDIA.leisure,
  [ServiceType.LONG_DISTANCE]: VTC_MEDIA.roadTwilight,
};

export interface VisualServiceCard {
  serviceType: ServiceType;
  title: string;
  subtitle: string;
  image: string;
}

export const QUICK_SERVICE_CARDS: VisualServiceCard[] = [
  {
    serviceType: ServiceType.AIRPORT,
    title: 'Transfert aéroport',
    subtitle: 'Vols · CDG · Orly',
    image: VTC_MEDIA.airport,
  },
  {
    serviceType: ServiceType.STATION,
    title: 'Transfert gare',
    subtitle: 'TGV & accueil quai',
    image: VTC_MEDIA.station,
  },
  {
    serviceType: ServiceType.CORPORATE,
    title: 'Affaires & ville',
    subtitle: 'Berline & mise à dispo',
    image: VTC_MEDIA.corporate,
  },
  {
    serviceType: ServiceType.EVENT,
    title: 'Événement & mariage',
    subtitle: 'Prestation prestige',
    image: VTC_MEDIA.event,
  },
  {
    serviceType: ServiceType.LEISURE,
    title: 'Loisirs / Sorties',
    subtitle: 'Restaurants, concerts, visites',
    image: VTC_MEDIA.leisure,
  },
];
