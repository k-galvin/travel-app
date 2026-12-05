import { FieldGuideSpot } from '../types';

export interface NeighborhoodProfile {
  id: string;
  city: string;
  name: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  vibe: string[];
  description: string;
  transitNote?: string;
  matchKeywords: string[];
  fallbackPhotoUrl?: string;
}

export interface CityMapConfig {
  city: string;
  center: [number, number];
  zoom: number;
}

export const CITY_MAP_CONFIGS: Record<string, CityMapConfig> = {
  sydney: { city: 'Sydney', center: [-33.878, 151.213], zoom: 13 },
  melbourne: { city: 'Melbourne', center: [-37.826, 144.988], zoom: 13 },
};

const CURATED_NEIGHBORHOODS: NeighborhoodProfile[] = [
  // --- SYDNEY ---
  {
    id: 'syd-surry-hills',
    city: 'Sydney',
    name: 'Surry Hills',
    lat: -33.8845,
    lng: 151.2115,
    radiusMeters: 620,
    vibe: ['Design', 'Indie Cinema', 'Coffee'],
    description:
      'Inner-city Victorian terraces mixed with warehouse conversions, specialty coffee roasters, and independent film culture. Easy walking distance to Central Station and the airport train.',
    transitNote: '5 min walk to Central Station (T8 Airport Line). Shortlist base: Veriu Sydney Central.',
    matchKeywords: ['surry hills', 'haymarket', 'chippendale'],
  },
  {
    id: 'syd-paddington',
    city: 'Sydney',
    name: 'Paddington',
    lat: -33.8848,
    lng: 151.2265,
    radiusMeters: 620,
    vibe: ['Galleries', 'Bookshops', 'Terraces'],
    description:
      'Leafy streets lined with cast-iron lacework terraces, independent fashion boutiques, art galleries, and neighborhood wine bars centered around Oxford Street and William Street.',
    transitNote: 'Easy walk from Surry Hills or quick bus along Oxford St.',
    matchKeywords: ['paddington'],
  },
  {
    id: 'syd-darlinghurst',
    city: 'Sydney',
    name: 'Darlinghurst',
    lat: -33.8775,
    lng: 151.219,
    radiusMeters: 500,
    vibe: ['Creative Strip', 'Stationery', 'Cafes'],
    description:
      'Compact, lively pocket bridging the CBD and Paddington—known for small-format design shops, florists, bakeries, and late-night bars tucked into side lanes.',
    transitNote: 'Walkable from Museum, Kings Cross, and Paddington.',
    matchKeywords: ['darlinghurst'],
  },
  {
    id: 'syd-potts-point',
    city: 'Sydney',
    name: 'Potts Point',
    lat: -33.8705,
    lng: 151.2248,
    radiusMeters: 520,
    vibe: ['Art Deco', 'Tree-Lined', 'Dining'],
    description:
      'Village-like peninsula overlooking the harbour with dense Art Deco apartment blocks, plane-tree boulevards along Macleay Street, and some of Sydney’s best bistros.',
    transitNote: 'Kings Cross Station nearby. Shortlist stays: Macleay Hotel, Hotel Challis.',
    matchKeywords: ['potts point', 'kings cross'],
  },
  {
    id: 'syd-domain-harbour',
    city: 'Sydney',
    name: 'Circular Quay & The Domain',
    lat: -33.8645,
    lng: 151.2175,
    radiusMeters: 680,
    vibe: ['Architecture', 'Gardens', 'Museums'],
    description:
      'Sydney’s civic waterfront anchored by the Opera House, the Royal Botanic Garden, and the SANAA-designed Sydney Modern wing at the Art Gallery of NSW.',
    transitNote: 'Ferry hub at Circular Quay (easy hop across to Lavender Bay).',
    matchKeywords: ['the domain', 'bennelong', 'circular quay', 'cbd'],
  },
  {
    id: 'syd-newtown-marrickville',
    city: 'Sydney',
    name: 'Newtown & Marrickville',
    lat: -33.902,
    lng: 151.174,
    radiusMeters: 1050,
    vibe: ['Inner West', 'Bookshops', 'Roasters'],
    description:
      'Laid-back Inner West corridor stretching from King Street’s indie bookshops and vintage stores down into Marrickville’s industrial coffee roasters and bakeries.',
    transitNote: '10–15 min train from Central Station (T2 / T8).',
    matchKeywords: ['newtown', 'marrickville', 'enmore', 'eveleigh', 'alexandria'],
  },
  {
    id: 'syd-lavender-bay',
    city: 'Sydney',
    name: 'Lavender Bay',
    lat: -33.8445,
    lng: 151.209,
    radiusMeters: 520,
    vibe: ['Harbourside', 'Secret Garden', 'Quiet'],
    description:
      'Steep, quiet North Shore enclave framed by the Harbour Bridge and home to Wendy Whiteley’s lush, hand-built Secret Garden overlooking the water.',
    transitNote: 'Short ferry from Circular Quay to Milsons Point Wharf.',
    matchKeywords: ['lavender bay', 'milsons point'],
  },

  // --- MELBOURNE ---
  {
    id: 'mel-prahran-south-yarra',
    city: 'Melbourne',
    name: 'Prahran & South Yarra',
    lat: -37.8475,
    lng: 144.992,
    radiusMeters: 780,
    vibe: ['Your Base', 'Markets', 'Gardens'],
    description:
      'Tree-lined inner-south neighborhoods centered on Prahran Market, Chapel Street, and the Royal Botanic Gardens. Relaxed morning rhythm with fast tram and train access everywhere.',
    transitNote: 'Booked base: Light-Filled 2BR Apartment, Prahran (tram at door, 10 min train to CBD).',
    matchKeywords: ['prahran', 'south yarra'],
  },
  {
    id: 'mel-armadale',
    city: 'Melbourne',
    name: 'Armadale',
    lat: -37.8555,
    lng: 145.019,
    radiusMeters: 650,
    vibe: ['High Street', 'Boutiques', 'Homewares'],
    description:
      'Polished, sunlit shopping village along High Street packed with Australian fashion flagships, homewares studios, antique dealers, and quiet neighborhood cafés.',
    transitNote: 'Walkable from Prahran or 2 stops on the #6 tram.',
    matchKeywords: ['armadale'],
  },
  {
    id: 'mel-cremorne',
    city: 'Melbourne',
    name: 'Cremorne',
    lat: -37.8285,
    lng: 144.9945,
    radiusMeters: 520,
    vibe: ['Bakeries', 'Bathhouse', 'Warehouse'],
    description:
      'Tiny former industrial pocket wedged between Richmond and South Yarra, now home to cult sourdough bakeries, serene bathhouses, and design studios.',
    transitNote: '10 min walk north from South Yarra / Prahran across the Yarra River.',
    matchKeywords: ['cremorne', 'richmond'],
  },
  {
    id: 'mel-fitzroy',
    city: 'Melbourne',
    name: 'Fitzroy',
    lat: -37.7985,
    lng: 144.9785,
    radiusMeters: 720,
    vibe: ['Galleries', 'Bookshops', 'Wine Bars'],
    description:
      'Melbourne’s bohemian cultural heart—Gertrude Street’s design stores and wine bars, Brunswick Street’s indie bookshops, and weekend craft markets.',
    transitNote: 'Tram #86 or #11 direct from the CBD.',
    matchKeywords: ['fitzroy'],
  },
  {
    id: 'mel-collingwood',
    city: 'Melbourne',
    name: 'Collingwood',
    lat: -37.8025,
    lng: 144.9895,
    radiusMeters: 620,
    vibe: ['Warehouse Cafes', 'Japanese Design', 'Vintage'],
    description:
      'Red-brick industrial laneways turned into minimalist coffee roasters, Japanese concept stores, curated consignment shops, and natural wine rooms.',
    transitNote: 'Immediately east of Fitzroy—walkable as one continuous loop.',
    matchKeywords: ['collingwood'],
  },
  {
    id: 'mel-carlton',
    city: 'Melbourne',
    name: 'Carlton',
    lat: -37.8005,
    lng: 144.967,
    radiusMeters: 620,
    vibe: ['Italianate', 'Wine Rooms', 'Leafy'],
    description:
      'Historic university-adjacent neighborhood of bluestone terraces, garden squares, classic espresso bars, and understated neighborhood wine rooms.',
    transitNote: 'Easy walk west from Fitzroy or tram up Lygon/Swanston St.',
    matchKeywords: ['carlton'],
  },
  {
    id: 'mel-cbd-southbank',
    city: 'Melbourne',
    name: 'CBD & Southbank',
    lat: -37.8145,
    lng: 144.9655,
    radiusMeters: 850,
    vibe: ['Laneways', 'Architecture', 'Museums'],
    description:
      'Grid of bluestone arcades and tucked-away bookshops leading from the domed State Library Victoria across the Yarra to NGV International.',
    transitNote: 'Free Tram Zone covers the entire CBD; Southern Cross Station connects to SkyBus.',
    matchKeywords: ['cbd', 'southbank'],
  },
  {
    id: 'mel-northcote-thornbury',
    city: 'Melbourne',
    name: 'Northcote & Thornbury',
    lat: -37.768,
    lng: 144.999,
    radiusMeters: 950,
    vibe: ['Art Books', 'Local Strip', 'Unhurried'],
    description:
      'Relaxed northern High Street corridor known for independent art-book publishers, small ceramics studios, and neighborhood cafés away from the center.',
    transitNote: 'Tram #86 straight up from Fitzroy / Collingwood.',
    matchKeywords: ['northcote', 'thornbury', 'brunswick'],
  },
  {
    id: 'mel-st-kilda-camberwell',
    city: 'Melbourne',
    name: 'St Kilda & Bayside',
    lat: -37.8655,
    lng: 144.974,
    radiusMeters: 780,
    vibe: ['Seaside', 'Sunset Pier', 'Sunday Market'],
    description:
      'Bayside promenade and historic wooden pier for golden-hour walks over Port Phillip Bay, paired on Sundays with Camberwell’s sprawling vintage market inland.',
    transitNote: 'Tram #96 or #16 to St Kilda Pier; Alamein/Belgrave train to Camberwell Market.',
    matchKeywords: ['st kilda', 'camberwell'],
  },
];

const FIELD_GUIDE_BASE = 'https://k-galvin.github.io/field-guide/';

export const resolvePhoto = (raw?: string): string | null => {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${FIELD_GUIDE_BASE}${trimmed.replace(/^\/+/, '')}`;
};

export interface EnrichedNeighborhood extends NeighborhoodProfile {
  spots: FieldGuideSpot[];
  photoUrl: string | null;
}

export const buildNeighborhoodsForCity = (
  city: string,
  allSpots: FieldGuideSpot[]
): EnrichedNeighborhood[] => {
  const cityLower = city.toLowerCase();
  const citySpots = allSpots.filter(
    (s) =>
      s.city.toLowerCase().includes(cityLower) ||
      cityLower.includes(s.city.toLowerCase())
  );

  const curated = CURATED_NEIGHBORHOODS.filter(
    (n) => n.city.toLowerCase() === cityLower
  );

  if (curated.length > 0) {
    return curated.map((profile) => {
      const matched = citySpots.filter((s) => {
        const hay = `${s.neighborhood} ${s.name}`.toLowerCase();
        return profile.matchKeywords.some((kw) => hay.includes(kw));
      });
      const firstPhoto = matched.find((s) => Boolean(s.photoUrl))?.photoUrl;
      return {
        ...profile,
        spots: matched,
        photoUrl: resolvePhoto(firstPhoto || profile.fallbackPhotoUrl),
      };
    });
  }

  // Fallback for any non-curated destination: cluster live Field Guide spots by neighborhood
  const groups = new Map<string, FieldGuideSpot[]>();
  for (const s of citySpots) {
    const key = s.neighborhood?.trim() || city;
    const arr = groups.get(key) || [];
    arr.push(s);
    groups.set(key, arr);
  }

  const derived: EnrichedNeighborhood[] = [];
  for (const [name, spots] of groups.entries()) {
    const withCoords = spots.filter(
      (s) => typeof s.lat === 'number' && typeof s.lng === 'number' && !Number.isNaN(s.lat)
    );
    if (withCoords.length === 0) continue;
    const avgLat = withCoords.reduce((sum, s) => sum + (s.lat || 0), 0) / withCoords.length;
    const avgLng = withCoords.reduce((sum, s) => sum + (s.lng || 0), 0) / withCoords.length;
    const firstPhoto = spots.find((s) => Boolean(s.photoUrl))?.photoUrl;
    derived.push({
      id: `auto-${cityLower}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      city,
      name,
      lat: avgLat,
      lng: avgLng,
      radiusMeters: 600,
      vibe: Array.from(new Set(spots.map((s) => s.category.replace(/_/g, ' ')))).slice(0, 3),
      description: `${spots.length} curated ${spots.length === 1 ? 'spot' : 'spots'} from your Field Guide in ${name}.`,
      matchKeywords: [name.toLowerCase()],
      spots,
      photoUrl: resolvePhoto(firstPhoto),
    });
  }

  return derived.sort((a, b) => b.spots.length - a.spots.length);
};
