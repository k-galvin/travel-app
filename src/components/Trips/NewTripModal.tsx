import React, { useState } from 'react';
import { Trip } from '../../types';
import { DEFAULT_TODO_TEMPLATE, ESSENTIALS_TEMPLATES } from '../../lib/seedData';
import { makeId } from '../../lib/tripUtils';
import { NativeDialog } from '../Common/NativeDialog';

interface NewTripModalProps {
  open: boolean;
  onClose: () => void;
  nextCatalog: string;
  onCreateTrip: (trip: Trip) => void;
}

export const NewTripModal: React.FC<NewTripModalProps> = ({
  open,
  onClose,
  nextCatalog,
  onCreateTrip,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [destinationsInput, setDestinationsInput] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [includeTodos, setIncludeTodos] = useState(true);
  const [essentialsPreset, setEssentialsPreset] = useState<'none' | 'weekend' | 'international'>('international');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate) return;

    const destinations = destinationsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const now = Date.now();
    const newTrip: Trip = {
      id: makeId('trip'),
      catalogNumber: nextCatalog,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      destinations: destinations.length > 0 ? destinations : [title.trim()],
      startDate,
      endDate: endDate || startDate,
      practicalInfo: {},
      flights: [],
      accommodations: [],
      transport: [],
      scheduleItems: [],
      packedGarments: [],
      linkedCapsuleIds: [],
      packedEssentials:
        essentialsPreset === 'none'
          ? []
          : ESSENTIALS_TEMPLATES[essentialsPreset].map((item) => ({
              ...item,
              id: makeId('ess'),
            })),
      pinnedSpotIds: [],
      visitedSpotIds: [],
      customPlaces: [],
      todos: includeTodos
        ? DEFAULT_TODO_TEMPLATE.map((t) => ({ ...t, id: makeId('td') }))
        : [],
      documents: [],
      reflection: {},
      createdAt: now,
      updatedAt: now,
    };

    onCreateTrip(newTrip);
    setTitle('');
    setSubtitle('');
    setDestinationsInput('');
    setStartDate('');
    setEndDate('');
    onClose();
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      overline={`REGISTER // ${nextCatalog}`}
      title="New Trip"
      subtitle="Add a future trip to plan or a past trip to archive."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="form-field">
          <label htmlFor="trip-title">Trip Title *</label>
          <input
            id="trip-title"
            className="archival-input"
            placeholder="e.g. Kyoto & Tokyo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="trip-subtitle">Subtitle (Optional)</label>
          <input
            id="trip-subtitle"
            className="archival-input"
            placeholder="e.g. Spring Architecture & Ceramics"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="trip-dests">Cities / Regions (matches Field Guide)</label>
          <input
            id="trip-dests"
            className="archival-input"
            placeholder="Comma-separated, e.g. Kyoto, Tokyo"
            value={destinationsInput}
            onChange={(e) => setDestinationsInput(e.target.value)}
          />
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="trip-start">Start Date *</label>
            <input
              id="trip-start"
              type="date"
              className="archival-input"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (!endDate || e.target.value > endDate) {
                  setEndDate(e.target.value);
                }
              }}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor="trip-end">End Date</label>
            <input
              id="trip-end"
              type="date"
              className="archival-input"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="trip-ess-preset">Starter Essentials Packing Template</label>
          <select
            id="trip-ess-preset"
            className="archival-select"
            value={essentialsPreset}
            onChange={(e) => setEssentialsPreset(e.target.value as 'none' | 'weekend' | 'international')}
          >
            <option value="international">International Essentials (Passport, adapter, toiletries…)</option>
            <option value="weekend">Weekend Essentials (Light carry-on)</option>
            <option value="none">Start empty</option>
          </select>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '13px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={includeTodos}
            onChange={(e) => setIncludeTodos(e.target.checked)}
          />
          Pre-populate standard Pre-Trip TODO checklist
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
          <button type="button" className="archival-btn-secondary" onClick={onClose}>
            CANCEL
          </button>
          <button type="submit" className="archival-btn-primary">
            CREATE TRIP
          </button>
        </div>
      </form>
    </NativeDialog>
  );
};
