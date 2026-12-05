export type TripStatus = 'upcoming' | 'active' | 'past';

export type TripTab =
  | 'overview'
  | 'logistics'
  | 'schedule'
  | 'map'
  | 'places'
  | 'packing'
  | 'todos'
  | 'notes';

export type TopFilter = 'all' | 'upcoming' | 'active' | 'past';

export type BookingStatus = 'confirmed' | 'to_book';

export interface Flight {
  id: string;
  airline: string;
  flightNumber: string;
  fromAirport: string; // e.g. SFO
  toAirport: string;   // e.g. HND
  departureDate: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  arrivalDate: string;   // YYYY-MM-DD
  arrivalTime: string;   // HH:mm
  confirmationCode?: string;
  seat?: string;
  terminal?: string;
  baggage?: string;
  cost?: number;
  bookingStatus?: BookingStatus;
  notes?: string;
}

export interface Accommodation {
  id: string;
  name: string;
  address: string;
  checkInDate: string;  // YYYY-MM-DD
  checkInTime?: string; // e.g. 15:00
  checkOutDate: string; // YYYY-MM-DD
  checkOutTime?: string; // e.g. 11:00
  confirmationCode?: string;
  contact?: string;
  checkInInstructions?: string; // lockbox, door code, luggage storage
  cancellationDeadline?: string;
  cost?: number;
  bookingStatus?: BookingStatus;
  wouldStayAgain?: 'yes' | 'no' | 'maybe';
  notes?: string;
}

export type TransportType = 'train' | 'rental_car' | 'ferry' | 'transfer' | 'bus' | 'other';

export interface TransportItem {
  id: string;
  type: TransportType;
  provider: string;
  title: string; // e.g. "Nozomi Shinkansen to Kyoto"
  date: string;  // YYYY-MM-DD
  time?: string;
  pickupLocation: string;
  dropoffLocation?: string;
  confirmationCode?: string;
  cost?: number;
  bookingStatus?: BookingStatus;
  notes?: string;
}

export type ScheduleCategory = 'reservation' | 'ticket' | 'event' | 'meeting' | 'other';

export interface ScheduleItem {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  title: string;
  location?: string;
  category: ScheduleCategory;
  confirmationCode?: string;
  notes?: string;
}

export interface PackedGarment {
  itemId: string;
  name: string;
  category: string;
  catalogNumber?: string;
  designer?: string;
  color?: string;
  imageUrl?: string;
  packed: boolean;
}

export type EssentialCategory = 'toiletries' | 'tech' | 'documents' | 'health' | 'gear';

export interface PackedEssential {
  id: string;
  name: string;
  category: EssentialCategory;
  quantity?: number;
  packed: boolean;
}

export type TodoTiming = 'weeks_before' | 'week_of' | 'day_before';

export interface TodoItem {
  id: string;
  text: string;
  timing: TodoTiming;
  done: boolean;
}

export interface TripPlace {
  id: string;
  name: string;
  city: string;
  neighborhood?: string;
  category: string;
  notes?: string;
  visited: boolean;
  source: 'field-guide' | 'trip';
}

export interface DocumentItem {
  id: string;
  title: string;
  category: 'confirmation' | 'insurance' | 'id' | 'ticket' | 'contact' | 'other';
  referenceCode?: string;
  url?: string;
  notes?: string;
}

export interface PracticalInfo {
  timezone?: string;
  currency?: string;
  plugType?: string;
  weatherNotes?: string;
}

export interface TripReflection {
  highlights?: string;
  favoriteSpot?: string;
  packingHindsight?: string; // didn't wear / wish I brought
  nextTimeNotes?: string;
}

export interface Trip {
  id: string;
  catalogNumber: string; // e.g. ARC-TRV-001
  title: string;
  subtitle?: string; // e.g. "Spring Architecture & Ceramics"
  destinations: string[]; // e.g. ["Kyoto", "Tokyo"]
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  notes?: string;
  practicalInfo: PracticalInfo;
  flights: Flight[];
  accommodations: Accommodation[];
  transport: TransportItem[];
  scheduleItems: ScheduleItem[];
  packedGarments: PackedGarment[];
  linkedCapsuleIds: string[];
  packedEssentials: PackedEssential[];
  pinnedSpotIds: string[]; // IDs from field-guide `spots` table
  visitedSpotIds: string[];
  customPlaces: TripPlace[];
  todos: TodoItem[];
  documents: DocumentItem[];
  reflection: TripReflection;
  createdAt: number;
  updatedAt: number;
}

// External read-only types from Archival closet-app & field-guide
export interface ClosetItem {
  id: string;
  catalogNumber: string;
  name: string;
  category: string;
  designer?: string;
  color: string;
  seasons: string[];
  imageUrl: string;
  notes?: string;
}

export interface ClosetCollection {
  id: string;
  title: string;
  subtitle?: string;
  itemIds: string[];
}

export interface FieldGuideSpot {
  id: string;
  name: string;
  city: string;
  neighborhood: string;
  category: string;
  status: string;
  favorite: boolean;
  lat?: number;
  lng?: number;
  hours: string;
  notes: string;
  photoUrl: string;
}
