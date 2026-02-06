// ==========================================
// GeoInfotech — Admin Dashboard
// ==========================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getAllUsers, setUserRole, toggleUserActive, logOut } from '../../services/auth';
import { getAllMissions } from '../../services/missions';
import { UserProfile, UserRole, Mission } from '../../types';
import { formatDate } from '../../utils/helpers';
import GeoLogo from '../common/GeoLogo';
import Loading from '../common/Loading';

export default function AdminDashboard() {
  const { userProfile, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'users' | 'missions'>('overview');

  useEffect(() => {
    if (!userProfile || (userProfile.role !== 'admin' && userProfile.role !== 'superadmin')) {
      navigate('/admin/login');
      return;
    }
    loadData();
  }, [userProfile]);

  const loadData = async () => {
    const [u, m] = await Promise.all([getAllUsers(), getAllMissions()]);
    setUsers(u);
    setMissions(m);
    setLoading(false);
  };

  const handleRoleChange = async (uid: string, role: UserRole) => {
    // Only superadmin can change roles
    if (!isSuperAdmin) { alert('Only SuperAdmin can change user roles.'); return; }
    await setUserRole(uid, role);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
  };

  const handleToggleActive = async (uid: string, isActive: boolean) => {
    await toggleUserActive(uid, isActive);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, isActive } : u)));
  };

  const handleLogout = async () => {
    await logOut();
    navigate('/admin/login');
  };

  if (loading) return <Loading message="Loading admin panel..." fullScreen />;

  const totalImages = missions.reduce((s, m) => s + (m.imageCount || 0), 0);
  const activeUsers = users.filter((u) => u.isActive).length;

  return (
    <div className="min-h-screen bg-geo-dark-950">
      {/* Admin Header */}
      <header className="bg-geo-dark-900/50 border-b border-geo-dark-800/50 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <GeoLogo size="sm" />
            <div className="h-6 w-px bg-geo-dark-700" />
            <span className="text-xs font-medium text-red-400 uppercase tracking-wider">Admin Console</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-white">{userProfile?.displayName}</p>
              <p className="text-[10px] text-geo-dark-500 uppercase">{userProfile?.role}</p>
            </div>
            <button onClick={handleLogout} className="text-geo-dark-400 hover:text-red-400 transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-geo-dark-800/50">
          {(['overview', 'users', 'missions'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={tab === t ? 'geo-tab-active' : 'geo-tab'}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Users', value: users.length, sub: `${activeUsers} active` },
                { label: 'Total Missions', value: missions.length, sub: 'across all users' },
                { label: 'Total Images', value: totalImages, sub: 'uploaded' },
                { label: 'Admins', value: users.filter((u) => u.role === 'admin' || u.role === 'superadmin').length, sub: 'admin + superadmin' },
              ].map((s, i) => (
                <div key={i} className="geo-stat-card">
                  <span className="text-xs text-geo-dark-500 uppercase tracking-wider">{s.label}</span>
                  <p className="text-3xl font-display font-bold text-white">{s.value}</p>
                  <p className="text-xs text-geo-dark-400">{s.sub}</p>
                </div>
              ))}
            </div>

            <div className="geo-card">
              <div className="px-5 py-3 border-b border-geo-dark-800/50">
                <h3 className="text-sm font-display font-semibold text-white">Recent Users</h3>
              </div>
              <div className="divide-y divide-geo-dark-800/30">
                {users.slice(0, 8).map((u) => (
                  <div key={u.uid} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-geo-800/30 flex items-center justify-center text-xs font-bold text-geo-400">
                        {u.displayName?.charAt(0).toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="text-sm text-white">{u.displayName}</p>
                        <p className="text-xs text-geo-dark-500">{u.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`geo-badge text-[10px] ${u.role === 'superadmin' ? 'bg-red-900/40 text-red-400 border border-red-800/30' : u.role === 'admin' ? 'bg-amber-900/40 text-amber-400 border border-amber-800/30' : 'geo-badge-green'}`}>
                        {u.role}
                      </span>
                      <span className={`w-2 h-2 rounded-full ${u.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div className="animate-fade-in">
            <div className="geo-card overflow-hidden">
              <table className="geo-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-geo-800/30 flex items-center justify-center text-[10px] font-bold text-geo-400">
                            {u.displayName?.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-white font-medium">{u.displayName}</span>
                        </div>
                      </td>
                      <td className="text-geo-dark-400">{u.email}</td>
                      <td>
                        {isSuperAdmin ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.uid, e.target.value as UserRole)}
                            className="bg-geo-dark-800 border border-geo-dark-600/50 rounded text-xs px-2 py-1 text-white"
                            disabled={u.uid === userProfile?.uid}
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                            <option value="superadmin">SuperAdmin</option>
                          </select>
                        ) : (
                          <span className="text-xs text-geo-dark-300">{u.role}</span>
                        )}
                      </td>
                      <td>
                        <span className={`w-2 h-2 rounded-full inline-block mr-1.5 ${u.isActive ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className="text-xs">{u.isActive ? 'Active' : 'Disabled'}</span>
                      </td>
                      <td className="text-geo-dark-400">{formatDate(u.createdAt)}</td>
                      <td>
                        {u.uid !== userProfile?.uid && (
                          <button
                            onClick={() => handleToggleActive(u.uid, !u.isActive)}
                            className={`text-xs px-2.5 py-1 rounded ${u.isActive ? 'text-red-400 hover:bg-red-950/30' : 'text-green-400 hover:bg-green-950/30'}`}
                          >
                            {u.isActive ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Permissions info */}
            <div className="mt-4 p-4 rounded-lg bg-geo-dark-900/50 border border-geo-dark-800/30">
              <h4 className="text-xs font-semibold text-white mb-2">Role Permissions</h4>
              <div className="grid grid-cols-3 gap-4 text-xs text-geo-dark-400">
                <div>
                  <p className="text-geo-400 font-medium mb-1">User</p>
                  <p>• Create missions</p>
                  <p>• Upload images</p>
                  <p>• Manage own reference DB</p>
                  <p>• View own analysis results</p>
                </div>
                <div>
                  <p className="text-amber-400 font-medium mb-1">Admin</p>
                  <p>• All User permissions</p>
                  <p>• View all users</p>
                  <p>• View all missions</p>
                  <p>• Enable/disable users</p>
                </div>
                <div>
                  <p className="text-red-400 font-medium mb-1">SuperAdmin</p>
                  <p>• All Admin permissions</p>
                  <p>• Change user roles</p>
                  <p>• Delete users</p>
                  <p>• System configuration</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Missions Tab */}
        {tab === 'missions' && (
          <div className="animate-fade-in">
            <div className="geo-card overflow-hidden">
              <table className="geo-table">
                <thead>
                  <tr>
                    <th>Mission</th>
                    <th>User</th>
                    <th>Type</th>
                    <th>Images</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {missions.map((m) => {
                    const owner = users.find((u) => u.uid === m.userId);
                    return (
                      <tr key={m.id}>
                        <td className="text-white font-medium">{m.name}</td>
                        <td className="text-geo-dark-400">{owner?.displayName || m.userId.slice(0, 8)}</td>
                        <td><span className="geo-badge-blue text-[10px]">{m.type === 'live_stream' ? 'Live' : 'Batch'}</span></td>
                        <td>{m.imageCount}</td>
                        <td><span className={`${getStatusColorClass(m.status)} text-[10px]`}>{m.status}</span></td>
                        <td className="text-geo-dark-400">{formatDate(m.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-12 py-4 border-t border-geo-dark-800/30">
        <p className="text-center text-[10px] text-geo-dark-600 uppercase tracking-widest">
          GeoInfotech Admin Console v3.0 — Restricted Access
        </p>
      </footer>
    </div>
  );
}

function getStatusColorClass(status: string): string {
  switch (status) {
    case 'completed': return 'geo-badge-green';
    case 'analyzing': case 'processing': case 'uploading': return 'geo-badge-blue';
    case 'created': return 'geo-badge-amber';
    case 'failed': return 'geo-badge-red';
    default: return 'geo-badge-amber';
  }
}
