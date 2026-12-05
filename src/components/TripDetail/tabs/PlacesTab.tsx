import React, { useMemo, useState } from 'react';
import { FieldGuideSpot, Trip, TripPlace } from '../../../types';
import { makeId, mapsSearchUrl } from '../../../lib/tripUtils';
import { MapPin, Star, Check, ExternalLink, Plus, Trash2 } from 'lucide-react';

interface PlacesTabProps {
  trip: Trip;
  fieldGuideSpots: FieldGuideSpot[];
  spotsLoading: boolean;
  onUpdateTrip: (updated: Trip) => void;
}

const FIELD_GUIDE_BASE = 'https://k-galvin.github.io/field-guide/';

const resolveSpotPhotoUrl = (raw?: string): string | null => {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${FIELD_GUIDE_BASE}${trimmed.replace(/^\/+/, '')}`;
};

export const PlacesTab: React.FC<PlacesTabProps> = ({
  trip,
  fieldGuideSpots,
  spotsLoading,
  onUpdateTrip,
}) => {
  const [showAllSpots, setShowAllSpots] = useState(false);
  const [cityFilter, setCityFilter] = useState<string>('pinned');
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState(trip.destinations[0] || '');
  const [newCategory, setNewCategory] = useState('coffee_matcha');
  const [newNotes, setNewNotes] = useState('');

  const matchingSpots = useMemo(() => {
    const destLower = trip.destinations.map((d) => d.toLowerCase());
    const base =
      showAllSpots || trip.destinations.length === 0
        ? fieldGuideSpots
        : fieldGuideSpots.filter((spot) => {
            const cityLower = spot.city.toLowerCase();
            return (
              trip.pinnedSpotIds.includes(spot.id) ||
              destLower.some((d) => cityLower.includes(d) || d.includes(cityLower))
            );
          });

    return [...base].sort((a, b) => {
      const aPinned = trip.pinnedSpotIds.includes(a.id) ? 0 : 1;
      const bPinned = trip.pinnedSpotIds.includes(b.id) ? 0 : 1;
      if (aPinned !== bPinned) return aPinned - bPinned;
      return a.city.localeCompare(b.city) || a.name.localeCompare(b.name);
    });
  }, [fieldGuideSpots, trip.destinations, trip.pinnedSpotIds, showAllSpots]);

  const visibleSpots = useMemo(() => {
    if (showAllSpots) return matchingSpots;
    if (cityFilter === 'pinned') {
      const pinned = matchingSpots.filter((s) => trip.pinnedSpotIds.includes(s.id));
      return pinned.length > 0 ? pinned : matchingSpots;
    }
    if (cityFilter === 'all') return matchingSpots;
    return matchingSpots.filter(
      (s) => s.city.toLowerCase() === cityFilter.toLowerCase()
    );
  }, [matchingSpots, cityFilter, showAllSpots, trip.pinnedSpotIds]);

  const togglePin = (spotId: string) => {
    const pinned = trip.pinnedSpotIds.includes(spotId)
      ? trip.pinnedSpotIds.filter((id) => id !== spotId)
      : [...trip.pinnedSpotIds, spotId];
    onUpdateTrip({ ...trip, pinnedSpotIds: pinned, updatedAt: Date.now() });
  };

  const toggleVisitedSpot = (spotId: string) => {
    const visited = trip.visitedSpotIds.includes(spotId)
      ? trip.visitedSpotIds.filter((id) => id !== spotId)
      : [...trip.visitedSpotIds, spotId];
    onUpdateTrip({ ...trip, visitedSpotIds: visited, updatedAt: Date.now() });
  };

  const addCustomPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const place: TripPlace = {
      id: makeId('plc'),
      name: newName.trim(),
      city: newCity.trim() || trip.destinations[0] || '',
      category: newCategory,
      notes: newNotes.trim() || undefined,
      visited: false,
      source: 'trip',
    };
    onUpdateTrip({
      ...trip,
      customPlaces: [...trip.customPlaces, place],
      updatedAt: Date.now(),
    });
    setNewName('');
    setNewNotes('');
  };

  return (
    <div className="detail-stack">
      {/* FIELD GUIDE SYNCED SPOTS */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <MapPin size={15} className="text-accent" />
            <h3>Field Guide Spots</h3>
            <span className="count-badge font-mono">{matchingSpots.length}</span>
            <span className="source-badge font-mono">
              FIELD-GUIDE LIVE ({fieldGuideSpots.length})
            </span>
          </div>
          <button
            type="button"
            className="archival-btn-secondary"
            onClick={() => setShowAllSpots((s) => !s)}
          >
            {showAllSpots ? 'FILTER BY TRIP CITIES' : `SHOW ALL (${fieldGuideSpots.length})`}
          </button>
        </div>

        {!showAllSpots && matchingSpots.length > 0 && (
          <div className="filter-pill-row">
            {trip.pinnedSpotIds.length > 0 && (
              <button
                type="button"
                className={`mini-pill ${cityFilter === 'pinned' ? 'active' : ''}`}
                onClick={() => setCityFilter('pinned')}
              >
                PINNED ({matchingSpots.filter((s) => trip.pinnedSpotIds.includes(s.id)).length})
              </button>
            )}
            <button
              type="button"
              className={`mini-pill ${cityFilter === 'all' ? 'active' : ''}`}
              onClick={() => setCityFilter('all')}
            >
              ALL MATCHING ({matchingSpots.length})
            </button>
            {trip.destinations.map((dest) => {
              const count = matchingSpots.filter(
                (s) => s.city.toLowerCase() === dest.toLowerCase()
              ).length;
              return (
                <button
                  key={dest}
                  type="button"
                  className={`mini-pill ${cityFilter.toLowerCase() === dest.toLowerCase() ? 'active' : ''}`}
                  onClick={() => setCityFilter(dest)}
                >
                  {dest.toUpperCase()} ({count})
                </button>
              );
            })}
          </div>
        )}

        {spotsLoading && fieldGuideSpots.length === 0 ? (
          <p className="panel-empty font-mono" style={{ fontSize: '11px', letterSpacing: '0.12em' }}>
            LOADING FIELD GUIDE SPOTS…
          </p>
        ) : visibleSpots.length === 0 ? (
          <p className="panel-empty">
            No Field Guide spots matched {trip.destinations.join(', ')}. Toggle "Show All" to browse your entire guide.
          </p>
        ) : (
          <div className="places-grid">
            {visibleSpots.map((spot) => {
              const isPinned = trip.pinnedSpotIds.includes(spot.id);
              const isVisited =
                trip.visitedSpotIds.includes(spot.id) || spot.status === 'visited';
              const photoUrl = brokenPhotoIds[spot.id]
                ? null
                : resolveSpotPhotoUrl(spot.photoUrl);
              return (
                <div
                  key={spot.id}
                  className={`place-card ${photoUrl ? 'has-photo' : ''} ${isPinned ? 'is-pinned' : ''} ${isVisited ? 'is-visited' : ''}`}
                >
                  {photoUrl && (
                    <div className="place-photo-wrap">
                      <img
                        src={photoUrl}
                        alt={spot.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenPhotoIds((prev) => ({ ...prev, [spot.id]: true }))
                        }
                      />
                    </div>
                  )}
                  <div className="place-card-body">
                    <div className="place-card-top">
                      <span className="archival-overline text-accent">
                        {spot.city} {spot.neighborhood ? `· ${spot.neighborhood}` : ''}
                      </span>
                      <div className="place-actions">
                        <button
                          type="button"
                          className={`mini-icon-btn ${isPinned ? 'active' : ''}`}
                          onClick={() => togglePin(spot.id)}
                          title={isPinned ? 'Unpin from trip' : 'Pin for this trip'}
                        >
                          <Star size={13} fill={isPinned ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          className={`mini-icon-btn ${isVisited ? 'visited' : ''}`}
                          onClick={() => toggleVisitedSpot(spot.id)}
                          title={isVisited ? 'Marked visited' : 'Mark visited'}
                        >
                          <Check size={13} />
                        </button>
                      </div>
                    </div>
                    <h4>{spot.name}</h4>
                    <div className="place-meta font-mono">
                      <span>{spot.category.replace(/_/g, ' ')}</span>
                      {spot.hours && <span>· {spot.hours}</span>}
                    </div>
                    {spot.notes && <p className="record-notes">{spot.notes}</p>}
                    <a
                      href={mapsSearchUrl(`${spot.name} ${spot.city}`)}
                      target="_blank"
                      rel="noreferrer"
                      className="maps-link"
                    >
                      view on maps <ExternalLink size={11} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* TRIP-SPECIFIC PLACES */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <Plus size={15} className="text-accent" />
            <h3>Trip-Specific Places</h3>
            <span className="count-badge font-mono">{trip.customPlaces.length}</span>
          </div>
        </div>

        <form onSubmit={addCustomPlace} className="inline-add-form wrap">
          <input
            className="archival-input"
            placeholder="Place name (e.g. Local ceramics exhibition)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <input
            className="archival-input inline-city"
            placeholder="City"
            value={newCity}
            onChange={(e) => setNewCity(e.target.value)}
          />
          <select
            className="archival-select inline-select"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
          >
            <option value="coffee_matcha">Coffee / Matcha</option>
            <option value="food_dining">Food / Dining</option>
            <option value="museums_art">Museum / Gallery</option>
            <option value="shopping_craft">Craft / Shop</option>
            <option value="books">Books / Cinema</option>
            <option value="other">Other</option>
          </select>
          <input
            className="archival-input"
            placeholder="Notes (optional)"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
          />
          <button type="submit" className="archival-btn-primary">
            ADD PLACE
          </button>
        </form>

        {trip.customPlaces.length > 0 && (
          <div className="checklist" style={{ marginTop: '1rem' }}>
            {trip.customPlaces.map((p) => (
              <div key={p.id} className={`checklist-row ${p.visited ? 'is-done' : ''}`}>
                <label className="checklist-label">
                  <input
                    type="checkbox"
                    checked={p.visited}
                    onChange={() =>
                      onUpdateTrip({
                        ...trip,
                        customPlaces: trip.customPlaces.map((x) =>
                          x.id === p.id ? { ...x, visited: !x.visited } : x
                        ),
                        updatedAt: Date.now(),
                      })
                    }
                  />
                  <span>
                    <strong>{p.name}</strong> {p.city ? `(${p.city})` : ''}
                    {p.notes ? ` — ${p.notes}` : ''}
                  </span>
                </label>
                <div className="checklist-right">
                  <a
                    href={mapsSearchUrl(`${p.name} ${p.city}`)}
                    target="_blank"
                    rel="noreferrer"
                    className="maps-link"
                  >
                    maps <ExternalLink size={11} />
                  </a>
                  <button
                    type="button"
                    className="icon-delete-btn"
                    onClick={() =>
                      onUpdateTrip({
                        ...trip,
                        customPlaces: trip.customPlaces.filter((x) => x.id !== p.id),
                        updatedAt: Date.now(),
                      })
                    }
                    aria-label="Delete place"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
