import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  ClosetCollection,
  ClosetItem,
  FieldGuideSpot,
  TopFilter,
  Trip,
} from './types';
import {
  deleteTripLocal,
  getAllTripsLocal,
  saveTripLocal,
  saveTripsBulkLocal,
} from './lib/db';
import {
  deleteTripFromSupabase,
  fetchClosetCollections,
  fetchClosetItems,
  fetchFieldGuideSpots,
  fetchSupabaseTrips,
  getAuthSession,
  onAuthStateChange,
  syncTripToSupabase,
} from './lib/supabase';
import { AUSTRALIA_TRIP, LEGACY_SAMPLE_TRIP_IDS } from './lib/seedData';
import { nextCatalogNumber } from './lib/tripUtils';
import { Spine } from './components/Layout/Spine';
import { TopNav } from './components/Layout/TopNav';
import { TripIndexView } from './components/Trips/TripIndexView';
import { TripDetailView } from './components/TripDetail/TripDetailView';
import { NewTripModal } from './components/Trips/NewTripModal';
import { SettingsModal } from './components/Settings/SettingsModal';
import './styles/styles.scss';
import './App.scss';

const stripEmojiNote = (note?: string): string | undefined => {
  if (!note) return note;
  const cleaned = note
    .replace(/BOOKED\s*✅\s*·\s*/gi, '')
    .replace(/BOOKED\s*✅/gi, '')
    .replace(/✅/g, '')
    .trim();
  return cleaned || undefined;
};

const migrateTripRecord = (t: Trip): { trip: Trip; changed: boolean } => {
  const apisTodo = AUSTRALIA_TRIP.todos.find((td) => td.id === 'td-aus-15');
  const needsApisTodo =
    t.id === AUSTRALIA_TRIP.id &&
    Boolean(apisTodo) &&
    !t.todos.some((td) => td.id === 'td-aus-15' || /apis|secure flight/i.test(td.text));

  const isAus = t.id === AUSTRALIA_TRIP.id;
  const hasSydMelFlight =
    isAus &&
    t.flights.some(
      (f) =>
        f.fromAirport?.toUpperCase() === 'SYD' && f.toAirport?.toUpperCase() === 'MEL'
    );

  let costsChanged = false;
  const nextFlights = isAus
    ? t.flights.map((f) => {
        if (!f.cost && (f.id === 'flt-aus-out' || /QF\s*12/i.test(f.flightNumber || ''))) {
          costsChanged = true;
          return { ...f, cost: 486 };
        }
        if (!f.cost && (f.id === 'flt-aus-ret' || /QF\s*93/i.test(f.flightNumber || ''))) {
          costsChanged = true;
          return { ...f, cost: 494 };
        }
        if (
          !f.cost &&
          f.fromAirport?.toUpperCase() === 'SYD' &&
          f.toAirport?.toUpperCase() === 'MEL'
        ) {
          costsChanged = true;
          return { ...f, cost: 118 };
        }
        return f;
      })
    : t.flights;

  const nextAccommodations = isAus
    ? t.accommodations.map((a) => {
        if (
          (a.id === 'acc-aus-mel' || /prahran/i.test(a.name || '')) &&
          (a.cost === 734 || a.cost === 734.05 || !a.cost)
        ) {
          costsChanged = true;
          return { ...a, cost: 367 };
        }
        if (/macleay/i.test(a.name || '') && a.cost && a.cost > 400) {
          costsChanged = true;
          return { ...a, cost: 293 };
        }
        return a;
      })
    : t.accommodations;

  const nextTransport =
    isAus && hasSydMelFlight
      ? t.transport.filter((tr) => {
          const isPlaceholder = tr.id === 'trn-aus-syd-mel' && tr.cost === 106;
          if (isPlaceholder) costsChanged = true;
          return !isPlaceholder;
        })
      : t.transport;

  const hasEmoji =
    JSON.stringify(t).includes('✅') ||
    (isAus && t.pinnedSpotIds.length === 0);

  if (!hasEmoji && !needsApisTodo && !costsChanged) return { trip: t, changed: false };

  const nextTodos =
    needsApisTodo && apisTodo
      ? (() => {
          const idx = t.todos.findIndex((td) => td.id === 'td-aus-7');
          if (idx >= 0) {
            return [...t.todos.slice(0, idx + 1), apisTodo, ...t.todos.slice(idx + 1)];
          }
          return [...t.todos, apisTodo];
        })()
      : t.todos;

  if (isAus) {
    if (!hasEmoji) {
      return {
        changed: true,
        trip: {
          ...t,
          flights: nextFlights,
          accommodations: nextAccommodations,
          transport: nextTransport,
          todos: nextTodos,
          updatedAt: Date.now(),
        },
      };
    }
    return {
      changed: true,
      trip: {
        ...AUSTRALIA_TRIP,
        flights: nextFlights,
        accommodations: nextAccommodations,
        transport: nextTransport,
        packedGarments: t.packedGarments,
        linkedCapsuleIds: t.linkedCapsuleIds,
        packedEssentials: t.packedEssentials,
        todos: nextTodos,
        reflection: t.reflection,
        pinnedSpotIds:
          t.pinnedSpotIds.length > 0 ? t.pinnedSpotIds : AUSTRALIA_TRIP.pinnedSpotIds,
        updatedAt: Date.now(),
      },
    };
  }

  return {
    changed: true,
    trip: {
      ...t,
      notes: stripEmojiNote(t.notes),
      flights: t.flights.map((f) => ({
        ...f,
        bookingStatus: f.bookingStatus || (f.notes?.includes('✅') ? 'confirmed' : undefined),
        notes: stripEmojiNote(f.notes),
      })),
      accommodations: t.accommodations.map((a) => ({
        ...a,
        bookingStatus: a.bookingStatus || (a.notes?.includes('✅') ? 'confirmed' : undefined),
        notes: stripEmojiNote(a.notes),
      })),
      transport: t.transport.map((tr) => ({
        ...tr,
        notes: stripEmojiNote(tr.notes),
      })),
      updatedAt: Date.now(),
    },
  };
};

export const App: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<TopFilter>('all');
  const [newTripOpen, setNewTripOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [session, setSession] = useState<Session | null>(null);
  const [closetItems, setClosetItems] = useState<ClosetItem[]>([]);
  const [closetCollections, setClosetCollections] = useState<ClosetCollection[]>([]);
  const [fieldGuideSpots, setFieldGuideSpots] = useState<FieldGuideSpot[]>(() => {
    try {
      const cached = sessionStorage.getItem('archival_fg_spots_cache_v2');
      return cached ? (JSON.parse(cached) as FieldGuideSpot[]) : [];
    } catch {
      return [];
    }
  });
  const [spotsLoading, setSpotsLoading] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('archival_fg_spots_cache_v2');
    } catch {
      return true;
    }
  });

  const refreshCloudData = useCallback(async (isAuthed: boolean, cities?: string[]) => {
    setSpotsLoading((prev) => prev && fieldGuideSpots.length === 0);
    const initialCities = cities && cities.length > 0 ? cities : undefined;
    const [remoteSpots, remoteCloset, remoteCapsules, remoteTrips] = await Promise.all([
      fetchFieldGuideSpots(initialCities),
      isAuthed ? fetchClosetItems() : Promise.resolve(null),
      isAuthed ? fetchClosetCollections() : Promise.resolve(null),
      isAuthed ? fetchSupabaseTrips() : Promise.resolve(null),
    ]);

    let finalSpots = remoteSpots;
    if (remoteTrips && remoteTrips.length > 0) {
      const remoteCities = Array.from(
        new Set(remoteTrips.flatMap((t) => t.destinations).map((c) => c.trim()).filter(Boolean))
      );
      const fetchedSet = new Set((initialCities || []).map((c) => c.toLowerCase()));
      const hasNewCities =
        initialCities &&
        remoteCities.some((c) => !fetchedSet.has(c.toLowerCase()));
      if (hasNewCities && remoteCities.length > 0) {
        const expandedSpots = await fetchFieldGuideSpots(remoteCities);
        if (expandedSpots) {
          finalSpots = expandedSpots;
        }
      }
    }

    if (finalSpots) {
      setFieldGuideSpots(finalSpots);
      try {
        sessionStorage.setItem('archival_fg_spots_cache_v2', JSON.stringify(finalSpots));
      } catch {
        // ignore storage quota errors
      }
    }
    setSpotsLoading(false);
    if (remoteCloset) setClosetItems(remoteCloset);
    if (remoteCapsules) setClosetCollections(remoteCapsules);

    if (remoteTrips) {
      const cleanedRemote = remoteTrips
        .filter((t) => !LEGACY_SAMPLE_TRIP_IDS.includes(t.id))
        .map((t) => {
          const { trip, changed } = migrateTripRecord(t);
          if (changed) {
            syncTripToSupabase(trip);
          }
          return trip;
        });
      if (cleanedRemote.length > 0) {
        setTrips(cleanedRemote);
        await saveTripsBulkLocal(cleanedRemote);
      } else {
        // Ensure Australia trip is synced to cloud if remote table is empty
        setTrips((current) => {
          const toSync = current.length > 0 ? current : [AUSTRALIA_TRIP];
          toSync.forEach((t) => {
            syncTripToSupabase(t);
          });
          return toSync;
        });
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      // Remove any old sample trips from IndexedDB
      for (const sampleId of LEGACY_SAMPLE_TRIP_IDS) {
        await deleteTripLocal(sampleId);
      }

      const localTrips = (await getAllTripsLocal())
        .filter((t) => !LEGACY_SAMPLE_TRIP_IDS.includes(t.id))
        .map((t) => migrateTripRecord(t).trip);
      if (!active) return;

      const initialTrips = localTrips.length > 0 ? localTrips : [AUSTRALIA_TRIP];
      if (localTrips.length > 0) {
        setTrips(localTrips);
        await saveTripsBulkLocal(localTrips);
      } else {
        setTrips([AUSTRALIA_TRIP]);
        await saveTripLocal(AUSTRALIA_TRIP);
      }
      setLoaded(true);

      const initialCities = Array.from(
        new Set(initialTrips.flatMap((t) => t.destinations).map((c) => c.trim()).filter(Boolean))
      );

      const currentSession = await getAuthSession();
      if (!active) return;
      setSession(currentSession);
      await refreshCloudData(Boolean(currentSession), initialCities);
    })();

    let initialAuthEvent = true;
    const unsub = onAuthStateChange((nextSession) => {
      if (initialAuthEvent) {
        initialAuthEvent = false;
        return;
      }
      setSession(nextSession);
      if (nextSession) {
        refreshCloudData(true);
      } else {
        setClosetItems([]);
        setClosetCollections([]);
        refreshCloudData(false);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [refreshCloudData]);

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) || null,
    [trips, selectedTripId]
  );

  const handleCreateTrip = async (trip: Trip) => {
    setTrips((prev) => [trip, ...prev]);
    setSelectedTripId(trip.id);
    await saveTripLocal(trip);
    if (session) {
      await syncTripToSupabase(trip);
    }
  };

  const handleUpdateTrip = async (updated: Trip) => {
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    await saveTripLocal(updated);
    if (session) {
      await syncTripToSupabase(updated);
    }
  };

  const handleDeleteTrip = async (id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id));
    setSelectedTripId(null);
    await deleteTripLocal(id);
    if (session) {
      await deleteTripFromSupabase(id);
    }
  };

  const tripCities = useMemo(
    () =>
      Array.from(
        new Set(trips.flatMap((t) => t.destinations).map((c) => c.trim()).filter(Boolean))
      ),
    [trips]
  );

  return (
    <div className={`archival-shell ${embedded ? 'is-embedded' : ''}`}>
      {!embedded && (
        <Spine
          currentViewLabel={selectedTrip ? selectedTrip.catalogNumber : activeFilter}
        />
      )}

      <div className="archival-main">
        <TopNav
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          selectedTripTitle={selectedTrip?.title}
          onBackToIndex={() => setSelectedTripId(null)}
          onOpenNewTrip={() => setNewTripOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          totalTrips={trips.length}
          isCloudSignedIn={Boolean(session)}
        />

        <main className="archival-content">
          {!loaded ? null : selectedTrip ? (
            <TripDetailView
              trip={selectedTrip}
              closetItems={closetItems}
              closetCollections={closetCollections}
              fieldGuideSpots={fieldGuideSpots}
              spotsLoading={spotsLoading}
              isCloudSignedIn={Boolean(session)}
              onOpenSettings={() => setSettingsOpen(true)}
              onCapsuleCreated={(col) =>
                setClosetCollections((prev) => {
                  const exists = prev.some((c) => c.id === col.id);
                  return exists
                    ? prev.map((c) => (c.id === col.id ? col : c))
                    : [col, ...prev];
                })
              }
              onUpdateTrip={handleUpdateTrip}
              onDeleteTrip={handleDeleteTrip}
            />
          ) : (
            <TripIndexView
              trips={trips}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onSelectTrip={setSelectedTripId}
              onOpenNewTrip={() => setNewTripOpen(true)}
            />
          )}
        </main>
      </div>

      <NewTripModal
        open={newTripOpen}
        onClose={() => setNewTripOpen(false)}
        nextCatalog={nextCatalogNumber(trips)}
        onCreateTrip={handleCreateTrip}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        session={session}
        trips={trips}
        closetCount={closetItems.length}
        spotsCount={fieldGuideSpots.length}
        onRefreshCloud={() => refreshCloudData(Boolean(session), tripCities)}
      />
    </div>
  );
};

export default App;
