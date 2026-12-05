import React, { useMemo, useState } from 'react';
import {
  DocumentItem,
  ScheduleCategory,
  TodoTiming,
  Trip,
} from '../../../types';
import { DEFAULT_TODO_TEMPLATE } from '../../../lib/seedData';
import {
  buildAnchorSchedule,
  formatSingleDate,
  getTripTotalCost,
  makeId,
} from '../../../lib/tripUtils';
import {
  Calendar,
  CheckSquare,
  FileText,
  Plus,
  Trash2,
  ExternalLink,
  BookOpen,
} from 'lucide-react';

interface TabProps {
  trip: Trip;
  onUpdateTrip: (updated: Trip) => void;
}

// --- SCHEDULE TAB (FIXED ANCHORS ONLY) ---

export const ScheduleTab: React.FC<TabProps> = ({ trip, onUpdateTrip }) => {
  const [date, setDate] = useState(trip.startDate);
  const [time, setTime] = useState('19:00');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<ScheduleCategory>('reservation');
  const [code, setCode] = useState('');

  const grouped = useMemo(() => buildAnchorSchedule(trip), [trip]);
  const dates = Array.from(grouped.keys());

  const addScheduleItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    onUpdateTrip({
      ...trip,
      scheduleItems: [
        ...trip.scheduleItems,
        {
          id: makeId('sch'),
          date,
          time,
          title: title.trim(),
          location: location.trim() || undefined,
          category,
          confirmationCode: code.trim() || undefined,
        },
      ],
      updatedAt: Date.now(),
    });
    setTitle('');
    setLocation('');
    setCode('');
  };

  return (
    <div className="detail-stack">
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <Calendar size={15} className="text-accent" />
            <h3>Fixed Schedule &amp; Anchors</h3>
          </div>
          <span className="archival-overline">FLIGHTS · STAYS · RESERVATIONS · TICKETS</span>
        </div>

        <form onSubmit={addScheduleItem} className="inline-add-form wrap">
          <input
            type="date"
            className="archival-input inline-date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <input
            type="time"
            className="archival-input inline-time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
          <input
            className="archival-input"
            placeholder="Reservation, ticket, or timed event…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <input
            className="archival-input"
            placeholder="Location (optional)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <select
            className="archival-select inline-select"
            value={category}
            onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
          >
            <option value="reservation">Reservation</option>
            <option value="ticket">Ticket</option>
            <option value="event">Event</option>
            <option value="meeting">Meeting</option>
            <option value="other">Other</option>
          </select>
          <input
            className="archival-input inline-code"
            placeholder="Conf #"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="archival-btn-primary">
            <Plus size={12} /> ADD
          </button>
        </form>

        {dates.length === 0 ? (
          <p className="panel-empty" style={{ marginTop: '1rem' }}>
            Flights, hotel check-ins, trains, and reservations will appear here in chronological order.
          </p>
        ) : (
          <div className="anchor-timeline">
            {dates.map((d) => (
              <div key={d} className="anchor-day-group">
                <div className="anchor-day-header font-mono">
                  {formatSingleDate(d).toUpperCase()}
                </div>
                <div className="anchor-day-items">
                  {(grouped.get(d) || []).map((ev) => (
                    <div key={ev.id} className={`anchor-row kind-${ev.kind}`}>
                      <span className="anchor-time font-mono">{ev.time}</span>
                      <span className="anchor-kind font-mono">{ev.kind}</span>
                      <div className="anchor-body">
                        <div className="anchor-title">{ev.title}</div>
                        {ev.subtitle && <div className="anchor-sub">{ev.subtitle}</div>}
                      </div>
                      {ev.code && <span className="code-chip">{ev.code}</span>}
                      {ev.kind === 'schedule' && ev.sourceId && (
                        <button
                          type="button"
                          className="icon-delete-btn"
                          onClick={() =>
                            onUpdateTrip({
                              ...trip,
                              scheduleItems: trip.scheduleItems.filter((s) => s.id !== ev.sourceId),
                              updatedAt: Date.now(),
                            })
                          }
                          aria-label="Delete schedule item"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// --- PRE-TRIP TODOS TAB ---

const TIMING_LABELS: Record<TodoTiming, string> = {
  weeks_before: 'Weeks Before',
  week_of: 'Week Of Departure',
  day_before: 'Day Before',
};

export const TodosTab: React.FC<TabProps> = ({ trip, onUpdateTrip }) => {
  const [text, setText] = useState('');
  const [timing, setTiming] = useState<TodoTiming>('week_of');

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onUpdateTrip({
      ...trip,
      todos: [...trip.todos, { id: makeId('td'), text: text.trim(), timing, done: false }],
      updatedAt: Date.now(),
    });
    setText('');
  };

  const applyDefaults = () => {
    const existing = new Set(trip.todos.map((t) => t.text.toLowerCase()));
    const additions = DEFAULT_TODO_TEMPLATE.filter(
      (t) => !existing.has(t.text.toLowerCase())
    ).map((t) => ({ ...t, id: makeId('td') }));
    if (additions.length === 0) return;
    onUpdateTrip({ ...trip, todos: [...trip.todos, ...additions], updatedAt: Date.now() });
  };

  const doneCount = trip.todos.filter((t) => t.done).length;

  return (
    <div className="detail-stack">
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <CheckSquare size={15} className="text-accent" />
            <h3>Pre-Trip TODOs</h3>
            <span className="count-badge font-mono">
              {doneCount}/{trip.todos.length}
            </span>
          </div>
          <button type="button" className="archival-btn-secondary" onClick={applyDefaults}>
            + LOAD STANDARD CHECKLIST
          </button>
        </div>

        <form onSubmit={addTodo} className="inline-add-form">
          <input
            className="archival-input"
            placeholder="Add pre-trip task (e.g. Hold mail, buy eSIM, notify bank…)"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <select
            className="archival-select inline-select"
            value={timing}
            onChange={(e) => setTiming(e.target.value as TodoTiming)}
          >
            <option value="weeks_before">Weeks Before</option>
            <option value="week_of">Week Of</option>
            <option value="day_before">Day Before</option>
          </select>
          <button type="submit" className="archival-btn-primary">
            ADD
          </button>
        </form>

        {(['weeks_before', 'week_of', 'day_before'] as TodoTiming[]).map((bucket) => {
          const items = trip.todos.filter((t) => t.timing === bucket);
          if (items.length === 0) return null;
          return (
            <div key={bucket} className="todo-bucket">
              <span className="archival-overline text-accent">{TIMING_LABELS[bucket]}</span>
              <div className="checklist">
                {items.map((item) => (
                  <div key={item.id} className={`checklist-row ${item.done ? 'is-done' : ''}`}>
                    <label className="checklist-label">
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
                    <button
                      type="button"
                      className="icon-delete-btn"
                      onClick={() =>
                        onUpdateTrip({
                          ...trip,
                          todos: trip.todos.filter((t) => t.id !== item.id),
                          updatedAt: Date.now(),
                        })
                      }
                      aria-label="Delete todo"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

// --- NOTES, DOCUMENTS & POST-TRIP ARCHIVE TAB ---

interface NotesArchiveProps extends TabProps {
  onDeleteTrip: (id: string) => void;
}

export const NotesArchiveTab: React.FC<NotesArchiveProps> = ({
  trip,
  onUpdateTrip,
  onDeleteTrip,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCat, setDocCat] = useState<DocumentItem['category']>('confirmation');
  const [docCode, setDocCode] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [docNotes, setDocNotes] = useState('');

  const addDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    onUpdateTrip({
      ...trip,
      documents: [
        ...trip.documents,
        {
          id: makeId('doc'),
          title: docTitle.trim(),
          category: docCat,
          referenceCode: docCode.trim() || undefined,
          url: docUrl.trim() || undefined,
          notes: docNotes.trim() || undefined,
        },
      ],
      updatedAt: Date.now(),
    });
    setDocTitle('');
    setDocCode('');
    setDocUrl('');
    setDocNotes('');
  };

  const updateReflection = (field: keyof Trip['reflection'], value: string) => {
    onUpdateTrip({
      ...trip,
      reflection: { ...trip.reflection, [field]: value },
      updatedAt: Date.now(),
    });
  };

  const totalCost = getTripTotalCost(trip);

  return (
    <div className="detail-stack">
      {/* DOCUMENTS & REFERENCE */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <FileText size={15} className="text-accent" />
            <h3>Documents &amp; Reference</h3>
            <span className="count-badge font-mono">{trip.documents.length}</span>
          </div>
        </div>

        <form onSubmit={addDocument} className="inline-add-form wrap">
          <input
            className="archival-input"
            placeholder="Document title (e.g. Travel insurance, Visit Japan QR)"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            required
          />
          <select
            className="archival-select inline-select"
            value={docCat}
            onChange={(e) => setDocCat(e.target.value as DocumentItem['category'])}
          >
            <option value="confirmation">Confirmation</option>
            <option value="insurance">Insurance</option>
            <option value="id">ID / Visa</option>
            <option value="ticket">Ticket</option>
            <option value="contact">Emergency Contact</option>
            <option value="other">Other</option>
          </select>
          <input
            className="archival-input inline-code"
            placeholder="Ref #"
            value={docCode}
            onChange={(e) => setDocCode(e.target.value)}
          />
          <input
            className="archival-input"
            placeholder="Link URL (optional)"
            value={docUrl}
            onChange={(e) => setDocUrl(e.target.value)}
          />
          <input
            className="archival-input"
            placeholder="Notes (optional)"
            value={docNotes}
            onChange={(e) => setDocNotes(e.target.value)}
          />
          <button type="submit" className="archival-btn-primary">
            ADD DOC
          </button>
        </form>

        {trip.documents.length > 0 && (
          <div className="record-list" style={{ marginTop: '1rem' }}>
            {trip.documents.map((doc) => (
              <div key={doc.id} className="record-card">
                <div className="record-card-main">
                  <div className="record-title-row">
                    <span className="archival-overline text-accent">{doc.category}</span>
                    <h4>{doc.title}</h4>
                  </div>
                  {doc.notes && <p className="record-notes">{doc.notes}</p>}
                  {doc.url && (
                    <a href={doc.url} target="_blank" rel="noreferrer" className="maps-link">
                      Open Link <ExternalLink size={11} />
                    </a>
                  )}
                </div>
                <div className="record-card-actions">
                  {doc.referenceCode && <span className="code-chip">{doc.referenceCode}</span>}
                  <button
                    type="button"
                    className="icon-delete-btn"
                    onClick={() =>
                      onUpdateTrip({
                        ...trip,
                        documents: trip.documents.filter((x) => x.id !== doc.id),
                        updatedAt: Date.now(),
                      })
                    }
                    aria-label="Delete document"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* POST-TRIP REFLECTION & ARCHIVE */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <BookOpen size={15} className="text-accent" />
            <h3>Post-Trip Reflection &amp; Archive</h3>
          </div>
          {totalCost > 0 && (
            <span className="font-mono cost-pill">
              LOGGED SPEND: ${totalCost.toLocaleString()}
            </span>
          )}
        </div>

        <div className="reflection-grid">
          <div className="form-field">
            <label>Highlights &amp; Overall Notes</label>
            <textarea
              className="archival-textarea"
              placeholder="What made this trip memorable?"
              value={trip.reflection?.highlights || ''}
              onChange={(e) => updateReflection('highlights', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>Favorite Spot / Meal</label>
            <textarea
              className="archival-textarea"
              placeholder="Standout restaurant, cafe, or neighborhood…"
              value={trip.reflection?.favoriteSpot || ''}
              onChange={(e) => updateReflection('favoriteSpot', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>Packing Hindsight (Didn't Wear / Wish I Brought)</label>
            <textarea
              className="archival-textarea"
              placeholder="Notes for future-you packing for a similar climate…"
              value={trip.reflection?.packingHindsight || ''}
              onChange={(e) => updateReflection('packingHindsight', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label>For Next Time</label>
            <textarea
              className="archival-textarea"
              placeholder="Neighborhoods to stay in, things skipped, tips…"
              value={trip.reflection?.nextTimeNotes || ''}
              onChange={(e) => updateReflection('nextTimeNotes', e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="detail-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <span className="archival-overline">RECORD MANAGEMENT</span>
          <p className="panel-empty" style={{ marginTop: '0.25rem' }}>
            Remove this trip from your local archive and Supabase sync.
          </p>
        </div>
        {confirmDelete ? (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="archival-btn-secondary"
              onClick={() => setConfirmDelete(false)}
            >
              CANCEL
            </button>
            <button
              type="button"
              className="archival-btn-danger"
              onClick={() => onDeleteTrip(trip.id)}
            >
              CONFIRM DELETE
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="archival-btn-danger"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={12} /> DELETE TRIP
          </button>
        )}
      </section>
    </div>
  );
};
