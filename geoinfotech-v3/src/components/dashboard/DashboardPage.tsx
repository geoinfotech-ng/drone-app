// ==========================================
// GeoInfotech — Dashboard Page
// ==========================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getUserMissions } from '../../services/missions';
import { getUserCategories } from '../../services/database';
import { Mission, ReferenceCategory } from '../../types';
import { formatDate, getStatusColor } from '../../utils/helpers';
import Loading from '../common/Loading';

export default function DashboardPage() {
  const { userProfile } = useAuth();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [categories, setCategories] = useState<ReferenceCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const load = async () => {
      try {
        const [m, c] = await Promise.all([
          getUserMissions(userProfile.uid),
          getUserCategories(userProfile.uid),
        ]);
        setMissions(m);
        setCategories(c);
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    load();
  }, [userProfile]);

  if (loading) return <Loading message="Loading dashboard..." />;

  const totalImages = missions.reduce((s, m) => s + (m.imageCount || 0), 0);
  const totalAnalyzed = missions.reduce((s, m) => s + (m.analyzedCount || 0), 0);
  const totalDbMatches = missions.reduce((s, m) => s + (m.aiSummary?.totalDbMatches || 0), 0);
  const totalRefEntries = categories.reduce((s, c) => s + (c.entryCount || 0), 0);
  const activeMissions = missions.filter((m) => m.status !== 'completed' && m.status !== 'failed').length;

  const stats = [
    { label: 'Total Missions', value: missions.length, sub: `${activeMissions} active`, icon: '◈' },
    { label: 'Images Captured', value: totalImages, sub: `${totalAnalyzed} analyzed`, icon: '◉' },
    { label: 'AI Detections', value: totalDbMatches, sub: 'DB matches', icon: '⬡' },
    { label: 'Reference DB', value: totalRefEntries, sub: `${categories.length} categories`, icon: '◆' },
  ];

  const recentMissions = missions.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">
            Welcome back, {userProfile?.displayName?.split(' ')[0]}
          </h1>
          <p className="text-sm text-geo-dark-400 mt-1">GeoInfotech — Operational Overview</p>
        </div>
        <Link to="/app/missions/new" className="geo-btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          New Mission
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <div key={i} className="geo-stat-card animate-slide-up" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="flex items-center justify-between">
              <span className="text-xs text-geo-dark-500 uppercase tracking-wider font-medium">{s.label}</span>
              <span className="text-geo-600 text-lg">{s.icon}</span>
            </div>
            <p className="text-3xl font-display font-bold text-white">{s.value}</p>
            <p className="text-xs text-geo-dark-400">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Missions */}
        <div className="lg:col-span-2 geo-card">
          <div className="px-5 py-4 border-b border-geo-dark-800/50 flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold text-white">Recent Missions</h2>
            <Link to="/app/missions" className="text-xs text-geo-500 hover:text-geo-400">View all</Link>
          </div>
          {recentMissions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-geo-dark-500 mb-3">No missions yet</p>
              <Link to="/app/missions/new" className="text-xs text-geo-500 hover:text-geo-400">
                Create your first mission →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-geo-dark-800/30">
              {recentMissions.map((m) => (
                <Link key={m.id} to={`/app/missions/${m.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-geo-dark-800/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-geo-900/30 border border-geo-700/20 flex items-center justify-center shrink-0">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /></svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{m.name}</p>
                      <p className="text-xs text-geo-dark-500">{m.imageCount} images · {formatDate(m.createdAt)}</p>
                    </div>
                  </div>
                  <span className={getStatusColor(m.status)}>{m.status}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions + Reference DB */}
        <div className="space-y-4">
          <div className="geo-card p-5">
            <h3 className="text-sm font-display font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <Link to="/app/missions/new" className="geo-sidebar-link">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                New Mission
              </Link>
              <Link to="/app/reference-db" className="geo-sidebar-link">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></svg>
                Manage Reference DB
              </Link>
            </div>
          </div>

          <div className="geo-card p-5">
            <h3 className="text-sm font-display font-semibold text-white mb-3">Reference Categories</h3>
            {categories.length === 0 ? (
              <p className="text-xs text-geo-dark-500">No categories created yet</p>
            ) : (
              <div className="space-y-2">
                {categories.slice(0, 5).map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="text-sm text-geo-dark-300">{c.name}</span>
                    </div>
                    <span className="text-xs text-geo-dark-500">{c.entryCount}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Platform info */}
          <div className="geo-card p-5 bg-gradient-to-br from-geo-900/10 to-geo-dark-900/80">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-geo-500 animate-pulse" />
              <span className="text-xs font-medium text-geo-400">Platform Status</span>
            </div>
            <p className="text-xs text-geo-dark-400 leading-relaxed">
              Vertex AI analysis engine is ready. Upload drone images to automatically detect objects, people, and cross-reference your database.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
