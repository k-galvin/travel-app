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
import { nextCatalogNumber } from './lib/tripUtils';
import { Spine } from './components/Layout/Spine';
import { TopNav } from './components/Layout/TopNav';
import { TripIndexView } from './components/Trips/TripIndexView';
import { TripDetailView } from './components/TripDetail/TripDetailView';
import { NewTripModal } from './components/Trips/NewTripModal';
import { SettingsModal } from './components/Settings/SettingsModal';
import './styles/styles.scss';
import './App.scss';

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
      setTrips(remoteTrips);
      await saveTripsBulkLocal(remoteTrips);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const localTrips = await getAllTripsLocal();
      if (!active) return;

      setTrips(localTrips);
      setLoaded(true);

      const initialCities = Array.from(
        new Set(localTrips.flatMap((t) => t.destinations).map((c) => c.trim()).filter(Boolean))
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
