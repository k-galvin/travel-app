import React, { useState } from 'react';
import { Accommodation, Flight, TransportItem, TransportType, Trip } from '../../../types';
import { formatSingleDate, makeId, mapsSearchUrl } from '../../../lib/tripUtils';
import { NativeDialog } from '../../Common/NativeDialog';
import {
  Plane,
  Building2,
  TrainFront,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

interface LogisticsTabProps {
  trip: Trip;
  onUpdateTrip: (updated: Trip) => void;
}

export const LogisticsTab: React.FC<LogisticsTabProps> = ({ trip, onUpdateTrip }) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [modalType, setModalType] = useState<'flight' | 'accommodation' | 'transport' | null>(null);

  // Flight form state
  const [airline, setAirline] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [fromAirport, setFromAirport] = useState('');
  const [toAirport, setToAirport] = useState('');
  const [depDate, setDepDate] = useState(trip.startDate);
  const [depTime, setDepTime] = useState('09:00');
  const [arrDate, setArrDate] = useState(trip.startDate);
  const [arrTime, setArrTime] = useState('12:00');
  const [fCode, setFCode] = useState('');
  const [seat, setSeat] = useState('');
  const [terminal, setTerminal] = useState('');
  const [fCost, setFCost] = useState('');

  // Accommodation form state
  const [accName, setAccName] = useState('');
  const [accAddress, setAccAddress] = useState('');
  const [checkInDate, setCheckInDate] = useState(trip.startDate);
  const [checkInTime, setCheckInTime] = useState('15:00');
  const [checkOutDate, setCheckOutDate] = useState(trip.endDate);
  const [checkOutTime, setCheckOutTime] = useState('11:00');
  const [accCode, setAccCode] = useState('');
  const [accInstructions, setAccInstructions] = useState('');
  const [accCost, setAccCost] = useState('');

  // Transport form state
  const [trnType, setTrnType] = useState<TransportType>('train');
  const [trnProvider, setTrnProvider] = useState('');
  const [trnTitle, setTrnTitle] = useState('');
  const [trnDate, setTrnDate] = useState(trip.startDate);
  const [trnTime, setTrnTime] = useState('10:00');
  const [trnPickup, setTrnPickup] = useState('');
  const [trnDropoff, setTrnDropoff] = useState('');
  const [trnCode, setTrnCode] = useState('');
  const [trnCost, setTrnCost] = useState('');
  const [trnNotes, setTrnNotes] = useState('');

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  const addFlight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!airline.trim() || !fromAirport.trim() || !toAirport.trim()) return;
    const item: Flight = {
      id: makeId('flt'),
      airline: airline.trim(),
      flightNumber: flightNumber.trim(),
      fromAirport: fromAirport.trim().toUpperCase(),
      toAirport: toAirport.trim().toUpperCase(),
      departureDate: depDate,
      departureTime: depTime,
      arrivalDate: arrDate || depDate,
      arrivalTime: arrTime,
      confirmationCode: fCode.trim() || undefined,
      seat: seat.trim() || undefined,
      terminal: terminal.trim() || undefined,
      cost: fCost ? Number(fCost) : undefined,
    };
    onUpdateTrip({ ...trip, flights: [...trip.flights, item], updatedAt: Date.now() });
    setAirline('');
    setFlightNumber('');
    setFromAirport('');
    setToAirport('');
    setFCode('');
    setSeat('');
    setTerminal('');
    setFCost('');
    setModalType(null);
  };

  const addAccommodation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    const item: Accommodation = {
      id: makeId('acc'),
      name: accName.trim(),
      address: accAddress.trim(),
      checkInDate,
      checkInTime,
      checkOutDate: checkOutDate || checkInDate,
      checkOutTime,
      confirmationCode: accCode.trim() || undefined,
      checkInInstructions: accInstructions.trim() || undefined,
      cost: accCost ? Number(accCost) : undefined,
    };
    onUpdateTrip({ ...trip, accommodations: [...trip.accommodations, item], updatedAt: Date.now() });
    setAccName('');
    setAccAddress('');
    setAccCode('');
    setAccInstructions('');
    setAccCost('');
    setModalType(null);
  };

  const addTransport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trnTitle.trim() && !trnProvider.trim()) return;
    const item: TransportItem = {
      id: makeId('trn'),
      type: trnType,
      provider: trnProvider.trim(),
      title: trnTitle.trim() || trnProvider.trim(),
      date: trnDate,
      time: trnTime,
      pickupLocation: trnPickup.trim(),
      dropoffLocation: trnDropoff.trim() || undefined,
      confirmationCode: trnCode.trim() || undefined,
      cost: trnCost ? Number(trnCost) : undefined,
      notes: trnNotes.trim() || undefined,
    };
    onUpdateTrip({ ...trip, transport: [...trip.transport, item], updatedAt: Date.now() });
    setTrnProvider('');
    setTrnTitle('');
    setTrnPickup('');
    setTrnDropoff('');
    setTrnCode('');
    setTrnCost('');
    setTrnNotes('');
    setModalType(null);
  };

  const setStayAgain = (id: string, value: 'yes' | 'no' | 'maybe') => {
    onUpdateTrip({
      ...trip,
      accommodations: trip.accommodations.map((a) =>
        a.id === id ? { ...a, wouldStayAgain: a.wouldStayAgain === value ? undefined : value } : a
      ),
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="detail-stack">
      {/* FLIGHTS */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <Plane size={15} className="text-accent" />
            <h3>Flights</h3>
            <span className="count-badge font-mono">{trip.flights.length}</span>
          </div>
          <button type="button" className="archival-btn-secondary" onClick={() => setModalType('flight')}>
            <Plus size={12} /> ADD FLIGHT
          </button>
        </div>

        {trip.flights.length === 0 ? (
          <p className="panel-empty">No flights recorded yet.</p>
        ) : (
          <div className="record-list">
            {trip.flights.map((f) => (
              <div key={f.id} className="record-card">
                <div className="record-card-main">
                  <div className="flight-route-row">
                    <span className="airport-code">{f.fromAirport}</span>
                    <span className="route-arrow font-mono">→</span>
                    <span className="airport-code">{f.toAirport}</span>
                    <span className="record-meta-inline font-mono">
                      {f.airline} {f.flightNumber}
                    </span>
                    {f.bookingStatus && (
                      <span className={`booking-pill status-${f.bookingStatus} font-mono`}>
                        {f.bookingStatus === 'confirmed' ? 'CONFIRMED' : 'TO BOOK'}
                      </span>
                    )}
                  </div>
                  <div className="record-subline font-mono">
                    <span>
                      DEP {formatSingleDate(f.departureDate)} · {f.departureTime}
                    </span>
                    <span>→</span>
                    <span>
                      ARR {formatSingleDate(f.arrivalDate)} · {f.arrivalTime}
                    </span>
                  </div>
                  <div className="record-tags font-mono">
                    {f.terminal && <span>{f.terminal}</span>}
                    {f.seat && <span>SEAT {f.seat}</span>}
                    {f.baggage && <span>{f.baggage}</span>}
                    {f.cost ? <span>${f.cost.toLocaleString()}</span> : null}
                  </div>
                  {f.notes && <p className="record-notes">{f.notes}</p>}
                </div>

                <div className="record-card-actions">
                  {f.confirmationCode && (
                    <button
                      type="button"
                      className={`code-chip ${copiedCode === f.confirmationCode ? 'copied' : ''}`}
                      onClick={() => copyCode(f.confirmationCode!)}
                      title="Copy confirmation code"
                    >
                      {copiedCode === f.confirmationCode ? <Check size={11} /> : <Copy size={11} />}
                      {f.confirmationCode}
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-delete-btn"
                    onClick={() =>
                      onUpdateTrip({
                        ...trip,
                        flights: trip.flights.filter((x) => x.id !== f.id),
                        updatedAt: Date.now(),
                      })
                    }
                    aria-label="Delete flight"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ACCOMMODATIONS */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <Building2 size={15} className="text-accent" />
            <h3>Accommodations</h3>
            <span className="count-badge font-mono">{trip.accommodations.length}</span>
          </div>
          <button
            type="button"
            className="archival-btn-secondary"
            onClick={() => setModalType('accommodation')}
          >
            <Plus size={12} /> ADD STAY
          </button>
        </div>

        {trip.accommodations.length === 0 ? (
          <p className="panel-empty">No hotels or stays recorded yet.</p>
        ) : (
          <div className="record-list">
            {trip.accommodations.map((a) => (
              <div key={a.id} className="record-card">
                <div className="record-card-main">
                  <div className="record-title-row">
                    <h4>{a.name}</h4>
                    {a.bookingStatus && (
                      <span className={`booking-pill status-${a.bookingStatus} font-mono`}>
                        {a.bookingStatus === 'confirmed' ? 'CONFIRMED' : 'TO BOOK'}
                      </span>
                    )}
                    {a.cost ? <span className="font-mono cost-pill">${a.cost.toLocaleString()}</span> : null}
                  </div>
                  {a.address && (
                    <a
                      href={mapsSearchUrl(`${a.name} ${a.address}`)}
                      target="_blank"
                      rel="noreferrer"
                      className="maps-link"
                    >
                      {a.address} <ExternalLink size={11} />
                    </a>
                  )}
                  <div className="record-subline font-mono">
                    <span>
                      IN {formatSingleDate(a.checkInDate)} {a.checkInTime || ''}
                    </span>
                    <span>→</span>
                    <span>
                      OUT {formatSingleDate(a.checkOutDate)} {a.checkOutTime || ''}
                    </span>
                  </div>
                  {a.checkInInstructions && (
                    <p className="record-notes">
                      <strong>Check-in:</strong> {a.checkInInstructions}
                    </p>
                  )}
                  {a.notes && <p className="record-notes">{a.notes}</p>}

                  <div className="stay-again-row font-mono">
                    <span className="stay-again-label">STAY AGAIN?</span>
                    {(['yes', 'maybe', 'no'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`mini-pill ${a.wouldStayAgain === opt ? 'active' : ''}`}
                        onClick={() => setStayAgain(a.id, opt)}
                      >
                        {opt.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="record-card-actions">
                  {a.confirmationCode && (
                    <button
                      type="button"
                      className={`code-chip ${copiedCode === a.confirmationCode ? 'copied' : ''}`}
                      onClick={() => copyCode(a.confirmationCode!)}
                    >
                      {copiedCode === a.confirmationCode ? <Check size={11} /> : <Copy size={11} />}
                      {a.confirmationCode}
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-delete-btn"
                    onClick={() =>
                      onUpdateTrip({
                        ...trip,
                        accommodations: trip.accommodations.filter((x) => x.id !== a.id),
                        updatedAt: Date.now(),
                      })
                    }
                    aria-label="Delete accommodation"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* OTHER TRANSPORTATION */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <TrainFront size={15} className="text-accent" />
            <h3>Other Transportation</h3>
            <span className="count-badge font-mono">{trip.transport.length}</span>
          </div>
          <button
            type="button"
            className="archival-btn-secondary"
            onClick={() => setModalType('transport')}
          >
            <Plus size={12} /> ADD TRANSIT
          </button>
        </div>

        {trip.transport.length === 0 ? (
          <p className="panel-empty">Trains, rental cars, ferries, or airport transfers.</p>
        ) : (
          <div className="record-list">
            {trip.transport.map((t) => (
              <div key={t.id} className="record-card">
                <div className="record-card-main">
                  <div className="record-title-row">
                    <span className="archival-overline text-accent">{t.type.replace('_', ' ')}</span>
                    <h4>{t.title}</h4>
                    {t.bookingStatus && (
                      <span className={`booking-pill status-${t.bookingStatus} font-mono`}>
                        {t.bookingStatus === 'confirmed' ? 'CONFIRMED' : 'TO BOOK'}
                      </span>
                    )}
                  </div>
                  <div className="record-subline font-mono">
                    <span>
                      {formatSingleDate(t.date)} {t.time || ''}
                    </span>
                    <span>·</span>
                    <span>
                      {t.pickupLocation}
                      {t.dropoffLocation ? ` → ${t.dropoffLocation}` : ''}
                    </span>
                  </div>
                  <div className="record-tags font-mono">
                    {t.provider && <span>{t.provider}</span>}
                    {t.cost ? <span>${t.cost.toLocaleString()}</span> : null}
                  </div>
                  {t.notes && <p className="record-notes">{t.notes}</p>}
                </div>

                <div className="record-card-actions">
                  {t.confirmationCode && (
                    <button
                      type="button"
                      className={`code-chip ${copiedCode === t.confirmationCode ? 'copied' : ''}`}
                      onClick={() => copyCode(t.confirmationCode!)}
                    >
                      {copiedCode === t.confirmationCode ? <Check size={11} /> : <Copy size={11} />}
                      {t.confirmationCode}
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-delete-btn"
                    onClick={() =>
                      onUpdateTrip({
                        ...trip,
                        transport: trip.transport.filter((x) => x.id !== t.id),
                        updatedAt: Date.now(),
                      })
                    }
                    aria-label="Delete transport"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ADD FLIGHT DIALOG */}
      <NativeDialog
        open={modalType === 'flight'}
        onClose={() => setModalType(null)}
        overline="LOGISTICS // FLIGHT"
        title="Add Flight Leg"
      >
        <form onSubmit={addFlight} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Airline *</label>
              <input className="archival-input" placeholder="Japan Airlines" value={airline} onChange={(e) => setAirline(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Flight Number</label>
              <input className="archival-input" placeholder="JL 001" value={flightNumber} onChange={(e) => setFlightNumber(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>From Airport *</label>
              <input className="archival-input" placeholder="SFO" value={fromAirport} onChange={(e) => setFromAirport(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>To Airport *</label>
              <input className="archival-input" placeholder="HND" value={toAirport} onChange={(e) => setToAirport(e.target.value)} required />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Departure Date</label>
              <input type="date" className="archival-input" value={depDate} onChange={(e) => setDepDate(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Departure Time</label>
              <input type="time" className="archival-input" value={depTime} onChange={(e) => setDepTime(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Arrival Date</label>
              <input type="date" className="archival-input" value={arrDate} onChange={(e) => setArrDate(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Arrival Time</label>
              <input type="time" className="archival-input" value={arrTime} onChange={(e) => setArrTime(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Confirmation Code</label>
              <input className="archival-input" placeholder="JAL8K4" value={fCode} onChange={(e) => setFCode(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Seat / Terminal</label>
              <input className="archival-input" placeholder="14A" value={seat} onChange={(e) => setSeat(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Terminal</label>
              <input className="archival-input" placeholder="Intl Terminal A" value={terminal} onChange={(e) => setTerminal(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Cost ($)</label>
              <input type="number" className="archival-input" placeholder="0" value={fCost} onChange={(e) => setFCost(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
            <button type="button" className="archival-btn-secondary" onClick={() => setModalType(null)}>CANCEL</button>
            <button type="submit" className="archival-btn-primary">SAVE FLIGHT</button>
          </div>
        </form>
      </NativeDialog>

      {/* ADD ACCOMMODATION DIALOG */}
      <NativeDialog
        open={modalType === 'accommodation'}
        onClose={() => setModalType(null)}
        overline="LOGISTICS // ACCOMMODATION"
        title="Add Stay"
      >
        <form onSubmit={addAccommodation} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="form-field">
            <label>Hotel / Property Name *</label>
            <input className="archival-input" placeholder="Ace Hotel Kyoto" value={accName} onChange={(e) => setAccName(e.target.value)} required />
          </div>
          <div className="form-field">
            <label>Address</label>
            <input className="archival-input" placeholder="Street address & city" value={accAddress} onChange={(e) => setAccAddress(e.target.value)} />
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Check-In Date</label>
              <input type="date" className="archival-input" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Check-In Time</label>
              <input type="time" className="archival-input" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Check-Out Date</label>
              <input type="date" className="archival-input" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Check-Out Time</label>
              <input type="time" className="archival-input" value={checkOutTime} onChange={(e) => setCheckOutTime(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Confirmation Code</label>
              <input className="archival-input" value={accCode} onChange={(e) => setAccCode(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Total Cost ($)</label>
              <input type="number" className="archival-input" value={accCost} onChange={(e) => setAccCost(e.target.value)} />
            </div>
          </div>
          <div className="form-field">
            <label>Check-In Instructions / Door Code</label>
            <textarea className="archival-textarea" value={accInstructions} onChange={(e) => setAccInstructions(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
            <button type="button" className="archival-btn-secondary" onClick={() => setModalType(null)}>CANCEL</button>
            <button type="submit" className="archival-btn-primary">SAVE STAY</button>
          </div>
        </form>
      </NativeDialog>

      {/* ADD TRANSPORT DIALOG */}
      <NativeDialog
        open={modalType === 'transport'}
        onClose={() => setModalType(null)}
        overline="LOGISTICS // TRANSIT"
        title="Add Transportation"
      >
        <form onSubmit={addTransport} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Type</label>
              <select className="archival-select" value={trnType} onChange={(e) => setTrnType(e.target.value as TransportType)}>
                <option value="train">Train</option>
                <option value="rental_car">Rental Car</option>
                <option value="ferry">Ferry</option>
                <option value="transfer">Airport Transfer</option>
                <option value="bus">Bus</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-field">
              <label>Provider</label>
              <input className="archival-input" placeholder="JR Central / Sixt" value={trnProvider} onChange={(e) => setTrnProvider(e.target.value)} />
            </div>
          </div>
          <div className="form-field">
            <label>Title *</label>
            <input className="archival-input" placeholder="Shinkansen to Kyoto" value={trnTitle} onChange={(e) => setTrnTitle(e.target.value)} required />
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Date</label>
              <input type="date" className="archival-input" value={trnDate} onChange={(e) => setTrnDate(e.target.value)} required />
            </div>
            <div className="form-field">
              <label>Time</label>
              <input type="time" className="archival-input" value={trnTime} onChange={(e) => setTrnTime(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Pickup / Departure</label>
              <input className="archival-input" placeholder="Shinagawa Station" value={trnPickup} onChange={(e) => setTrnPickup(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Dropoff / Arrival</label>
              <input className="archival-input" placeholder="Kyoto Station" value={trnDropoff} onChange={(e) => setTrnDropoff(e.target.value)} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Confirmation Code</label>
              <input className="archival-input" value={trnCode} onChange={(e) => setTrnCode(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Cost ($)</label>
              <input type="number" className="archival-input" value={trnCost} onChange={(e) => setTrnCost(e.target.value)} />
            </div>
          </div>
          <div className="form-field">
            <label>Notes</label>
            <input className="archival-input" value={trnNotes} onChange={(e) => setTrnNotes(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
            <button type="button" className="archival-btn-secondary" onClick={() => setModalType(null)}>CANCEL</button>
            <button type="submit" className="archival-btn-primary">SAVE TRANSIT</button>
          </div>
        </form>
      </NativeDialog>
    </div>
  );
};
