import React, { useState } from 'react';
import {
  ClosetCollection,
  ClosetItem,
  FieldGuideSpot,
  Trip,
  TripTab,
} from '../../types';
import {
  formatDateRange,
  getDaysRelativeLabel,
  getPackingProgress,
  getTodoProgress,
  getTripNights,
  getTripStatus,
  getTripTotalCost,
  mapsSearchUrl,
} from '../../lib/tripUtils';
import { LogisticsTab } from './tabs/LogisticsTab';
import { MapTab } from './tabs/MapTab';
import { PackingTab } from './tabs/PackingTab';
import { PlacesTab } from './tabs/PlacesTab';
import { NotesArchiveTab, ScheduleTab, TodosTab } from './tabs/TodosAndNotesTabs';
import {
  Plane,
  Building2,
  Luggage,
  CheckSquare,
  ExternalLink,
  Globe,
  Coins,
  Plug,
  CloudSun,
  Pencil,
  Check,
  ChevronRight,
} from 'lucide-react';
import './TripDetailView.scss';

interface TripDetailViewProps {
  trip: Trip;
  closetItems: ClosetItem[];
  closetCollections: ClosetCollection[];
  fieldGuideSpots: FieldGuideSpot[];
  spotsLoading: boolean;
  isCloudSignedIn: boolean;
  onOpenSettings: () => void;
  onCapsuleCreated: (collection: ClosetCollection) => void;
  onUpdateTrip: (updated: Trip) => void;
  onDeleteTrip: (id: string) => void;
}

const TABS: { id: TripTab; label: string }[] = [
  { id: 'overview', label: 'overview' },
  { id: 'logistics', label: 'flights & stays' },
  { id: 'schedule', label: 'schedule' },
  { id: 'map', label: 'map' },
  { id: 'places', label: 'places' },
  { id: 'packing', label: 'packing' },
  { id: 'todos', label: 'todos' },
  { id: 'notes', label: 'notes & archive' },
];

export const TripDetailView: React.FC<TripDetailViewProps> = ({
  trip,
  closetItems,
  closetCollections,
  fieldGuideSpots,
  spotsLoading,
  isCloudSignedIn,
  onOpenSettings,
  onCapsuleCreated,
  onUpdateTrip,
  onDeleteTrip,
}) => {
  const [activeTab, setActiveTab] = useState<TripTab>('overview');
  const [editingPractical, setEditingPractical] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);

  const status = getTripStatus(trip);
  const nights = getTripNights(trip);
  const packing = getPackingProgress(trip);
  const todos = getTodoProgress(trip);
  const totalCost = getTripTotalCost(trip);

  const updatePractical = (field: keyof Trip['practicalInfo'], value: string) => {
    onUpdateTrip({
      ...trip,
      practicalInfo: { ...trip.practicalInfo, [field]: value },
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="trip-detail-view">
      {/* TRIP HEADER */}
      <header className="trip-detail-header">
        <div className="header-top-meta">
          <span className="archival-overline text-accent">{trip.catalogNumber}</span>
          <span className={`status-pill status-${status}`}>{getDaysRelativeLabel(trip)}</span>
          {nights > 0 && (
            <span className="font-mono meta-dim">
              {nights} {nights === 1 ? 'NIGHT' : 'NIGHTS'}
            </span>
          )}
          {totalCost > 0 && (
            <span className="font-mono meta-dim">${totalCost.toLocaleString()} LOGGED</span>
          )}
        </div>

        <div className="header-title-row">
          <div>
            <h2 className="detail-title">{trip.title}</h2>
            {trip.subtitle && (
              <p className="detail-subtitle font-editorial">{trip.subtitle}</p>
            )}
            <p className="detail-dates font-mono">
              {formatDateRange(trip.startDate, trip.endDate)}
              {trip.destinations.length > 0 ? ` · ${trip.destinations.join(' / ')}` : ''}
            </p>
          </div>
        </div>

        <nav className="detail-tabs hide-scrollbar" aria-label="Trip sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`detail-tab ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
              aria-current={activeTab === t.id ? 'page' : undefined}
            >
              {t.label}
              {t.id === 'places' && trip.pinnedSpotIds.length + trip.customPlaces.length > 0 && (
                <span className="tab-mini-count font-mono">
                  {trip.pinnedSpotIds.length + trip.customPlaces.length}
                </span>
              )}
              {t.id === 'packing' && packing.total > 0 && (
                <span className="tab-mini-count font-mono">
                  {packing.packed}/{packing.total}
                </span>
              )}
              {t.id === 'todos' && todos.total > 0 && (
                <span className="tab-mini-count font-mono">
                  {todos.done}/{todos.total}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* TAB CONTENT */}
      {activeTab === 'overview' && (
        <div className="overview-layout">
          {/* AT-A-GLANCE CARDS */}
          <div className="overview-cards-grid">
            <button
              type="button"
              className="overview-card"
              onClick={() => setActiveTab('logistics')}
            >
              <div className="ov-top">
                <Plane size={14} className="text-accent" />
                <span className="archival-overline">FLIGHTS</span>
              </div>
              {trip.flights.length > 0 ? (
                <>
                  <div className="ov-main">
                    {trip.flights[0].fromAirport} → {trip.flights[0].toAirport}
                  </div>
                  <div className="ov-sub font-mono">
                    {trip.flights[0].airline} · {trip.flights.length} leg
                    {trip.flights.length > 1 ? 's' : ''}
                  </div>
                </>
              ) : (
                <div className="ov-empty">Add flights →</div>
              )}
            </button>

            <div className="overview-card">
              <div className="ov-top">
                <Building2 size={14} className="text-accent" />
                <span className="archival-overline">STAY</span>
              </div>
              {trip.accommodations.length > 0 ? (
                <>
                  <div className="ov-main">{trip.accommodations[0].name}</div>
                  {trip.accommodations[0].address && (
                    <a
                      href={mapsSearchUrl(
                        `${trip.accommodations[0].name} ${trip.accommodations[0].address}`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="maps-link"
                    >
                      Open in Maps <ExternalLink size={11} />
                    </a>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  className="ov-link-btn"
                  onClick={() => setActiveTab('logistics')}
                >
                  Add accommodation →
                </button>
              )}
            </div>

            <button
              type="button"
              className="overview-card"
              onClick={() => setActiveTab('packing')}
            >
              <div className="ov-top">
                <Luggage size={14} className="text-accent" />
                <span className="archival-overline">PACKING</span>
              </div>
              <div className="ov-main">
                {packing.packed} / {packing.total}
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${packing.total ? Math.round((packing.packed / packing.total) * 100) : 0}%`,
                  }}
                />
              </div>
              <div className="ov-sub font-mono">
                {trip.packedGarments.length} clothes · {trip.packedEssentials.length} essentials
              </div>
            </button>

            <button
              type="button"
              className="overview-card"
              onClick={() => setActiveTab('todos')}
            >
              <div className="ov-top">
                <CheckSquare size={14} className="text-accent" />
                <span className="archival-overline">TODOS</span>
              </div>
              <div className="ov-main">
                {todos.done} / {todos.total}
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${todos.total ? Math.round((todos.done / todos.total) * 100) : 0}%`,
                  }}
                />
              </div>
              <div className="ov-sub font-mono">
                {todos.total - todos.done} remaining
              </div>
            </button>
          </div>

          {/* PRACTICAL REFERENCE — CLEAN READ-FIRST STRIP */}
          <section className="detail-panel overview-practical-panel">
            <div className="panel-header compact">
              <span className="archival-overline text-accent">PRACTICAL REFERENCE</span>
              <button
                type="button"
                className="subtle-action-btn font-mono"
                onClick={() => setEditingPractical((v) => !v)}
              >
                {editingPractical ? (
                  <>
                    <Check size={11} /> DONE
                  </>
                ) : (
                  <>
                    <Pencil size={11} /> EDIT
                  </>
                )}
              </button>
            </div>

            {editingPractical ? (
              <div className="practical-grid">
                <div className="form-field">
                  <label>
                    <Globe size={11} /> Timezone
                  </label>
                  <input
                    className="archival-input"
                    placeholder="e.g. AEDT (UTC+11)"
                    value={trip.practicalInfo?.timezone || ''}
                    onChange={(e) => updatePractical('timezone', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>
                    <Coins size={11} /> Currency
                  </label>
                  <input
                    className="archival-input"
                    placeholder="e.g. AUD ($)"
                    value={trip.practicalInfo?.currency || ''}
                    onChange={(e) => updatePractical('currency', e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>
                    <Plug size={11} /> Plug Type
                  </label>
                  <input
                    className="archival-input"
                    placeholder="e.g. Type I"
                    value={trip.practicalInfo?.plugType || ''}
                    onChange={(e) => updatePractical('plugType', e.target.value)}
                  />
                </div>
                <div className="form-field practical-field-wide">
                  <label>
                    <CloudSun size={11} /> Weather &amp; Climate
                  </label>
                  <input
                    className="archival-input"
                    placeholder="e.g. 65–82°F, warm and sunny"
                    value={trip.practicalInfo?.weatherNotes || ''}
                    onChange={(e) => updatePractical('weatherNotes', e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <dl className="practical-read-grid">
                <div className="practical-kv">
                  <dt>
                    <Globe size={12} className="text-accent" /> Timezone
                  </dt>
                  <dd>{trip.practicalInfo?.timezone || '—'}</dd>
                </div>
                <div className="practical-kv">
                  <dt>
                    <Coins size={12} className="text-accent" /> Currency
                  </dt>
                  <dd>{trip.practicalInfo?.currency || '—'}</dd>
                </div>
                <div className="practical-kv">
                  <dt>
                    <Plug size={12} className="text-accent" /> Plug Type
                  </dt>
                  <dd>{trip.practicalInfo?.plugType || '—'}</dd>
                </div>
                <div className="practical-kv wide">
                  <dt>
                    <CloudSun size={12} className="text-accent" /> Weather
                  </dt>
                  <dd>{trip.practicalInfo?.weatherNotes || '—'}</dd>
                </div>
              </dl>
            )}
          </section>

          {/* BOTTOM 2-COLUMN ROW: NEXT TODOS + COLLAPSIBLE NOTES */}
          <div className="overview-two-col">
            <section className="detail-panel">
              <div className="panel-header compact">
                <span className="archival-overline text-accent">NEXT PRE-TRIP TODOS</span>
                <button
                  type="button"
                  className="subtle-action-btn font-mono"
                  onClick={() => setActiveTab('todos')}
                >
                  VIEW ALL ({todos.total}) <ChevronRight size={11} />
                </button>
              </div>
              {trip.todos.filter((t) => !t.done).length === 0 ? (
                <p className="panel-empty">All pre-trip TODOs complete.</p>
              ) : (
                <div className="overview-todo-list">
                  {trip.todos
                    .filter((t) => !t.done)
                    .slice(0, 4)
                    .map((item) => (
                      <label key={item.id} className="overview-todo-row">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() =>
                            onUpdateTrip({
                              ...trip,
                              todos: trip.todos.map((t) =>
                                t.id === item.id ? { ...t, done: !t.done } : t
                              ),
                              updatedAt: Date.now(),
                            })
                          }
                        />
                        <span>{item.text}</span>
                      </label>
                    ))}
                </div>
              )}
            </section>

            <section className="detail-panel">
              <div className="panel-header compact">
                <span className="archival-overline text-accent">TRIP NOTES</span>
                <button
                  type="button"
                  className="subtle-action-btn font-mono"
                  onClick={() => setEditingNotes((v) => !v)}
                >
                  {editingNotes ? (
                    <>
                      <Check size={11} /> DONE
                    </>
                  ) : (
                    <>
                      <Pencil size={11} /> EDIT
                    </>
                  )}
                </button>
              </div>

              {editingNotes ? (
                <textarea
                  className="archival-textarea"
                  style={{ minHeight: '160px' }}
                  placeholder="General planning notes, reminders…"
                  value={trip.notes || ''}
                  onChange={(e) =>
                    onUpdateTrip({ ...trip, notes: e.target.value, updatedAt: Date.now() })
                  }
                />
              ) : trip.notes ? (
                <div className="overview-notes-read">
                  <div className={`notes-body ${notesExpanded ? 'expanded' : ''}`}>
                    {trip.notes}
                  </div>
                  {trip.notes.length > 220 && (
                    <button
                      type="button"
                      className="subtle-action-btn font-mono"
                      style={{ marginTop: '0.65rem' }}
                      onClick={() => setNotesExpanded((v) => !v)}
                    >
                      {notesExpanded ? 'SHOW LESS' : 'READ FULL NOTES'}
                    </button>
                  )}
                </div>
              ) : (
                <p className="panel-empty">No notes yet.</p>
              )}
            </section>
          </div>
        </div>
      )}

      {activeTab === 'logistics' && <LogisticsTab trip={trip} onUpdateTrip={onUpdateTrip} />}
      {activeTab === 'schedule' && <ScheduleTab trip={trip} onUpdateTrip={onUpdateTrip} />}
      {activeTab === 'map' && (
        <MapTab trip={trip} fieldGuideSpots={fieldGuideSpots} />
      )}
      {activeTab === 'places' && (
        <PlacesTab
          trip={trip}
          fieldGuideSpots={fieldGuideSpots}
          spotsLoading={spotsLoading}
          onUpdateTrip={onUpdateTrip}
        />
      )}
      {activeTab === 'packing' && (
        <PackingTab
          trip={trip}
          closetItems={closetItems}
          closetCollections={closetCollections}
          isCloudSignedIn={isCloudSignedIn}
          onOpenSettings={onOpenSettings}
          onCapsuleCreated={onCapsuleCreated}
          onUpdateTrip={onUpdateTrip}
        />
      )}
      {activeTab === 'todos' && <TodosTab trip={trip} onUpdateTrip={onUpdateTrip} />}
      {activeTab === 'notes' && (
        <NotesArchiveTab
          trip={trip}
          onUpdateTrip={onUpdateTrip}
          onDeleteTrip={onDeleteTrip}
        />
      )}
    </div>
  );
};
