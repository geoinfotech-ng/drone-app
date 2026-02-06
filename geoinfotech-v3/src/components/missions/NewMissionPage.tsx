// ==========================================
// GeoInfotech — New Mission Page
// ==========================================

import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { createMission, uploadMissionImage } from '../../services/missions';
import { MissionType } from '../../types';

export default function NewMissionPage() {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<MissionType>('batch_upload');
  const [hlsUrl, setHlsUrl] = useState('');
  const [tags, setTags] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [creating, setCreating] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith('image/')
    );
    setFiles((prev) => [...prev, ...droppedFiles]);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files).filter((f) => f.type.startsWith('image/'));
      setFiles((prev) => [...prev, ...selected]);
    }
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setCreating(true);

    try {
      const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
      const mission = await createMission(
        userProfile.uid,
        name,
        description,
        type,
        tagList,
        type === 'live_stream' ? hlsUrl : undefined
      );

      if (type === 'batch_upload' && files.length > 0) {
        setUploading(true);
        for (let i = 0; i < files.length; i++) {
          await uploadMissionImage(files[i], mission.id, userProfile.uid, (p) => {
            setUploadProgress(((i + p / 100) / files.length) * 100);
          });
        }
      }

      navigate(`/app/missions/${mission.id}`);
    } catch (err) {
      console.error('Mission creation failed:', err);
      alert('Failed to create mission. Please try again.');
    }
    setCreating(false);
    setUploading(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-bold text-white">New Mission</h1>
        <p className="text-sm text-geo-dark-400 mt-1">Configure and deploy a new drone intelligence mission</p>
      </div>

      <form onSubmit={handleCreate} className="space-y-6">
        {/* Mission Info */}
        <div className="geo-card p-5 space-y-4">
          <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-geo-800/30 text-geo-400 text-xs flex items-center justify-center">1</span>
            Mission Details
          </h2>
          <div>
            <label className="geo-label">Mission Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="geo-input" placeholder="e.g., Site Survey — Block A" required />
          </div>
          <div>
            <label className="geo-label">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="geo-input min-h-[80px] resize-none" placeholder="Mission objectives, location details..." />
          </div>
          <div>
            <label className="geo-label">Tags (comma-separated)</label>
            <input type="text" value={tags} onChange={(e) => setTags(e.target.value)} className="geo-input" placeholder="survey, construction, site-a" />
          </div>
        </div>

        {/* Mission Type */}
        <div className="geo-card p-5 space-y-4">
          <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-geo-800/30 text-geo-400 text-xs flex items-center justify-center">2</span>
            Mission Type
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setType('batch_upload')}
              className={`p-4 rounded-lg border text-left transition-all ${
                type === 'batch_upload'
                  ? 'border-geo-600/50 bg-geo-900/20'
                  : 'border-geo-dark-700/50 bg-geo-dark-800/30 hover:border-geo-dark-600/50'
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={type === 'batch_upload' ? '#22c55e' : '#64748b'} strokeWidth="1.5" className="mb-2">
                <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" />
              </svg>
              <p className="text-sm font-medium text-white">Batch Upload</p>
              <p className="text-xs text-geo-dark-500 mt-0.5">Upload drone images for AI analysis</p>
            </button>
            <button
              type="button"
              onClick={() => setType('live_stream')}
              className={`p-4 rounded-lg border text-left transition-all ${
                type === 'live_stream'
                  ? 'border-geo-600/50 bg-geo-900/20'
                  : 'border-geo-dark-700/50 bg-geo-dark-800/30 hover:border-geo-dark-600/50'
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={type === 'live_stream' ? '#22c55e' : '#64748b'} strokeWidth="1.5" className="mb-2">
                <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" />
              </svg>
              <p className="text-sm font-medium text-white">Live Stream</p>
              <p className="text-xs text-geo-dark-500 mt-0.5">Connect to a live HLS video feed</p>
            </button>
          </div>
        </div>

        {/* Type-specific config */}
        {type === 'live_stream' && (
          <div className="geo-card p-5 space-y-4">
            <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-geo-800/30 text-geo-400 text-xs flex items-center justify-center">3</span>
              Stream Configuration
            </h2>
            <div>
              <label className="geo-label">HLS Stream URL</label>
              <input type="url" value={hlsUrl} onChange={(e) => setHlsUrl(e.target.value)} className="geo-input font-mono text-xs" placeholder="https://your-server.com/live/drone1/index.m3u8" required />
              <p className="text-xs text-geo-dark-500 mt-1.5">Enter the HLS (.m3u8) URL from your streaming server</p>
            </div>
          </div>
        )}

        {type === 'batch_upload' && (
          <div className="geo-card p-5 space-y-4">
            <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-geo-800/30 text-geo-400 text-xs flex items-center justify-center">3</span>
              Image Upload
            </h2>
            {/* Drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                dragOver
                  ? 'border-geo-500 bg-geo-900/20'
                  : 'border-geo-dark-700/50 hover:border-geo-dark-600/50 hover:bg-geo-dark-800/30'
              }`}
            >
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.5" className="mx-auto mb-3">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <p className="text-sm text-geo-dark-300 mb-1">Drag & drop drone images here</p>
              <p className="text-xs text-geo-dark-500">or click to browse — JPEG, PNG supported</p>
              <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handleFileSelect} className="hidden" />
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {files.map((f, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-geo-dark-800/50">
                    <div className="flex items-center gap-2 min-w-0">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                      <span className="text-xs text-geo-dark-300 truncate">{f.name}</span>
                    </div>
                    <button type="button" onClick={() => removeFile(i)} className="text-geo-dark-500 hover:text-red-400 shrink-0 ml-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                  </div>
                ))}
                <p className="text-xs text-geo-dark-500 pt-1">{files.length} file{files.length !== 1 ? 's' : ''} selected</p>
              </div>
            )}
          </div>
        )}

        {/* Upload progress */}
        {uploading && (
          <div className="geo-card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-geo-dark-300">Uploading images...</span>
              <span className="text-xs text-geo-400 font-mono">{Math.round(uploadProgress)}%</span>
            </div>
            <div className="h-1.5 bg-geo-dark-800 rounded-full overflow-hidden">
              <div className="h-full bg-geo-600 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="flex items-center justify-between pt-2">
          <button type="button" onClick={() => navigate('/app/missions')} className="geo-btn-secondary">Cancel</button>
          <button type="submit" disabled={creating || !name} className="geo-btn-primary">
            {creating ? (
              <span className="flex items-center gap-2"><span className="geo-spinner" /> {uploading ? 'Uploading...' : 'Creating...'}</span>
            ) : 'Deploy Mission'}
          </button>
        </div>
      </form>
    </div>
  );
}
