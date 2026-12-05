import React, { useMemo, useState } from 'react';
import {
  ClosetCollection,
  ClosetItem,
  EssentialCategory,
  PackedGarment,
  Trip,
} from '../../../types';
import { ESSENTIALS_TEMPLATES } from '../../../lib/seedData';
import { upsertClosetCollection } from '../../../lib/supabase';
import { formatDateRange, makeId } from '../../../lib/tripUtils';
import { NativeDialog } from '../../Common/NativeDialog';
import { Shirt, Package, Plus, Trash2, Check, Layers } from 'lucide-react';

interface PackingTabProps {
  trip: Trip;
  closetItems: ClosetItem[];
  closetCollections: ClosetCollection[];
  isCloudSignedIn: boolean;
  onOpenSettings: () => void;
  onCapsuleCreated: (collection: ClosetCollection) => void;
  onUpdateTrip: (updated: Trip) => void;
}

const buildBalancedCapsule = (items: ClosetItem[], targetSeason: string): ClosetItem[] => {
  const seasonal = items.filter(
    (c) =>
      c.seasons.length === 0 ||
      c.seasons.map((s) => s.toLowerCase()).includes(targetSeason)
  );
  const pool = seasonal.length >= 6 ? seasonal : items;

  const quotas: Record<string, number> = {
    tops: 4,
    bottoms: 3,
    dresses: 2,
    'one-piece': 1,
    outerwear: 1,
    shoes: 2,
    accessories: 2,
  };

  const picked: ClosetItem[] = [];
  const usedIds = new Set<string>();

  for (const [cat, limit] of Object.entries(quotas)) {
    const matches = pool.filter((c) => c.category.toLowerCase() === cat).slice(0, limit);
    for (const m of matches) {
      picked.push(m);
      usedIds.add(m.id);
    }
  }

  // Fill up to 12 if categories didn't cover everything
  if (picked.length < 10) {
    for (const c of pool) {
      if (usedIds.has(c.id)) continue;
      picked.push(c);
      usedIds.add(c.id);
      if (picked.length >= 12) break;
    }
  }

  return picked;
};

export const PackingTab: React.FC<PackingTabProps> = ({
  trip,
  closetItems,
  closetCollections,
  isCloudSignedIn,
  onOpenSettings,
  onCapsuleCreated,
  onUpdateTrip,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [newEssName, setNewEssName] = useState('');
  const [newEssCategory, setNewEssCategory] = useState<EssentialCategory>('toiletries');
  const [capsuleSaving, setCapsuleSaving] = useState(false);
  const [capsuleStatus, setCapsuleStatus] = useState<string | null>(null);

  const packedGarmentIds = useMemo(
    () => new Set(trip.packedGarments.map((g) => g.itemId)),
    [trip.packedGarments]
  );

  const toggleGarmentPacked = (itemId: string) => {
    onUpdateTrip({
      ...trip,
      packedGarments: trip.packedGarments.map((g) =>
        g.itemId === itemId ? { ...g, packed: !g.packed } : g
      ),
      updatedAt: Date.now(),
    });
  };

  const toggleGarmentInTrip = (item: ClosetItem) => {
    if (packedGarmentIds.has(item.id)) {
      onUpdateTrip({
        ...trip,
        packedGarments: trip.packedGarments.filter((g) => g.itemId !== item.id),
        updatedAt: Date.now(),
      });
    } else {
      const added: PackedGarment = {
        itemId: item.id,
        name: item.name,
        category: item.category,
        catalogNumber: item.catalogNumber,
        designer: item.designer,
        color: item.color,
        imageUrl: item.imageUrl,
        packed: false,
      };
      onUpdateTrip({
        ...trip,
        packedGarments: [...trip.packedGarments, added],
        updatedAt: Date.now(),
      });
    }
  };

  const importCapsule = (capsule: ClosetCollection) => {
    const existingIds = new Set(trip.packedGarments.map((g) => g.itemId));
    const toAdd: PackedGarment[] = [];
    for (const itemId of capsule.itemIds) {
      if (existingIds.has(itemId)) continue;
      const found = closetItems.find((c) => c.id === itemId);
      if (found) {
        toAdd.push({
          itemId: found.id,
          name: found.name,
          category: found.category,
          catalogNumber: found.catalogNumber,
          designer: found.designer,
          color: found.color,
          imageUrl: found.imageUrl,
          packed: false,
        });
      }
    }
    const nextLinked = trip.linkedCapsuleIds.includes(capsule.id)
      ? trip.linkedCapsuleIds
      : [...trip.linkedCapsuleIds, capsule.id];

    onUpdateTrip({
      ...trip,
      packedGarments: [...trip.packedGarments, ...toAdd],
      linkedCapsuleIds: nextLinked,
      updatedAt: Date.now(),
    });
  };

  const addEssential = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEssName.trim()) return;
    onUpdateTrip({
      ...trip,
      packedEssentials: [
        ...trip.packedEssentials,
        {
          id: makeId('ess'),
          name: newEssName.trim(),
          category: newEssCategory,
          packed: false,
        },
      ],
      updatedAt: Date.now(),
    });
    setNewEssName('');
  };

  const applyEssentialsTemplate = (kind: 'weekend' | 'international') => {
    const existingNames = new Set(trip.packedEssentials.map((e) => e.name.toLowerCase()));
    const additions = ESSENTIALS_TEMPLATES[kind]
      .filter((item) => !existingNames.has(item.name.toLowerCase()))
      .map((item) => ({ ...item, id: makeId('ess') }));

    if (additions.length === 0) return;
    onUpdateTrip({
      ...trip,
      packedEssentials: [...trip.packedEssentials, ...additions],
      updatedAt: Date.now(),
    });
  };

  const filteredCloset = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return closetItems;
    return closetItems.filter((c) =>
      [c.name, c.designer, c.category, c.color, c.catalogNumber]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [closetItems, pickerQuery]);

  const inferredSeason = useMemo(() => {
    const text = `${trip.subtitle || ''} ${trip.practicalInfo?.weatherNotes || ''}`.toLowerCase();
    if (text.includes('summer')) return 'summer';
    if (text.includes('winter')) return 'winter';
    if (text.includes('fall') || text.includes('autumn')) return 'fall';
    if (text.includes('spring')) return 'spring';
    return 'summer';
  }, [trip.subtitle, trip.practicalInfo?.weatherNotes]);

  const handleCreateOrSyncClosetCapsule = async () => {
    if (!isCloudSignedIn) {
      onOpenSettings();
      return;
    }

    setCapsuleSaving(true);
    setCapsuleStatus(null);

    let garmentsToSave = trip.packedGarments;
    if (garmentsToSave.length === 0 && closetItems.length > 0) {
      const balanced = buildBalancedCapsule(closetItems, inferredSeason);
      garmentsToSave = balanced.map((found) => ({
        itemId: found.id,
        name: found.name,
        category: found.category,
        catalogNumber: found.catalogNumber,
        designer: found.designer,
        color: found.color,
        imageUrl: found.imageUrl,
        packed: false,
      }));
    }

    if (garmentsToSave.length === 0) {
      setCapsuleSaving(false);
      setCapsuleStatus('No closet items available to add yet.');
      return;
    }

    const existingCapsuleId = trip.linkedCapsuleIds[0];
    const capsuleId = existingCapsuleId || `cap-${trip.id}`;
    const capsule: ClosetCollection = {
      id: capsuleId,
      title: trip.title,
      subtitle: `${trip.subtitle || inferredSeason} · ${formatDateRange(trip.startDate, trip.endDate)}`,
      itemIds: garmentsToSave.map((g) => g.itemId),
    };

    const res = await upsertClosetCollection({
      ...capsule,
      description: `Packing capsule created from Archival Travel for ${trip.title}.`,
    });

    setCapsuleSaving(false);

    if (!res.ok) {
      setCapsuleStatus(res.error || 'Could not save capsule to closet-app.');
      return;
    }

    onCapsuleCreated(capsule);
    onUpdateTrip({
      ...trip,
      packedGarments: garmentsToSave,
      linkedCapsuleIds: trip.linkedCapsuleIds.includes(capsuleId)
        ? trip.linkedCapsuleIds
        : [capsuleId, ...trip.linkedCapsuleIds],
      updatedAt: Date.now(),
    });
    setCapsuleStatus(
      existingCapsuleId
        ? `Updated "${capsule.title}" (${capsule.itemIds.length} items) in closet-app.`
        : `Created "${capsule.title}" (${capsule.itemIds.length} items) in closet-app and added to this trip.`
    );
  };

  const wardrobePackedCount = trip.packedGarments.filter((g) => g.packed).length;
  const essPackedCount = trip.packedEssentials.filter((e) => e.packed).length;

  return (
    <div className="detail-stack">
      {/* WARDROBE FROM CLOSET-APP */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <Shirt size={15} className="text-accent" />
            <h3>Wardrobe</h3>
            <span className="count-badge font-mono">
              {wardrobePackedCount}/{trip.packedGarments.length}
            </span>
            {isCloudSignedIn ? (
              <span className="source-badge font-mono">
                CLOSET-APP LIVE ({closetItems.length})
              </span>
            ) : (
              <button
                type="button"
                className="source-badge source-badge-btn font-mono"
                onClick={onOpenSettings}
              >
                SIGN IN FOR CLOSET
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {isCloudSignedIn && closetItems.length > 0 && (
              <button
                type="button"
                className="archival-btn-secondary"
                onClick={handleCreateOrSyncClosetCapsule}
                disabled={capsuleSaving}
              >
                <Layers size={12} />
                {capsuleSaving
                  ? 'SAVING CAPSULE…'
                  : trip.linkedCapsuleIds.length > 0
                    ? 'SYNC TO CLOSET CAPSULE'
                    : trip.packedGarments.length > 0
                      ? 'SAVE AS CLOSET CAPSULE'
                      : `CREATE ${inferredSeason.toUpperCase()} CAPSULE IN CLOSET`}
              </button>
            )}
            <button
              type="button"
              className="archival-btn-primary"
              onClick={() => (isCloudSignedIn ? setPickerOpen(true) : onOpenSettings())}
            >
              <Plus size={12} /> {isCloudSignedIn ? 'PICK FROM CLOSET' : 'CONNECT CLOSET'}
            </button>
          </div>
        </div>

        {capsuleStatus && (
          <p
            className="font-mono"
            style={{
              fontSize: '10.5px',
              color: '#0047ab',
              margin: '0 0 1rem',
              padding: '0.55rem 0.75rem',
              border: '1px solid rgba(0, 71, 171, 0.25)',
              background: 'rgba(0, 71, 171, 0.03)',
            }}
          >
            {capsuleStatus}
          </p>
        )}

        {closetCollections.length > 0 && (
          <div className="capsule-bar">
            <span className="archival-overline">IMPORT CAPSULE:</span>
            <div className="capsule-chips">
              {closetCollections.map((cap) => (
                <button
                  key={cap.id}
                  type="button"
                  className="capsule-chip font-mono"
                  onClick={() => importCapsule(cap)}
                >
                  <Layers size={11} />
                  {cap.title} ({cap.itemIds.length})
                </button>
              ))}
            </div>
          </div>
        )}

        {trip.packedGarments.length === 0 ? (
          <p className="panel-empty">
            No garments added yet. Import a packing capsule or pick individual pieces from closet-app.
          </p>
        ) : (
          <div className="garment-pack-grid">
            {trip.packedGarments.map((g) => (
              <div key={g.itemId} className={`garment-pack-card ${g.packed ? 'is-packed' : ''}`}>
                <button
                  type="button"
                  className="garment-check-btn"
                  onClick={() => toggleGarmentPacked(g.itemId)}
                  aria-label={`Mark ${g.name} as ${g.packed ? 'unpacked' : 'packed'}`}
                >
                  <span className={`check-box ${g.packed ? 'checked' : ''}`}>
                    {g.packed && <Check size={11} strokeWidth={3} />}
                  </span>
                </button>

                <div className="garment-thumb">
                  {g.imageUrl ? (
                    <img src={g.imageUrl} alt={g.name} loading="lazy" />
                  ) : (
                    <Shirt size={20} strokeWidth={1.5} />
                  )}
                </div>

                <div className="garment-info">
                  {g.catalogNumber && (
                    <span className="archival-overline text-accent">{g.catalogNumber}</span>
                  )}
                  <div className="garment-name">{g.name}</div>
                  <div className="garment-meta font-mono">
                    {[g.designer, g.category, g.color].filter(Boolean).join(' · ')}
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-delete-btn"
                  onClick={() =>
                    onUpdateTrip({
                      ...trip,
                      packedGarments: trip.packedGarments.filter((x) => x.itemId !== g.itemId),
                      updatedAt: Date.now(),
                    })
                  }
                  aria-label={`Remove ${g.name}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* NON-CLOTHING ESSENTIALS */}
      <section className="detail-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <Package size={15} className="text-accent" />
            <h3>Non-Clothing Essentials</h3>
            <span className="count-badge font-mono">
              {essPackedCount}/{trip.packedEssentials.length}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="archival-btn-secondary"
              onClick={() => applyEssentialsTemplate('weekend')}
            >
              + WEEKEND TEMPLATE
            </button>
            <button
              type="button"
              className="archival-btn-secondary"
              onClick={() => applyEssentialsTemplate('international')}
            >
              + INTL TEMPLATE
            </button>
          </div>
        </div>

        <form onSubmit={addEssential} className="inline-add-form">
          <input
            className="archival-input"
            placeholder="Add essential (e.g. Film camera, adapter, passport…)"
            value={newEssName}
            onChange={(e) => setNewEssName(e.target.value)}
          />
          <select
            className="archival-select inline-select"
            value={newEssCategory}
            onChange={(e) => setNewEssCategory(e.target.value as EssentialCategory)}
          >
            <option value="toiletries">Toiletries</option>
            <option value="tech">Tech</option>
            <option value="documents">Documents</option>
            <option value="health">Health</option>
            <option value="gear">Gear</option>
          </select>
          <button type="submit" className="archival-btn-primary">
            ADD
          </button>
        </form>

        {trip.packedEssentials.length === 0 ? (
          <p className="panel-empty">No essentials yet. Add an item or load a template above.</p>
        ) : (
          <div className="checklist">
            {trip.packedEssentials.map((item) => (
              <div key={item.id} className={`checklist-row ${item.packed ? 'is-done' : ''}`}>
                <label className="checklist-label">
                  <input
                    type="checkbox"
                    checked={item.packed}
                    onChange={() =>
                      onUpdateTrip({
                        ...trip,
                        packedEssentials: trip.packedEssentials.map((e) =>
                          e.id === item.id ? { ...e, packed: !e.packed } : e
                        ),
                        updatedAt: Date.now(),
                      })
                    }
                  />
                  <span>{item.name}</span>
                </label>
                <div className="checklist-right">
                  <span className="cat-tag font-mono">{item.category}</span>
                  <button
                    type="button"
                    className="icon-delete-btn"
                    onClick={() =>
                      onUpdateTrip({
                        ...trip,
                        packedEssentials: trip.packedEssentials.filter((e) => e.id !== item.id),
                        updatedAt: Date.now(),
                      })
                    }
                    aria-label="Delete essential"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CLOSET PICKER DIALOG */}
      <NativeDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        overline="CLOSET-APP // WARDROBE"
        title="Select Garments to Pack"
        subtitle={
          isCloudSignedIn
            ? 'Synced live from your Archival closet-app Supabase table.'
            : 'Sign in via Settings (top-right) to load your live closet-app inventory.'
        }
        maxWidth={640}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <input
            type="search"
            className="archival-input"
            placeholder="Filter by name, designer, category, or catalog #…"
            value={pickerQuery}
            onChange={(e) => setPickerQuery(e.target.value)}
          />
          <div className="picker-list">
            {filteredCloset.map((item) => {
              const selected = packedGarmentIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`picker-row ${selected ? 'selected' : ''}`}
                  onClick={() => toggleGarmentInTrip(item)}
                >
                  <div className="garment-thumb small">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} loading="lazy" />
                    ) : (
                      <Shirt size={16} />
                    )}
                  </div>
                  <div className="picker-info">
                    <span className="archival-overline text-accent">{item.catalogNumber}</span>
                    <div className="picker-name">{item.name}</div>
                    <div className="picker-meta font-mono">
                      {[item.designer, item.category, item.color].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <span className={`picker-status font-mono ${selected ? 'selected' : ''}`}>
                    {selected ? 'ADDED' : '+ ADD'}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="archival-btn-primary" onClick={() => setPickerOpen(false)}>
              DONE
            </button>
          </div>
        </div>
      </NativeDialog>
    </div>
  );
};
