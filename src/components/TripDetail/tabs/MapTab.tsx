import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FieldGuideSpot, Trip } from '../../../types';
import {
  CITY_MAP_CONFIGS,
  EnrichedNeighborhood,
  buildNeighborhoodsForCity,
} from '../../../lib/neighborhoods';
import { mapsSearchUrl } from '../../../lib/tripUtils';
import { Map as MapIcon, Layers, ExternalLink, Star, TrainFront } from 'lucide-react';
import './MapTab.scss';

interface MapTabProps {
  trip: Trip;
  fieldGuideSpots: FieldGuideSpot[];
}

export const MapTab: React.FC<MapTabProps> = ({ trip, fieldGuideSpots }) => {
  const cities = trip.destinations.length > 0 ? trip.destinations : ['Destination'];
  const [activeCity, setActiveCity] = useState<string>(cities[0]);
  const [showSpotOverlay, setShowSpotOverlay] = useState<boolean>(false);
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string | null>(null);
  const [brokenPhotoId, setBrokenPhotoId] = useState<Record<string, boolean>>({});

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const neighborhoodLayerRef = useRef<L.LayerGroup | null>(null);
  const spotOverlayLayerRef = useRef<L.LayerGroup | null>(null);

  const neighborhoods = useMemo(
    () => buildNeighborhoodsForCity(activeCity, fieldGuideSpots),
    [activeCity, fieldGuideSpots]
  );

  const selectedNeighborhood: EnrichedNeighborhood | null = useMemo(() => {
    if (neighborhoods.length === 0) return null;
    return (
      neighborhoods.find((n) => n.id === selectedNeighborhoodId) || neighborhoods[0]
    );
  }, [neighborhoods, selectedNeighborhoodId]);

  const citySpotsWithCoords = useMemo(() => {
    const cityLower = activeCity.toLowerCase();
    return fieldGuideSpots.filter(
      (s) =>
        (s.city.toLowerCase().includes(cityLower) ||
          cityLower.includes(s.city.toLowerCase())) &&
        typeof s.lat === 'number' &&
        typeof s.lng === 'number' &&
        !Number.isNaN(s.lat) &&
        !Number.isNaN(s.lng)
    );
  }, [activeCity, fieldGuideSpots]);

  // Reset selected neighborhood when city changes
  useEffect(() => {
    if (neighborhoods.length > 0) {
      setSelectedNeighborhoodId(neighborhoods[0].id);
    } else {
      setSelectedNeighborhoodId(null);
    }
  }, [activeCity, neighborhoods.length]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const cfg = CITY_MAP_CONFIGS[activeCity.toLowerCase()];
    const initialCenter: [number, number] = cfg ? cfg.center : [-33.878, 151.213];
    const initialZoom = cfg ? cfg.zoom : 13;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: false,
      scrollWheelZoom: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    neighborhoodLayerRef.current = L.layerGroup().addTo(map);
    spotOverlayLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      neighborhoodLayerRef.current = null;
      spotOverlayLayerRef.current = null;
    };
  }, []);

  // Re-center map when switching cities
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const cfg = CITY_MAP_CONFIGS[activeCity.toLowerCase()];
    if (cfg) {
      map.setView(cfg.center, cfg.zoom, { animate: true });
    } else if (neighborhoods.length > 0) {
      const bounds = L.latLngBounds(neighborhoods.map((n) => [n.lat, n.lng] as [number, number]));
      map.fitBounds(bounds.pad(0.25));
    }
  }, [activeCity, neighborhoods.length]);

  // Render neighborhood zones & labels
  useEffect(() => {
    const layer = neighborhoodLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    neighborhoods.forEach((n) => {
      const isSelected = selectedNeighborhood?.id === n.id;

      const circle = L.circle([n.lat, n.lng], {
        radius: n.radiusMeters,
        color: '#0047ab',
        weight: isSelected ? 2 : 1,
        opacity: isSelected ? 0.9 : 0.4,
        fillColor: '#0047ab',
        fillOpacity: isSelected ? 0.16 : 0.06,
      });

      circle.on('click', () => {
        setSelectedNeighborhoodId(n.id);
        map.panTo([n.lat, n.lng], { animate: true });
      });

      circle.addTo(layer);

      const labelIcon = L.divIcon({
        className: 'archival-hood-label-wrapper',
        html: `<span class="archival-hood-pill ${isSelected ? 'active' : ''}">${n.name}</span>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([n.lat, n.lng], {
        icon: labelIcon,
        zIndexOffset: isSelected ? 600 : 400,
      });
      marker.on('click', () => {
        setSelectedNeighborhoodId(n.id);
        map.panTo([n.lat, n.lng], { animate: true });
      });
      marker.addTo(layer);
    });
  }, [neighborhoods, selectedNeighborhood?.id]);

  // Render optional Field Guide spots overlay
  useEffect(() => {
    const layer = spotOverlayLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    if (!showSpotOverlay) return;

    const pinnedSet = new Set(trip.pinnedSpotIds);

    citySpotsWithCoords.forEach((spot) => {
      const isPinned = pinnedSet.has(spot.id);
      const marker = L.circleMarker([spot.lat!, spot.lng!], {
        radius: isPinned ? 6.5 : 4.5,
        color: '#ffffff',
        weight: 1.5,
        fillColor: isPinned ? '#0047ab' : '#555555',
        fillOpacity: isPinned ? 0.95 : 0.7,
      });

      const mapsHref = mapsSearchUrl(`${spot.name} ${spot.city}`);
      marker.bindPopup(
        `<div class="archival-map-popup">
          <div class="popup-overline">${spot.neighborhood || spot.city}</div>
          <div class="popup-title">${spot.name}</div>
          <div class="popup-cat">${spot.category.replace(/_/g, ' ')}</div>
          <a href="${mapsHref}" target="_blank" rel="noreferrer" class="popup-link">view on maps ↗</a>
        </div>`,
        { closeButton: false }
      );

      marker.addTo(layer);
    });
  }, [showSpotOverlay, citySpotsWithCoords, trip.pinnedSpotIds]);

  const handleSelectNeighborhood = (n: EnrichedNeighborhood) => {
    setSelectedNeighborhoodId(n.id);
    mapRef.current?.setView([n.lat, n.lng], 14, { animate: true });
  };

  const pinnedSet = useMemo(() => new Set(trip.pinnedSpotIds), [trip.pinnedSpotIds]);

  return (
    <div className="detail-stack">
      <section className="detail-panel map-panel">
        <div className="panel-header">
          <div className="panel-title-group">
            <MapIcon size={15} className="text-accent" />
            <h3>Destination Neighborhoods</h3>
            <span className="count-badge font-mono">{neighborhoods.length} AREAS</span>
          </div>

          <div className="map-controls-row">
            <div className="city-switch-group">
              {cities.map((city) => (
                <button
                  key={city}
                  type="button"
                  className={`mini-pill ${activeCity === city ? 'active' : ''}`}
                  onClick={() => setActiveCity(city)}
                >
                  {city.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`overlay-toggle-btn font-mono ${showSpotOverlay ? 'active' : ''}`}
              onClick={() => setShowSpotOverlay((prev) => !prev)}
            >
              <Layers size={12} />
              FIELD GUIDE SPOTS ({citySpotsWithCoords.length})
            </button>
          </div>
        </div>

        <div className="map-split-layout">
          {/* LEFT: LEAFLET MAP + NEIGHBORHOOD QUICK CHIPS */}
          <div className="map-stage-col">
            <div ref={mapContainerRef} className="archival-leaflet-map" />

            {neighborhoods.length > 0 && (
              <div className="hood-chip-strip">
                {neighborhoods.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`mini-pill ${selectedNeighborhood?.id === n.id ? 'active' : ''}`}
                    onClick={() => handleSelectNeighborhood(n)}
                  >
                    {n.name} ({n.spots.length})
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: NEIGHBORHOOD INSPECTOR CARD */}
          <aside className="hood-inspector">
            {selectedNeighborhood ? (
              <>
                {selectedNeighborhood.photoUrl && !brokenPhotoId[selectedNeighborhood.id] && (
                  <div className="hood-photo-wrap">
                    <img
                      src={selectedNeighborhood.photoUrl}
                      alt={selectedNeighborhood.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenPhotoId((prev) => ({
                          ...prev,
                          [selectedNeighborhood.id]: true,
                        }))
                      }
                    />
                  </div>
                )}

                <div className="hood-inspector-body">
                  <span className="archival-overline text-accent">
                    {selectedNeighborhood.city} // NEIGHBORHOOD
                  </span>
                  <h4 className="hood-title">{selectedNeighborhood.name}</h4>

                  <div className="hood-vibe-tags">
                    {selectedNeighborhood.vibe.map((tag) => (
                      <span key={tag} className="hood-vibe-tag font-mono">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <p className="hood-desc">{selectedNeighborhood.description}</p>

                  {selectedNeighborhood.transitNote && (
                    <div className="hood-transit-note">
                      <TrainFront size={13} className="text-accent" />
                      <span>{selectedNeighborhood.transitNote}</span>
                    </div>
                  )}

                  <div className="hood-spots-section">
                    <span className="archival-overline">
                      FIELD GUIDE SPOTS HERE ({selectedNeighborhood.spots.length})
                    </span>
                    {selectedNeighborhood.spots.length === 0 ? (
                      <p className="panel-empty" style={{ marginTop: '0.4rem' }}>
                        No saved Field Guide spots in this area yet.
                      </p>
                    ) : (
                      <ul className="hood-spots-list">
                        {selectedNeighborhood.spots.map((s) => (
                          <li key={s.id} className="hood-spot-row">
                            <div className="hood-spot-main">
                              <span className="hood-spot-name">
                                {pinnedSet.has(s.id) && (
                                  <Star size={11} fill="currentColor" className="text-accent" />
                                )}
                                {s.name}
                              </span>
                              <span className="hood-spot-cat font-mono">
                                {s.category.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <a
                              href={mapsSearchUrl(`${s.name} ${s.city}`)}
                              target="_blank"
                              rel="noreferrer"
                              className="maps-link"
                              aria-label={`Open ${s.name} in Google Maps`}
                            >
                              <ExternalLink size={12} />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="hood-inspector-body">
                <p className="panel-empty">
                  Select a neighborhood on the map to read about it and view your saved spots.
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
};
