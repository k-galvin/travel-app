import React, { useMemo, useState } from 'react';
import { TopFilter, Trip } from '../../types';
import {
  formatDateRange,
  getDaysRelativeLabel,
  getPackingProgress,
  getTodoProgress,
  getTripNights,
  getTripStatus,
  getTripTotalCost,
} from '../../lib/tripUtils';
import {
  Search,
  Plane,
  Building2,
  CheckSquare,
  Luggage,
  MapPin,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import './TripIndexView.scss';

interface TripIndexViewProps {
  trips: Trip[];
  activeFilter: TopFilter;
  onFilterChange: (filter: TopFilter) => void;
  onSelectTrip: (tripId: string) => void;
  onOpenNewTrip: () => void;
}

export const TripIndexView: React.FC<TripIndexViewProps> = ({
  trips,
  activeFilter,
  onFilterChange,
  onSelectTrip,
  onOpenNewTrip,
}) => {
  const [query, setQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<string>('all');

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const t of trips) {
      if (t.startDate) set.add(t.startDate.slice(0, 4));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [trips]);

  const filteredTrips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trips.filter((t) => {
      const status = getTripStatus(t);
      if (activeFilter !== 'all' && status !== activeFilter) return false;
      if (yearFilter !== 'all' && !t.startDate.startsWith(yearFilter)) return false;
      if (!q) return true;

      const haystack = [
        t.title,
        t.subtitle,
        t.catalogNumber,
        ...t.destinations,
        t.notes,
        t.reflection?.highlights,
        t.reflection?.favoriteSpot,
        ...t.accommodations.map((a) => `${a.name} ${a.address}`),
        ...t.flights.map((f) => `${f.airline} ${f.flightNumber} ${f.fromAirport} ${f.toAirport}`),
        ...t.customPlaces.map((p) => p.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [trips, activeFilter, yearFilter, query]);

  const activeTrips = useMemo(
    () => filteredTrips.filter((t) => getTripStatus(t) === 'active'),
    [filteredTrips]
  );

  const upcomingTrips = useMemo(
    () =>
      filteredTrips
        .filter((t) => getTripStatus(t) === 'upcoming')
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [filteredTrips]
  );

  const pastTrips = useMemo(
    () =>
      filteredTrips
        .filter((t) => getTripStatus(t) === 'past')
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [filteredTrips]
  );

  const renderTripCard = (trip: Trip, wide = false) => {
    const status = getTripStatus(trip);
    const nights = getTripNights(trip);
    const packing = getPackingProgress(trip);
    const todos = getTodoProgress(trip);
    const totalCost = getTripTotalCost(trip);
    const primaryFlight = trip.flights[0];
    const primaryStay = trip.accommodations[0];

    return (
      <article
        key={trip.id}
        className={`trip-card status-${status} ${wide ? 'trip-card-wide' : ''}`}
        onClick={() => onSelectTrip(trip.id)}
        tabIndex={0}
        role="button"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectTrip(trip.id);
          }
        }}
      >
        <div className="trip-card-top">
          <div className="trip-card-meta-left">
            <span className="archival-overline text-accent">{trip.catalogNumber}</span>
            <span className={`status-pill status-${status}`}>
              {getDaysRelativeLabel(trip)}
            </span>
          </div>
          <ArrowUpRight size={15} className="trip-card-arrow" />
        </div>

        <div className={wide ? 'trip-card-wide-body' : undefined}>
          <div className="trip-card-primary">
            <h3 className="trip-card-title">{trip.title}</h3>
            {trip.subtitle && (
              <p className="trip-card-subtitle font-editorial">{trip.subtitle}</p>
            )}

            <div className="trip-card-dates font-mono">
              <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
              {nights > 0 && <span className="dot">·</span>}
              {nights > 0 && <span>{nights} {nights === 1 ? 'NIGHT' : 'NIGHTS'}</span>}
            </div>

            {trip.destinations.length > 0 && (
              <div className="trip-card-destinations">
                {trip.destinations.map((dest) => (
                  <span key={dest} className="dest-tag font-mono">
                    <MapPin size={10} />
                    {dest}
                  </span>
                ))}
              </div>
            )}
          </div>

          {wide && (
            <div className="trip-card-summary">
              {primaryFlight && (
                <div className="summary-row">
                  <span className="archival-overline">OUTBOUND</span>
                  <span className="summary-val font-mono">
                    {primaryFlight.fromAirport} → {primaryFlight.toAirport} · {primaryFlight.airline} {primaryFlight.flightNumber}
                  </span>
                </div>
              )}
              {primaryStay && (
                <div className="summary-row">
                  <span className="archival-overline">STAY</span>
                  <span className="summary-val">{primaryStay.name}</span>
                </div>
              )}
              <div className="summary-row">
                <span className="archival-overline">PINNED PLACES</span>
                <span className="summary-val font-mono">
                  {trip.pinnedSpotIds.length + trip.customPlaces.length} spots from Field Guide
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="trip-card-stats font-mono">
          <span title="Flights">
            <Plane size={12} /> {trip.flights.length} flights
          </span>
          <span title="Accommodations">
            <Building2 size={12} /> {trip.accommodations.length} stays
          </span>
          <span title="Packing progress">
            <Luggage size={12} /> {packing.packed}/{packing.total} packed
          </span>
          <span title="Pre-trip TODOs">
            <CheckSquare size={12} /> {todos.done}/{todos.total} todos
          </span>
          {totalCost > 0 && (
            <span className="cost-stat">${totalCost.toLocaleString()}</span>
          )}
        </div>

        {status === 'past' && trip.reflection?.highlights && (
          <p className="trip-card-excerpt">{trip.reflection.highlights}</p>
        )}
      </article>
    );
  };

  return (
    <div className="trip-index-view">
      <section className="index-hero">
        <div>
          <span className="archival-overline text-accent">PERSONAL TRAVEL ARCHIVE</span>
          <h2 className="index-heading">
            Upcoming &amp; Past <span className="font-editorial">Journeys</span>
          </h2>
        </div>

        <div className="index-controls">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Search trips, hotels, flights, notes…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search trips"
            />
          </div>

          {years.length > 1 && (
            <select
              className="archival-select year-select font-mono"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filter by year"
            >
              <option value="all">ALL YEARS</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
      </section>

      <div className="mobile-filter-bar">
        {(['all', 'upcoming', 'active', 'past'] as TopFilter[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`mobile-filter-chip font-mono ${activeFilter === tab ? 'active' : ''}`}
            onClick={() => onFilterChange(tab)}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {filteredTrips.length === 0 ? (
        <div className="empty-index">
          <span className="archival-overline">NO MATCHING RECORDS</span>
          <p>No trips match your current filter.</p>
          <button type="button" className="archival-btn-primary" onClick={onOpenNewTrip}>
            <Plus size={13} />
            CREATE NEW TRIP
          </button>
        </div>
      ) : (
        <div className="trip-sections">
          {activeTrips.length > 0 && (
            <section className="trip-section">
              <div className="section-header">
                <span className="archival-overline text-accent">IN PROGRESS</span>
                <span className="section-count font-mono">
                  {String(activeTrips.length).padStart(2, '0')}
                </span>
              </div>
              <div className="trip-grid trip-grid-featured">
                {activeTrips.map((t) => renderTripCard(t, true))}
              </div>
            </section>
          )}

          {upcomingTrips.length > 0 && (
            <section className="trip-section">
              <div className="section-header">
                <span className="archival-overline text-accent">UPCOMING</span>
                <span className="section-count font-mono">
                  {String(upcomingTrips.length).padStart(2, '0')}
                </span>
              </div>
              <div className={`trip-grid ${upcomingTrips.length <= 2 ? 'trip-grid-featured' : ''}`}>
                {upcomingTrips.map((t) => renderTripCard(t, upcomingTrips.length <= 2))}
              </div>
            </section>
          )}

          {pastTrips.length > 0 && (
            <section className="trip-section">
              <div className="section-header">
                <span className="archival-overline">PAST ARCHIVE</span>
                <span className="section-count font-mono">
                  {String(pastTrips.length).padStart(2, '0')}
                </span>
              </div>
              <div className="trip-grid">
                {pastTrips.map((t) => renderTripCard(t, false))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
