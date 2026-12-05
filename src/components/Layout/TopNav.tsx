import React from 'react';
import { TopFilter } from '../../types';
import { ArrowLeft, Plus, SlidersHorizontal, Cloud, CloudOff } from 'lucide-react';
import './TopNav.scss';

interface TopNavProps {
  activeFilter: TopFilter;
  onFilterChange: (filter: TopFilter) => void;
  selectedTripTitle?: string;
  onBackToIndex?: () => void;
  onOpenNewTrip: () => void;
  onOpenSettings: () => void;
  totalTrips: number;
  isCloudSignedIn: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeFilter,
  onFilterChange,
  selectedTripTitle,
  onBackToIndex,
  onOpenNewTrip,
  onOpenSettings,
  totalTrips,
  isCloudSignedIn,
}) => {
  return (
    <header className="archival-top-nav">
      <div className="nav-left">
        {selectedTripTitle && onBackToIndex ? (
          <button
            type="button"
            className="back-index-btn"
            onClick={onBackToIndex}
          >
            <ArrowLeft size={14} />
            <span className="font-mono">ALL TRIPS</span>
          </button>
        ) : (
          <div className="mobile-brand-mark">
            <div className="accent-dot" />
            <span className="brand-name">ARCHIVAL</span>
            <span className="brand-sep">//</span>
            <span className="brand-sub">TRAVEL</span>
          </div>
        )}

        {!selectedTripTitle && (
          <nav className="desktop-nav-tabs" aria-label="Trip timeline filters">
            {(['all', 'upcoming', 'active', 'past'] as TopFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`desktop-tab ${activeFilter === tab ? 'active' : ''}`}
                onClick={() => onFilterChange(tab)}
                aria-current={activeFilter === tab ? 'page' : undefined}
              >
                {tab}
                <div className="tab-underline" />
              </button>
            ))}
          </nav>
        )}
      </div>

      <div className="nav-right">
        <div className="inventory-badge font-mono">
          <span className="badge-bullet">•</span>
          {String(totalTrips).padStart(2, '0')} TRIPS
        </div>

        <button
          type="button"
          className="desktop-acquire-btn"
          onClick={onOpenNewTrip}
        >
          <Plus size={14} strokeWidth={2.5} />
          <span>NEW TRIP</span>
        </button>

        <button
          type="button"
          className={`desktop-icon-btn ${isCloudSignedIn ? 'cloud-active' : ''}`}
          onClick={onOpenSettings}
          title={isCloudSignedIn ? 'Synced with Archival Supabase' : 'Settings & Supabase Sign-In'}
          aria-label="Settings and Cloud Sync"
        >
          {isCloudSignedIn ? <Cloud size={15} /> : <CloudOff size={15} />}
          <SlidersHorizontal size={15} />
        </button>
      </div>
    </header>
  );
};
