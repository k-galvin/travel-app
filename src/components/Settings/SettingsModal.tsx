import React, { useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  SQL_TRAVEL_TABLE_SETUP,
  getSupabaseConfig,
  signInWithEmailPassword,
  signOutSupabase,
} from '../../lib/supabase';
import { Trip } from '../../types';
import { NativeDialog } from '../Common/NativeDialog';
import { Check, Copy, Download, LogOut, RefreshCw } from 'lucide-react';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  session: Session | null;
  trips: Trip[];
  closetCount: number;
  spotsCount: number;
  onRefreshCloud: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  session,
  trips,
  closetCount,
  spotsCount,
  onRefreshCloud,
}) => {
  const { url } = getSupabaseConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    const res = await signInWithEmailPassword(email.trim(), password);
    setLoading(false);
    if (res.error) {
      setAuthError(res.error);
    } else {
      setPassword('');
      await onRefreshCloud();
    }
  };

  const handleSignOut = async () => {
    await signOutSupabase();
  };

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(SQL_TRAVEL_TABLE_SETUP);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 1800);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(trips, null, 2)], { type: 'application/json' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `archival-travel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(dlUrl);
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      overline="ARCHIVAL // CONFIGURATION"
      title="Cloud Sync & Integrations"
      subtitle="Connects to your shared Archival Supabase project to sync trips and pull live data from closet-app and field-guide."
      maxWidth={600}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
        <div style={{ border: '1px solid rgba(0,0,0,0.08)', padding: '1rem', background: '#fafafa' }}>
          <span className="archival-overline text-accent">SHARED BACKEND</span>
          <p className="font-mono" style={{ fontSize: '11px', margin: '0.4rem 0 0.75rem', wordBreak: 'break-all' }}>
            {url}
          </p>
          <div className="font-mono" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '10px', color: '#555' }}>
            <span>CLOSET ITEMS: {closetCount} {session ? '(LIVE)' : '(SIGN IN REQUIRED)'}</span>
            <span>·</span>
            <span>FIELD GUIDE SPOTS: {spotsCount} (LIVE)</span>
          </div>
        </div>

        {session ? (
          <div style={{ border: '1px solid rgba(0,71,171,0.25)', padding: '1rem' }}>
            <span className="archival-overline text-accent">AUTHENTICATED SESSION</span>
            <p style={{ margin: '0.35rem 0 0.9rem', fontSize: '13.5px', fontWeight: 600 }}>
              Signed in as {session.user.email}
            </p>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="archival-btn-secondary"
                onClick={() => onRefreshCloud()}
              >
                <RefreshCw size={12} />
                SYNC NOW
              </button>
              <button type="button" className="archival-btn-danger" onClick={handleSignOut}>
                <LogOut size={12} />
                SIGN OUT
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <span className="archival-overline">SIGN IN TO ARCHIVAL SUPABASE</span>
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="sb-email">Email</label>
                <input
                  id="sb-email"
                  type="email"
                  className="archival-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="sb-pass">Password</label>
                <input
                  id="sb-pass"
                  type="password"
                  className="archival-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            {authError && (
              <p style={{ color: '#ef4444', fontSize: '12px', margin: 0 }}>{authError}</p>
            )}
            <div>
              <button type="submit" className="archival-btn-primary" disabled={loading}>
                {loading ? 'SIGNING IN…' : 'SIGN IN & SYNC'}
              </button>
            </div>
          </form>
        )}

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span className="archival-overline">ONE-TIME SQL SETUP (travel_trips TABLE)</span>
            <button
              type="button"
              className={`code-chip ${copiedSql ? 'copied' : ''}`}
              onClick={handleCopySql}
            >
              {copiedSql ? <Check size={11} /> : <Copy size={11} />}
              {copiedSql ? 'COPIED' : 'COPY SQL'}
            </button>
          </div>
          <pre
            className="font-mono"
            style={{
              fontSize: '10.5px',
              background: '#fafafa',
              border: '1px solid rgba(0,0,0,0.08)',
              padding: '0.85rem',
              overflowX: 'auto',
              maxHeight: '140px',
              margin: 0,
            }}
          >
            {SQL_TRAVEL_TABLE_SETUP}
          </pre>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
          <button type="button" className="archival-btn-secondary" onClick={handleExportJson}>
            <Download size={12} />
            EXPORT JSON BACKUP
          </button>
          <button type="button" className="archival-btn-secondary" onClick={onClose}>
            DONE
          </button>
        </div>
      </div>
    </NativeDialog>
  );
};
