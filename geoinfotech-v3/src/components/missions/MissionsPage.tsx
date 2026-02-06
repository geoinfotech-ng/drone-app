// ==========================================
// GeoInfotech — Missions Page
// ==========================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getUserMissions, deleteMission } from '../../services/missions';
import { Mission } from '../../types';
import { formatDate, getStatusColor } from '../../utils/helpers';
import Loading from '../common/Loading';

export default function MissionsPage() {
  const { userProfile } = useAuth();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (!userProfile) return;
    loadMissions();
  }, [userProfile]);

  const loadMissions = async () => {
    const m = await getUserMissions(userProfile!.uid);
    setMissions(m);
    setLoading(false);
  };

  const handleDelete = async (mission: Mission) => {
    if (!window.confirm(`Delete mission "${mission.name}"? This cannot be undone.`)) return;
    await deleteMission(mission.id, userProfile!.uid);
    setMissions((prev) => prev.filter((m) => m.id !== mission.id));
  };

  const filtered = filter === 'all' ? missions : missions.filter((m) => m.type === filter || m.status === filter);

  if (loading) return <Loading message="Loading missions..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Missions</h1>
          <p className="text-sm text-geo-dark-400 mt-1">{missions.length} total missions</p>
        </div>
        <Link to="/app/missions/new" className="geo-btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          New Mission
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'batch_upload', 'live_stream', 'completed', 'analyzing'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f
                ? 'bg-geo-800/30 text-geo-400 border border-geo-700/30'
                : 'text-geo-dark-400 hover:text-white hover:bg-geo-dark-800/50'
            }`}
          >
            {f === 'all' ? 'All' : f === 'batch_upload' ? 'Batch Upload' : f === 'live_stream' ? 'Live Stream' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Mission List */}
      {filtered.length === 0 ? (
        <div className="geo-card p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-geo-dark-800/50 flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.5"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
          </div>
          <h3 className="text-lg font-display font-semibold text-white mb-2">No missions found</h3>
          <p className="text-sm text-geo-dark-500 mb-4">Create your first mission to start capturing and analyzing drone imagery.</p>
          <Link to="/app/missions/new" className="geo-btn-primary inline-flex">Create Mission</Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((mission) => (
            <div key={mission.id} className="geo-card-hover group">
              <div className="flex items-center justify-between p-4">
                <Link to={`/app/missions/${mission.id}`} className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-geo-900/30 border border-geo-700/20 flex items-center justify-center shrink-0">
                    {mission.type === 'live_stream' ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" /></svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{mission.name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-geo-dark-500">{mission.imageCount} images</span>
                      <span className="text-xs text-geo-dark-600">·</span>
                      <span className="text-xs text-geo-dark-500">{mission.analyzedCount || 0} analyzed</span>
                      <span className="text-xs text-geo-dark-600">·</span>
                      <span className="text-xs text-geo-dark-500">{formatDate(mission.createdAt)}</span>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center gap-3">
                  <span className={getStatusColor(mission.status)}>{mission.status}</span>
                  <button
                    onClick={() => handleDelete(mission)}
                    className="opacity-0 group-hover:opacity-100 text-geo-dark-500 hover:text-red-400 transition-all p-1"
                    title="Delete mission"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
                  </button>
                </div>
              </div>
              {/* AI Summary preview */}
              {mission.aiSummary && (
                <div className="px-4 pb-3 flex gap-4 text-xs text-geo-dark-400">
                  <span>🔍 {mission.aiSummary.totalObjects} objects</span>
                  <span>👤 {mission.aiSummary.totalPeople} people</span>
                  <span>✅ {mission.aiSummary.totalDbMatches} DB matches</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
