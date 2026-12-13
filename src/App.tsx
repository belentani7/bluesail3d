import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock3,
  Compass,
  Menu,
  Minus,
  Plus,
  Sailboat,
  ShieldCheck,
  Sparkles,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import type { BoatHotspot, BoatMode, CameraView, RenderQuality } from './components/CatamaranScene';

const HeroScene = lazy(() => import('./components/HeroScene'));

type Lang = 'es' | 'en' | 'ca' | 'fr';
type ApiStatus = 'loading' | 'connected' | 'fallback';
type TourData = {
  priceEUR: number;
  lengthMetres: number;
  beamMetres: number;
  capacity: number;
  durationHours: number;
};
type RouteStop = { name: string; type: string };

const ui: Record<Lang, Record<string, string>> = {
  es: {
    navTour: 'La experiencia', navBoat: 'El catamarán', navRoute: 'La ruta', navBook: 'Reservar',
    eyebrow: 'Lloret de Mar · Costa Brava', headline: 'El Mediterráneo\nte espera.',
    lede: 'Cuatro horas de mar abierto, calas cristalinas y buena vida a bordo. Sube al catamarán compartido de Blue Sail.',
    book: 'Reserva tu plaza', discover: 'Explora la travesía', live: 'Escena 3D interactiva',
    tour: 'La experiencia', tourTitle: 'Un día entero. En cuatro horas.',
    tourBody: 'Deja la costa atrás, fondea en una cala y disfruta del mar a tu ritmo. La travesía combina navegación, baño y ambiente a bordo.',
    departures: 'Salidas de los sábados', duration: 'Duración', capacity: 'Plazas', boat: 'El barco',
    boatTitle: 'Espacio para vivir el mar.', boatBody: 'Un catamarán de vela de 23 metros, diseñado para compartir el Mediterráneo con espacio para todos.',
    spec: 'Ficha náutica', route: 'La ruta', routeTitle: 'La Costa Brava, desde el agua.',
    routeBody: 'Navegación hacia una cala de aguas limpias para bañarse, hacer esnórquel y descansar. Itinerario orientativo; la ruta exacta puede variar con el mar y la operativa.',
    included: 'A bordo', includedTitle: 'El mar pone el escenario.',
    includedBody: 'Blue Sail se ocupa del viaje. Tú eliges cómo vivirlo: relajarte en cubierta, darte un baño o unirte a la fiesta.',
    gallery: 'Momentos en el mar', galleryTitle: 'La vida cambia de ritmo aquí.', galleryBody: 'Mira de cerca lo que te espera a bordo.',
    reserveTitle: 'Tu próximo recuerdo\nempieza en el agua.',
    reserveBody: 'Elige una salida y confirma la fecha y las plazas en la plataforma oficial de reservas.',
    perPerson: 'por persona', guests: 'Personas', total: 'Total orientativo', saturday: 'Sábados',
    morning: 'Mañana', afternoon: 'Tarde', sunset: 'Sunset party', navigate: 'Navegación',
    anchorMode: 'Fondeo', party: 'Fiesta', view360: '360°', viewDeck: 'Cubierta', viewDrone: 'Aérea',
    loading: 'Preparando el mar…', reserveOfficial: 'Continuar en FareHarbor',
    note: 'La disponibilidad y el pago se confirman en FareHarbor.', faq: 'Seguridad y condiciones',
    faqBody: 'Llega al punto de embarque de la playa de Lloret al menos 15 minutos antes. Las salidas dependen de las condiciones del mar. Consulta las condiciones oficiales de reserva, cancelación y seguridad antes de comprar.',
    footer: 'Un horizonte, mil maneras de vivirlo.', allIncluded: 'Incluido en la travesía',
    pause: 'Baño en cala', daylight: 'Luz mediterránea',
    touch: 'Arrastra para girar · Desplaza para acercar', photo: 'Blue Sail · Costa Brava',
  },
  en: {
    navTour: 'The experience', navBoat: 'The catamaran', navRoute: 'The route', navBook: 'Book',
    eyebrow: 'Lloret de Mar · Costa Brava', headline: 'The Mediterranean\nis calling.',
    lede: 'Four hours at sea, hidden coves and good times on board. Step aboard Blue Sail’s shared catamaran.',
    book: 'Book your place', discover: 'Explore the trip', live: 'Interactive 3D scene',
    tour: 'The experience', tourTitle: 'A whole day. In four hours.',
    tourBody: 'Leave the coast behind, anchor in a cove and enjoy the sea your way. Sailing, swimming and life on board, all in one trip.',
    departures: 'Saturday departures', duration: 'Duration', capacity: 'Guests', boat: 'The boat',
    boatTitle: 'Room to meet the sea.', boatBody: 'A 23-metre sailing catamaran, designed to share the Mediterranean with space for everyone.',
    spec: 'Boat specs', route: 'The route', routeTitle: 'Costa Brava, from the water.',
    routeBody: 'Sail to clear-water coves for swimming, snorkelling and unwinding. The itinerary is indicative; the exact route may change with sea and operating conditions.',
    included: 'On board', includedTitle: 'The sea sets the scene.',
    includedBody: 'Blue Sail takes care of the trip. You choose how to enjoy it: relax on deck, take a swim or join the party.',
    gallery: 'Moments at sea', galleryTitle: 'Life moves at a different pace here.', galleryBody: 'Take a closer look at what awaits on board.',
    reserveTitle: 'Your next memory\nstarts on the water.',
    reserveBody: 'Choose a departure, then confirm your date and places on the official booking platform.',
    perPerson: 'per person', guests: 'Guests', total: 'Estimated total', saturday: 'Saturdays',
    morning: 'Morning', afternoon: 'Afternoon', sunset: 'Sunset party', navigate: 'Sailing',
    anchorMode: 'At anchor', party: 'Party', view360: '360°', viewDeck: 'Deck', viewDrone: 'Aerial',
    loading: 'Preparing the sea…', reserveOfficial: 'Continue to FareHarbor',
    note: 'Availability and payment are confirmed on FareHarbor.', faq: 'Safety & terms',
    faqBody: 'Arrive at Lloret beach boarding point at least 15 minutes before departure. Sailings depend on sea conditions. Review the official booking, cancellation and safety terms before purchasing.',
    footer: 'One horizon, many ways to live it.', allIncluded: 'Included in the trip',
    pause: 'Cove stop', daylight: 'Mediterranean light',
    touch: 'Drag to rotate · Scroll to zoom', photo: 'Blue Sail · Costa Brava',
  },
  ca: {
    navTour: 'L’experiència', navBoat: 'El catamarà', navRoute: 'La ruta', navBook: 'Reserva',
    eyebrow: 'Lloret de Mar · Costa Brava', headline: 'La Mediterrània\nt’espera.',
    lede: 'Quatre hores de mar, cales cristal·lines i bona vida a bord. Puja al catamarà compartit de Blue Sail.',
    book: 'Reserva la teva plaça', discover: 'Explora la travessia', live: 'Escena 3D interactiva',
    tour: 'L’experiència', tourTitle: 'Un dia sencer. En quatre hores.',
    tourBody: 'Deixa enrere la costa, fondeja en una cala i gaudeix del mar al teu ritme. Navegació, bany i vida a bord.',
    departures: 'Sortides dels dissabtes', duration: 'Durada', capacity: 'Places', boat: 'El vaixell',
    boatTitle: 'Espai per viure el mar.', boatBody: 'Un catamarà de vela de 23 metres, pensat per compartir la Mediterrània amb espai per a tothom.',
    spec: 'Fitxa nàutica', route: 'La ruta', routeTitle: 'La Costa Brava, des de l’aigua.',
    routeBody: 'Navegació fins a una cala d’aigües netes per banyar-se, fer snorkel i descansar. Itinerari orientatiu; la ruta pot variar segons la mar i l’operativa.',
    included: 'A bord', includedTitle: 'El mar posa l’escenari.',
    includedBody: 'Blue Sail s’ocupa del viatge. Tu tries com viure’l: relaxar-te a coberta, banyar-te o unir-te a la festa.',
    gallery: 'Moments al mar', galleryTitle: 'La vida canvia de ritme aquí.', galleryBody: 'Mira de prop què t’espera a bord.',
    reserveTitle: 'El teu proper record\ncomença a l’aigua.',
    reserveBody: 'Tria una sortida i confirma la data i les places a la plataforma oficial de reserves.',
    perPerson: 'per persona', guests: 'Persones', total: 'Total orientatiu', saturday: 'Dissabtes',
    morning: 'Matí', afternoon: 'Tarda', sunset: 'Sunset party', navigate: 'Navegació',
    anchorMode: 'Fondeig', party: 'Festa', view360: '360°', viewDeck: 'Coberta', viewDrone: 'Aèria',
    loading: 'Preparant la mar…', reserveOfficial: 'Continua a FareHarbor',
    note: 'La disponibilitat i el pagament es confirmen a FareHarbor.', faq: 'Seguretat i condicions',
    faqBody: 'Arriba al punt d’embarcament de la platja de Lloret almenys 15 minuts abans. Les sortides depenen de l’estat del mar. Consulta les condicions oficials de reserva, cancel·lació i seguretat abans de comprar.',
    footer: 'Un horitzó, moltes maneres de viure’l.', allIncluded: 'Inclòs a la travessia',
    pause: 'Bany a la cala', daylight: 'Llum mediterrània',
    touch: 'Arrossega per girar · Desplaça per apropar', photo: 'Blue Sail · Costa Brava',
  },
  fr: {
    navTour: 'L’expérience', navBoat: 'Le catamaran', navRoute: 'L’itinéraire', navBook: 'Réserver',
    eyebrow: 'Lloret de Mar · Costa Brava', headline: 'La Méditerranée\nvous attend.',
    lede: 'Quatre heures en mer, des criques cristallines et la douceur de vivre à bord. Montez à bord du catamaran partagé Blue Sail.',
    book: 'Réserver votre place', discover: 'Explorer la sortie', live: 'Scène 3D interactive',
    tour: 'L’expérience', tourTitle: 'Une journée entière. En quatre heures.',
    tourBody: 'Laissez la côte derrière vous, mouillez dans une crique et profitez de la mer à votre rythme : navigation, baignade et vie à bord.',
    departures: 'Départs le samedi', duration: 'Durée', capacity: 'Passagers', boat: 'Le bateau',
    boatTitle: 'De l’espace pour vivre la mer.', boatBody: 'Un catamaran à voile de 23 mètres conçu pour partager la Méditerranée avec de la place pour tous.',
    spec: 'Caractéristiques', route: 'L’itinéraire', routeTitle: 'La Costa Brava, vue de la mer.',
    routeBody: 'Navigation vers une crique aux eaux limpides pour nager, faire du snorkeling et se détendre. Itinéraire indicatif, susceptible de changer selon la mer et l’exploitation.',
    included: 'À bord', includedTitle: 'La mer donne le ton.',
    includedBody: 'Blue Sail s’occupe de la sortie. À vous de choisir : vous détendre sur le pont, vous baigner ou rejoindre la fête.',
    gallery: 'Instants en mer', galleryTitle: 'Ici, la vie ralentit.', galleryBody: 'Découvrez ce qui vous attend à bord.',
    reserveTitle: 'Votre prochain souvenir\ncommence sur l’eau.',
    reserveBody: 'Choisissez un départ, puis confirmez la date et les places sur la plateforme officielle.',
    perPerson: 'par personne', guests: 'Personnes', total: 'Total estimé', saturday: 'Samedis',
    morning: 'Matin', afternoon: 'Après-midi', sunset: 'Sunset party', navigate: 'Navigation',
    anchorMode: 'Au mouillage', party: 'Fête', view360: '360°', viewDeck: 'Pont', viewDrone: 'Aérienne',
    loading: 'La mer se prépare…', reserveOfficial: 'Continuer sur FareHarbor',
    note: 'Disponibilité et paiement confirmés sur FareHarbor.', faq: 'Sécurité et conditions',
    faqBody: 'Présentez-vous au point d’embarquement sur la plage de Lloret au moins 15 minutes avant le départ. Les sorties dépendent de l’état de la mer. Consultez les conditions officielles avant l’achat.',
    footer: 'Un horizon, mille façons d’en profiter.', allIncluded: 'Inclus dans la sortie',
    pause: 'Arrêt baignade', daylight: 'Lumière méditerranéenne',
    touch: 'Faites glisser pour tourner · Défilez pour zoomer', photo: 'Blue Sail · Costa Brava',
  },
};

type LocalCopy = {
  mainNav: string; language: string; menuOpen: string; menuClose: string; aboard: string; close: string;
  quality: string; auto: string; high: string; eco: string; notLive: string; apiConnected: string; apiFallback: string;
  skip: string; selectionDisclaimer: string; mapLabel: string; seaLabel: string; mapDescription: string;
  previousPhoto: string; nextPhoto: string; removeGuest: string; addGuest: string; onBoard: string;
  routeBoarding: string; routeIndicative: string; routeCondition: string; routeReturn: string;
  routeOutbound: string; routeCove: string; mapStop: string; mapReturn: string;
  modeGroup: string; cameraGroup: string; selectPhoto: string; brandHome: string;
  location: string; instagram: string; photoAlts: string[]; boatPhotoAlt: string; inclusions: string[][];
};

const localCopy: Record<Lang, LocalCopy> = {
  es: {
    mainNav: 'Navegación principal', language: 'Idioma', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú',
    aboard: 'Zonas a bordo', close: 'Cerrar detalle', quality: 'Calidad 3D', auto: 'Automática', high: 'Detalle', eco: 'Ahorro', notLive: 'Sin disponibilidad en tiempo real',
    apiConnected: 'Datos informativos conectados. La disponibilidad y el pago se confirman en FareHarbor.',
    apiFallback: 'Datos informativos de referencia. La disponibilidad y el pago se confirman en FareHarbor.',
    skip: 'Saltar al contenido', selectionDisclaimer: 'La hora y el grupo indicados aquí son orientativos: vuelve a elegir fecha, hora y plazas en FareHarbor.',
    mapLabel: 'RUTA INDICATIVA', seaLabel: 'MAR MEDITERRÁNEO', mapDescription: 'Esquema orientativo, no es una ruta marítima garantizada entre Lloret de Mar y puntos de la Costa Brava',
    previousPhoto: 'Fotografía anterior', nextPhoto: 'Fotografía siguiente', removeGuest: 'Quitar una persona', addGuest: 'Añadir una persona', onBoard: 'A BORDO',
    routeBoarding: 'Embarque y regreso', routeIndicative: 'Fase orientativa', routeCondition: 'Según el mar y la operativa', routeReturn: 'Regreso al punto de salida',
    routeOutbound: 'Navegación de ida', routeCove: 'Parada en una cala', mapStop: 'Parada en cala', mapReturn: 'Regreso',
    modeGroup: 'Modo de navegación', cameraGroup: 'Vista de cámara', selectPhoto: 'Mostrar fotografía', brandHome: 'Blue Sail Costa Brava, inicio',
    location: 'PORT DE BLANES · GIRONA', instagram: 'INSTAGRAM',
    photoAlts: ['El velero Blue Sail Costa Brava navegando frente a la costa', 'Ilustración de una cala de la Costa Brava', 'Ilustración del mar al atardecer en la Costa Brava'],
    boatPhotoAlt: 'El velero Blue Sail Costa Brava navegando frente a la costa de Lloret',
    inclusions: [['Barbacoa', 'Fruta de temporada', 'Refrescos'], ['Cerveza', 'Material de esnórquel', 'Limpieza'], ['Patrón', 'Combustible', 'Seguro'], ['Amarre en puerto base', 'Animación y DJ', 'Colchonetas gigantes']],
  },
  en: {
    mainNav: 'Main navigation', language: 'Language', menuOpen: 'Open menu', menuClose: 'Close menu', aboard: 'On-board areas', close: 'Close details',
    quality: '3D quality', auto: 'Auto', high: 'Detail', eco: 'Eco', notLive: 'No live availability', apiConnected: 'Service information connected. Availability and payment are confirmed on FareHarbor.',
    apiFallback: 'Reference information only. Availability and payment are confirmed on FareHarbor.', skip: 'Skip to content',
    selectionDisclaimer: 'The time and group size selected here are estimates: choose your date, time and places again on FareHarbor.',
    mapLabel: 'INDICATIVE ROUTE', seaLabel: 'MEDITERRANEAN SEA', mapDescription: 'Indicative illustration only, not a guaranteed sailing route between Lloret de Mar and Costa Brava points',
    previousPhoto: 'Previous photo', nextPhoto: 'Next photo', removeGuest: 'Remove one guest', addGuest: 'Add one guest', onBoard: 'ON BOARD',
    routeBoarding: 'Boarding and return', routeIndicative: 'Indicative phase', routeCondition: 'Subject to sea and operating conditions', routeReturn: 'Return to departure point',
    routeOutbound: 'Outbound sailing', routeCove: 'Cove stop', mapStop: 'Cove stop', mapReturn: 'Return',
    modeGroup: 'Sailing mode', cameraGroup: 'Camera view', selectPhoto: 'Show photo', brandHome: 'Blue Sail Costa Brava, home',
    location: 'PORT OF BLANES · GIRONA', instagram: 'INSTAGRAM',
    photoAlts: ['The Blue Sail Costa Brava yacht sailing along the coast', 'Illustration of a Costa Brava cove', 'Illustration of the sea at sunset on the Costa Brava'],
    boatPhotoAlt: 'The Blue Sail Costa Brava yacht sailing off the Lloret coast',
    inclusions: [['Barbecue', 'Seasonal fruit', 'Soft drinks'], ['Beer', 'Snorkelling gear', 'Cleaning'], ['Professional skipper', 'Fuel', 'Insurance'], ['Base-port mooring', 'Entertainment and DJ', 'Giant inflatables']],
  },
  ca: {
    mainNav: 'Navegació principal', language: 'Idioma', menuOpen: 'Obrir el menú', menuClose: 'Tancar el menú', aboard: 'Zones a bord', close: 'Tancar el detall',
    quality: 'Qualitat 3D', auto: 'Automàtica', high: 'Detall', eco: 'Estalvi', notLive: 'Sense disponibilitat en temps real', apiConnected: 'Dades informatives connectades. La disponibilitat i el pagament es confirmen a FareHarbor.',
    apiFallback: 'Dades informatives de referència. La disponibilitat i el pagament es confirmen a FareHarbor.', skip: 'Ves al contingut',
    selectionDisclaimer: 'L’hora i el grup indicats aquí són orientatius: torna a triar la data, l’hora i les places a FareHarbor.',
    mapLabel: 'RUTA ORIENTATIVA', seaLabel: 'MAR MEDITERRÀNIA', mapDescription: 'Esquema orientatiu, no és una ruta marítima garantida entre Lloret de Mar i punts de la Costa Brava',
    previousPhoto: 'Fotografia anterior', nextPhoto: 'Fotografia següent', removeGuest: 'Treure una persona', addGuest: 'Afegir una persona', onBoard: 'A BORD',
    routeBoarding: 'Embarcament i tornada', routeIndicative: 'Fase orientativa', routeCondition: 'Segons la mar i l’operativa', routeReturn: 'Tornada al punt de sortida',
    routeOutbound: 'Navegació d’anada', routeCove: 'Parada en una cala', mapStop: 'Parada en cala', mapReturn: 'Tornada',
    modeGroup: 'Mode de navegació', cameraGroup: 'Vista de càmera', selectPhoto: 'Mostra la fotografia', brandHome: 'Blue Sail Costa Brava, inici',
    location: 'PORT DE BLANES · GIRONA', instagram: 'INSTAGRAM',
    photoAlts: ['El veler Blue Sail Costa Brava navegant prop de la costa', 'Il·lustració d’una cala de la Costa Brava', 'Il·lustració del mar al capvespre a la Costa Brava'],
    boatPhotoAlt: 'El veler Blue Sail Costa Brava navegant davant de la costa de Lloret',
    inclusions: [['Barbacoa', 'Fruita de temporada', 'Refrescos'], ['Cervesa', 'Material d’esnòrquel', 'Neteja'], ['Patró professional', 'Combustible', 'Assegurança'], ['Amarratge al port base', 'Animació i DJ', 'Matalassos gegants']],
  },
  fr: {
    mainNav: 'Navigation principale', language: 'Langue', menuOpen: 'Ouvrir le menu', menuClose: 'Fermer le menu', aboard: 'Espaces à bord', close: 'Fermer le détail',
    quality: 'Qualité 3D', auto: 'Auto', high: 'Détaillée', eco: 'Économie', notLive: 'Disponibilité non consultée en direct', apiConnected: 'Informations du service connectées. Disponibilité et paiement confirmés sur FareHarbor.',
    apiFallback: 'Informations de référence. Disponibilité et paiement confirmés sur FareHarbor.', skip: 'Aller au contenu',
    selectionDisclaimer: 'L’horaire et le groupe sélectionnés ici sont indicatifs : choisissez à nouveau date, horaire et places sur FareHarbor.',
    mapLabel: 'ITINÉRAIRE INDICATIF', seaLabel: 'MER MÉDITERRANÉE', mapDescription: 'Schéma indicatif, pas un itinéraire maritime garanti entre Lloret de Mar et des sites de la Costa Brava',
    previousPhoto: 'Photo précédente', nextPhoto: 'Photo suivante', removeGuest: 'Retirer une personne', addGuest: 'Ajouter une personne', onBoard: 'À BORD',
    routeBoarding: 'Embarquement et retour', routeIndicative: 'Phase indicative', routeCondition: 'Selon la mer et l’exploitation', routeReturn: 'Retour au point de départ',
    routeOutbound: 'Navigation aller', routeCove: 'Arrêt dans une crique', mapStop: 'Arrêt baignade', mapReturn: 'Retour',
    modeGroup: 'Mode de navigation', cameraGroup: 'Vue de la caméra', selectPhoto: 'Afficher la photo', brandHome: 'Blue Sail Costa Brava, accueil',
    location: 'PORT DE BLANES · GÉRONE', instagram: 'INSTAGRAM',
    photoAlts: ['Le voilier Blue Sail Costa Brava naviguant le long de la côte', 'Illustration d’une crique de la Costa Brava', 'Illustration de la mer au coucher du soleil sur la Costa Brava'],
    boatPhotoAlt: 'Le voilier Blue Sail Costa Brava naviguant au large de Lloret',
    inclusions: [['Barbecue', 'Fruits de saison', 'Boissons sans alcool'], ['Bière', 'Matériel de snorkeling', 'Nettoyage'], ['Skipper professionnel', 'Carburant', 'Assurance'], ['Amarrage au port de base', 'Animation et DJ', 'Matelas gonflables géants']],
  },
};

const departures = [
  { time: '10:45', key: 'morning', sun: 'morning' as const },
  { time: '15:00', key: 'afternoon', sun: 'day' as const },
  { time: '19:00', key: 'sunset', sun: 'sunset' as const },
] as const;

const fareharbor = 'https://fareharbor.com/embeds/book/catamaranlloret/?button-tags=bluesailcostabrava-asn&ref=bluesailcostabrava-asn&asn=bluesailcostabrava-eur&asn-ref=bluesailcostabrava-asn&full-items=yes&flow=935351';
const gallery = ['/images/bluesail-velero.jpg', '/images/cala-ilustracion.svg', '/images/atardecer-ilustracion.svg'];
type HotspotText = { title: string; body: string };
const hotspotCopy: Record<BoatHotspot, Record<Lang, HotspotText>> = {
  barbecue: {
    es: { title: 'Barbacoa a bordo', body: 'La página oficial incluye barbacoa y servicio de comida durante la salida.' },
    en: { title: 'On-board barbecue', body: 'The official page lists a barbecue and food service during the trip.' },
    ca: { title: 'Barbacoa a bord', body: 'La pàgina oficial inclou barbacoa i servei de menjar durant la sortida.' },
    fr: { title: 'Barbecue à bord', body: 'La page officielle indique un barbecue et un service de restauration pendant la sortie.' },
  },
  sunbed: {
    es: { title: 'Solárium', body: 'Una zona abierta para relajarte y disfrutar de la luz del Mediterráneo.' },
    en: { title: 'Sun deck', body: 'An open space to relax and enjoy the Mediterranean light.' },
    ca: { title: 'Solàrium', body: 'Una zona oberta per relaxar-te i gaudir de la llum mediterrània.' },
    fr: { title: 'Solarium', body: 'Un espace ouvert pour se détendre et profiter de la lumière méditerranéenne.' },
  },
  'bow-net': {
    es: { title: 'Redes de proa', body: 'La zona de proa se abre sobre el agua para sentir el viaje de cerca.' },
    en: { title: 'Bow nets', body: 'Stretch out over the water at the catamaran’s open bow.' },
    ca: { title: 'Xarxes de proa', body: 'Estira’t sobre l’aigua a la proa oberta del catamarà.' },
    fr: { title: 'Filets de proue', body: 'Détendez-vous au-dessus de l’eau sur la proue ouverte.' },
  },
};

const initialStops: RouteStop[] = [
  { name: 'Lloret de Mar', type: 'Embarque y regreso' },
  { name: 'Navegación de ida', type: 'Fase orientativa' },
  { name: 'Parada en una cala', type: 'Según condiciones' },
  { name: 'Regreso a Lloret de Mar', type: 'Fase orientativa' },
];

function preferredLanguage(): Lang {
  try {
    const saved = window.localStorage.getItem('bluesail-language');
    if (saved === 'es' || saved === 'en' || saved === 'ca' || saved === 'fr') return saved;
  } catch { /* Local storage can be disabled. */ }
  return 'es';
}

function addMinutes(time: string, minutes: number) {
  const [hours, mins] = time.split(':').map(Number);
  const total = (hours * 60 + mins + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function localizeStopName(name: string, copy: LocalCopy) {
  const normalized = name.toLocaleLowerCase('es');
  if (normalized.includes('navegación de ida')) return copy.routeOutbound;
  if (normalized.includes('parada en una cala')) return copy.routeCove;
  if (normalized.includes('regreso a lloret')) return copy.routeReturn;
  return name;
}

function localizeStopType(type: string, copy: LocalCopy) {
  const normalized = type.toLocaleLowerCase('es');
  if (normalized.includes('embarque')) return copy.routeBoarding;
  if (normalized.includes('condiciones')) return copy.routeCondition;
  if (normalized.includes('regreso')) return copy.routeReturn;
  if (normalized.includes('orientativo') || normalized.includes('fase')) return copy.routeIndicative;
  return type;
}

function Logo({ label }: { label: string }) {
  return (
    <a className="brand" href="#inicio" aria-label={label}>
      <span className="brand-mark"><Sailboat size={21} strokeWidth={1.6} /></span>
      <span>BLUE SAIL<small>COSTA BRAVA</small></span>
    </a>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(preferredLanguage);
  const [departure, setDeparture] = useState(0);
  const [guests, setGuests] = useState(2);
  const [mode, setMode] = useState<BoatMode>('sailing');
  const [camera, setCamera] = useState<CameraView>('orbit');
  const [quality, setQuality] = useState<RenderQuality>('auto');
  const [photo, setPhoto] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [hotspot, setHotspot] = useState<BoatHotspot | null>(null);
  const [tourData, setTourData] = useState<TourData | null>(null);
  const [routeStops, setRouteStops] = useState<RouteStop[]>(initialStops);
  const [apiStatus, setApiStatus] = useState<ApiStatus>('loading');

  useEffect(() => {
    document.getElementById('seo-prerender')?.remove();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const getJson = async <T,>(path: string): Promise<T | undefined> => {
      try {
        const response = await fetch(path, { signal: controller.signal });
        return response.ok ? await response.json() as T : undefined;
      } catch { return undefined; }
    };

    Promise.all([getJson<TourData>('/api/tour'), getJson<{ stops: RouteStop[] }>('/api/route')]).then(([tour, route]) => {
      if (!active) return;
      const validTour = tour
        && Number.isFinite(tour.priceEUR)
        && Number.isFinite(tour.durationHours)
        && Number.isFinite(tour.lengthMetres)
        && Number.isFinite(tour.beamMetres)
        && Number.isFinite(tour.capacity);
      const validRoute = route?.stops?.length
        && route.stops.every(stop => typeof stop.name === 'string' && typeof stop.type === 'string');
      if (validTour) setTourData(tour);
      if (validRoute) setRouteStops(route.stops);
      setApiStatus(validTour && validRoute ? 'connected' : 'fallback');
    });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try { window.localStorage.setItem('bluesail-language', lang); } catch { /* Local storage can be disabled. */ }
  }, [lang]);

  useEffect(() => {
    if (!hotspot) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHotspot(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hotspot]);

  const t = ui[lang];
  const copy = localCopy[lang];
  const price = tourData?.priceEUR ?? 48;
  const duration = tourData?.durationHours ?? 4;
  const length = tourData?.lengthMetres ?? 23;
  const beam = tourData?.beamMetres ?? 8;
  const capacity = tourData?.capacity ?? 123;
  const total = useMemo(() => guests * price, [guests, price]);
  const modeNames: Record<BoatMode, string> = { sailing: t.navigate, anchor: t.anchorMode, party: t.party };
  const cameraNames: Record<CameraView, string> = { orbit: t.view360, deck: t.viewDeck, aerial: t.viewDrone };
  const selectedDeparture = departures[departure];
  const arriveAtCove = addMinutes(selectedDeparture.time, 60);
  const leaveCove = addMinutes(selectedDeparture.time, 180);
  const arriveAtShore = addMinutes(selectedDeparture.time, 240);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileNav(false);
  };

  return (
    <>
      <a className="skip-link" href="#contenido">{copy.skip}</a>
      <main id="contenido">
        <section className="hero" id="inicio">
          <div className="hero-scene" aria-label={copy.mapDescription}>
            <Suspense fallback={<div className="scene-loading"><Waves size={18} />{t.loading}</div>}>
              <HeroScene
                mode={mode}
                departure={selectedDeparture.sun}
                camera={camera}
                quality={quality}
                onHotspot={spot => { setHotspot(spot); setCamera('deck'); }}
              />
            </Suspense>
          </div>
          <div className="hero-atmosphere" />
          <header className="header">
            <Logo label={copy.brandHome} />
            <button
              className="mobile-menu"
              aria-expanded={mobileNav}
              aria-controls="primary-navigation"
              onClick={() => setMobileNav(open => !open)}
              aria-label={mobileNav ? copy.menuClose : copy.menuOpen}
            >{mobileNav ? <X /> : <Menu />}</button>
            <nav id="primary-navigation" className={mobileNav ? 'nav nav-open' : 'nav'} aria-label={copy.mainNav}>
              <button onClick={() => scrollTo('experiencia')}>{t.navTour}</button>
              <button onClick={() => scrollTo('catamaran')}>{t.navBoat}</button>
              <button onClick={() => scrollTo('ruta')}>{t.navRoute}</button>
              <label className="lang-select">
                <span className="sr-only">{copy.language}</span>
                <select value={lang} onChange={event => setLang(event.target.value as Lang)} aria-label={copy.language}>
                  <option value="es">ES</option><option value="en">EN</option><option value="ca">CA</option><option value="fr">FR</option>
                </select>
                <ChevronDown size={13} />
              </label>
              <button className="nav-cta" onClick={() => scrollTo('reserva')}>{t.navBook}<ArrowUpRight size={14} /></button>
            </nav>
          </header>

          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" />{t.eyebrow}</div>
            <h1>{t.headline.split('\n').map((line, index) => <span key={line}>{line}{index === 0 && <br />}</span>)}</h1>
            <p>{t.lede}</p>
            <div className="hero-actions">
              <button className="button button-light" onClick={() => scrollTo('reserva')}>{t.book}<ArrowUpRight size={16} /></button>
              <button className="text-link" onClick={() => scrollTo('experiencia')}>{t.discover}<ArrowDown size={15} /></button>
            </div>
          </div>

          <div className="hero-meta">
            <span><Compass size={14} /> 41°41′ N &nbsp; 2°51′ E</span>
            <span className="scene-label"><span className="live-dot" />{t.live}</span>
          </div>

          <div className="scene-toolbar">
            <div className="mode-switch" role="group" aria-label={copy.modeGroup}>
              {(['sailing', 'anchor', 'party'] as BoatMode[]).map(item => (
                <button key={item} aria-pressed={mode === item} className={mode === item ? 'selected' : ''} onClick={() => setMode(item)}>
                  {item === 'sailing' ? <Wind size={14} /> : item === 'anchor' ? <Anchor size={14} /> : <Sparkles size={14} />}
                  <span>{modeNames[item]}</span>
                </button>
              ))}
            </div>
            <div className="camera-switch" role="group" aria-label={copy.cameraGroup}>
              {(['orbit', 'deck', 'aerial'] as CameraView[]).map(item => (
                <button key={item} title={cameraNames[item]} aria-label={cameraNames[item]} aria-pressed={camera === item} className={camera === item ? 'selected' : ''} onClick={() => setCamera(item)}>
                  {item === 'orbit' ? '360°' : item === 'deck' ? t.viewDeck.toLocaleUpperCase(lang) : t.viewDrone.toLocaleUpperCase(lang)}
                </button>
              ))}
            </div>
            <label className="quality-control">
              <span className="sr-only">{copy.quality}</span>
              <select value={quality} onChange={event => setQuality(event.target.value as RenderQuality)} aria-label={copy.quality}>
                <option value="auto">{copy.auto}</option><option value="high">{copy.high}</option><option value="eco">{copy.eco}</option>
              </select>
            </label>
          </div>

          <details className="hotspot-directory">
            <summary>{copy.aboard}</summary>
            <div>{(['barbecue', 'sunbed', 'bow-net'] as BoatHotspot[]).map(spot => (
              <button key={spot} onClick={() => { setHotspot(spot); setCamera('deck'); }}>{hotspotCopy[spot][lang].title}</button>
            ))}</div>
          </details>
          <div className="drag-hint">{t.touch}</div>
          {hotspot && (
            <aside className="hotspot-info" role="region" aria-label={hotspotCopy[hotspot][lang].title} aria-live="polite">
              <button onClick={() => setHotspot(null)} aria-label={copy.close}><X size={14} /></button>
              <small>{copy.onBoard}</small>
              <strong>{hotspotCopy[hotspot][lang].title}</strong>
              <p>{hotspotCopy[hotspot][lang].body}</p>
            </aside>
          )}
        </section>

        <div className="fact-ribbon">
          <div><span>{length}<span className="unit">m</span></span><small>{t.boat}</small></div>
          <div><span>{duration}<span className="unit">h</span></span><small>{t.duration}</small></div>
          <div><span>{capacity}</span><small>{t.capacity}</small></div>
          <div className="ribbon-price"><span>{price}<span className="unit">€</span></span><small>{t.perPerson}</small></div>
        </div>

        <section className="experience section-pad" id="experiencia">
          <div className="section-heading">
            <div><div className="eyebrow dark"><span>01</span> / {t.tour}</div><h2>{t.tourTitle}</h2></div>
            <p className="section-intro">{t.tourBody}</p>
          </div>
          <div className="timeline">
            <div className="timeline-track">
              <div className="timeline-line" /><div className="timeline-progress" />
              <div className="time-stop"><span>01</span><b>{selectedDeparture.time}</b><small>{t.navigate}</small></div>
              <div className="time-stop"><span>02</span><b>~{arriveAtCove}</b><small>{t.pause}</small></div>
              <div className="time-stop"><span>03</span><b>~{leaveCove}</b><small>{t.navigate}</small></div>
              <div className="time-stop"><span>04</span><b>~{arriveAtShore}</b><small>{t.navRoute}</small></div>
            </div>
            <div className="timeline-footer">
              <span><Clock3 size={15} /> 1 h {t.navigate.toLocaleLowerCase(lang)}</span>
              <span><Waves size={15} /> 2 h {t.pause.toLocaleLowerCase(lang)}</span>
              <span><Wind size={15} /> 1 h {t.navigate.toLocaleLowerCase(lang)}</span>
            </div>
          </div>
          <div className="departure-row">
            <div><p className="eyebrow dark"><span>02</span> / {t.departures}</p><h3>{t.daylight}</h3></div>
            <div className="departure-buttons">
              {departures.map((slot, index) => (
                <button key={slot.time} aria-pressed={departure === index} onClick={() => setDeparture(index)} className={departure === index ? 'departure-active' : ''}>
                  <span>{slot.time}</span><small>{t[slot.key]}</small>{index === 2 && <span className="sunset-mark" aria-hidden="true">↗</span>}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="boat-section" id="catamaran">
          <div className="boat-photo"><img src="/images/bluesail-velero.jpg" alt={copy.boatPhotoAlt} loading="lazy" /><span className="photo-label">BLUE SAIL · COSTA BRAVA</span></div>
          <div className="boat-copy">
            <div className="eyebrow"><span>03</span> / {t.boat}</div><h2>{t.boatTitle}</h2><p>{t.boatBody}</p>
            <div className="specs">
              <div><b>{length} × {beam} <small>m</small></b><span>{t.spec}</span></div>
              <div><b>{capacity}</b><span>{t.capacity}</span></div>
              <div><b>{duration} <small>h</small></b><span>{t.duration}</span></div>
            </div>
            <button className="boat-view-link" onClick={() => { setCamera('deck'); scrollTo('inicio'); }}><span>{t.viewDeck}</span><ArrowUpRight size={16} /></button>
          </div>
        </section>

        <section className="route-section section-pad" id="ruta">
          <div className="route-copy">
            <div className="eyebrow dark"><span>04</span> / {t.route}</div><h2>{t.routeTitle}</h2><p>{t.routeBody}</p>
            <div className="route-stops">{routeStops.map((stop, index) => (
              <div key={`${stop.name}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><b>{localizeStopName(stop.name, copy)}</b><small>{localizeStopType(stop.type, copy)}</small></div>
            ))}</div>
          </div>
          <div className="map-art" role="img" aria-label={copy.mapDescription}>
            <div className="map-grid" />
            <svg viewBox="0 0 600 530" className="coast-svg" aria-hidden="true">
              <path className="coast-land" d="M350-20 C310 50 390 90 335 135 C290 180 380 212 327 266 C288 308 375 354 312 405 C275 442 340 475 276 550 L620 550 L620-20Z" />
              <path className="depth-line depth-1" d="M20 50 Q260 80 345 140 T340 275 T320 430 Q270 490 330 530" />
              <path className="depth-line depth-2" d="M0 96 Q225 130 307 180 T294 295 T288 412 Q250 480 300 540" />
              <path className="route-path" d="M248 437 C240 365 296 342 258 278 S306 180 270 100" />
              <circle className="map-dot" cx="248" cy="437" r="8" /><circle className="map-dot map-dot-alt" cx="258" cy="278" r="7" /><circle className="map-dot map-dot-alt" cx="270" cy="100" r="7" />
            </svg>
            <div className="map-title"><Compass size={17} /><span>COSTA BRAVA<small>{copy.mapLabel}</small></span></div>
            <span className="map-place place-one">Lloret de Mar</span><span className="map-place place-two">{copy.mapStop}</span>
            <span className="map-place place-three">{copy.mapReturn}</span>
            <div className="map-distance"><span>⟵</span> {copy.seaLabel}</div>
          </div>
        </section>

        <section className="included-section section-pad">
          <div className="section-heading">
            <div><div className="eyebrow dark"><span>05</span> / {t.included}</div><h2>{t.includedTitle}</h2></div>
            <p className="section-intro">{t.includedBody}</p>
          </div>
          <div className="included-grid">{copy.inclusions.map((group, index) => (
            <div className="included-item" key={group[0]}><span className="included-index">0{index + 1}</span>
              <div>{group.map(item => <span key={item}><Check size={14} />{item}</span>)}</div>
            </div>
          ))}</div>
          <p className="safety-note"><ShieldCheck size={18} /><span>{t.faqBody} <a href="https://bluesailcostabrava.com/lloret/fiesta-barco/catamaran-compartido/" target="_blank" rel="noreferrer">{t.faq}<ArrowUpRight size={13} /></a></span></p>
        </section>

        <section className="gallery-section section-pad" id="galeria">
          <div className="gallery-head">
            <div><div className="eyebrow"><span>06</span> / {t.gallery}</div><h2>{t.galleryTitle}</h2><p>{t.galleryBody}</p></div>
            <div className="gallery-controls">
              <button onClick={() => setPhoto((photo + gallery.length - 1) % gallery.length)} aria-label={copy.previousPhoto}><ArrowLeft /></button>
              <span>0{photo + 1}<i> / 0{gallery.length}</i></span>
              <button onClick={() => setPhoto((photo + 1) % gallery.length)} aria-label={copy.nextPhoto}><ArrowRight /></button>
            </div>
          </div>
          <div className="gallery-main">
            <img key={gallery[photo]} src={gallery[photo]} alt={copy.photoAlts[photo]} loading="lazy" />
            <div className="gallery-caption"><span>{copy.photoAlts[photo]}</span><span>{t.photo}</span></div>
            <button className="gallery-next" onClick={() => setPhoto((photo + 1) % gallery.length)} aria-label={copy.nextPhoto}><ArrowRight /></button>
          </div>
          <div className="gallery-thumbs">{gallery.map((src, index) => (
            <button key={src} aria-current={photo === index ? 'true' : undefined} className={photo === index ? 'thumb-active' : ''} onClick={() => setPhoto(index)} aria-label={`${copy.selectPhoto} ${index + 1}`}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}</div>
        </section>

        <section className="booking-section" id="reserva">
          <div className="booking-orb" />
          <div className="booking-info">
            <div className="eyebrow"><span>07</span> / {t.navBook}</div>
            <h2>{t.reserveTitle.split('\n').map((line, index) => <span key={line}>{line}{index === 0 && <br />}</span>)}</h2>
            <p>{t.reserveBody}</p>
            <div className="booking-bullets">
              <span><Check size={14} /> {t.duration}: {duration} h</span><span><Check size={14} /> {t.saturday}</span>
              <span><Check size={14} /> {t.perPerson}: {price} €</span>
            </div>
          </div>
          <div className="booking-card">
            <div className="booking-card-top"><span>{t.daylight}</span><span className="booking-capacity"><span className="live-dot" />{copy.notLive}</span></div>
            <div className="slot-choices">
              {departures.map((slot, index) => (
                <button key={slot.time} aria-pressed={departure === index} onClick={() => setDeparture(index)} className={departure === index ? 'slot-active' : ''}>
                  <span>{slot.time}</span><small>{t[slot.key]}</small>
                </button>
              ))}
            </div>
            <div className="guest-row">
              <div><span>{t.guests}</span><small>{t.perPerson} · {price} €</small></div>
              <div className="stepper">
                <button disabled={guests <= 1} onClick={() => setGuests(Math.max(1, guests - 1))} aria-label={copy.removeGuest}><Minus size={14} /></button>
                <span aria-live="polite" aria-atomic="true">{guests}</span>
                <button disabled={guests >= 20} onClick={() => setGuests(Math.min(20, guests + 1))} aria-label={copy.addGuest}><Plus size={14} /></button>
              </div>
            </div>
            <div className="total-row"><span>{t.total}</span><b>{total} €</b></div>
            <a className="button button-coral" href={fareharbor} target="_blank" rel="noreferrer">{t.reserveOfficial}<ArrowUpRight size={16} /></a>
            <p className="booking-disclaimer">{copy.selectionDisclaimer} {t.note}</p>
            <p className={`api-status api-${apiStatus}`} role="status" aria-live="polite">
              {apiStatus === 'loading' ? t.loading : apiStatus === 'connected' ? copy.apiConnected : copy.apiFallback}
            </p>
          </div>
          <div className="booking-watermark" aria-hidden="true">BS</div>
        </section>

        <footer className="footer">
          <Logo label={copy.brandHome} /><p>{t.footer}</p>
          <div className="footer-meta">
            <span>{copy.location}</span>
            <a href="https://www.instagram.com/bluesailblanes/" target="_blank" rel="noreferrer">{copy.instagram}<ArrowUpRight size={12} /></a>
            <a href="https://bluesailcostabrava.com/lloret/fiesta-barco/catamaran-compartido/" target="_blank" rel="noreferrer">{t.faq}<ArrowUpRight size={12} /></a>
            <span>© BLUE SAIL COSTA BRAVA</span>
          </div>
        </footer>
      </main>
    </>
  );
}
