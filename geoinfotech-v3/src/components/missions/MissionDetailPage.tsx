// ==========================================
// GeoInfotech — Mission Detail Page
// ==========================================

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getMission, getMissionImages, uploadMissionImage } from '../../services/missions';
import { batchAnalyzeMission, generateDemoAnalysis } from '../../services/analysis';
import { Mission, MissionImage, ImageAnalysis } from '../../types';
import { formatDate, formatFileSize, formatPercentage, getStatusColor, getAnalysisStatusColor, rgbToHex } from '../../utils/helpers';
import Loading from '../common/Loading';

export default function MissionDetailPage() {
  const { missionId } = useParams<{ missionId: string }>();
  const { userProfile } = useAuth();
  const [mission, setMission] = useState<Mission | null>(null);
  const [images, setImages] = useState<MissionImage[]>([]);
  const [selectedImage, setSelectedImage] = useState<MissionImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (!missionId || !userProfile) return;
    loadData();
  }, [missionId, userProfile]);

  const loadData = async () => {
    const [m, imgs] = await Promise.all([
      getMission(missionId!),
      getMissionImages(missionId!),
    ]);
    setMission(m);
    setImages(imgs);
    setLoading(false);
  };

  const handleAnalyze = async () => {
    if (!mission || !userProfile) return;
    setAnalyzing(true);
    try {
      await batchAnalyzeMission(mission.id, userProfile.uid);
      await loadData();
    } catch (err) {
      console.error('Analysis failed:', err);
      alert('Analysis failed. Make sure your Cloud Function endpoint is configured.');
    }
    setAnalyzing(false);
  };

  if (loading) return <Loading message="Loading mission..." />;
  if (!mission) return <div className="text-center py-20 text-geo-dark-400">Mission not found</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/app/missions" className="text-xs text-geo-dark-500 hover:text-geo-400">Missions</Link>
            <span className="text-xs text-geo-dark-600">/</span>
          </div>
          <h1 className="text-2xl font-display font-bold text-white">{mission.name}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={getStatusColor(mission.status)}>{mission.status}</span>
            <span className="text-xs text-geo-dark-500">{formatDate(mission.createdAt)}</span>
            <span className="text-xs text-geo-dark-500">{images.length} images</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleAnalyze} disabled={analyzing || images.length === 0} className="geo-btn-primary">
            {analyzing ? (
              <span className="flex items-center gap-2"><span className="geo-spinner" /> Analyzing...</span>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                Run AI Analysis
              </>
            )}
          </button>
        </div>
      </div>

      {/* AI Summary */}
      {mission.aiSummary && (
        <div className="geo-card p-5">
          <h2 className="text-sm font-display font-semibold text-white mb-4 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" /></svg>
            AI Analysis Summary
          </h2>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center p-3 rounded-lg bg-geo-dark-800/50">
              <p className="text-2xl font-display font-bold text-white">{mission.aiSummary.totalObjects}</p>
              <p className="text-xs text-geo-dark-400">Objects Detected</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-geo-dark-800/50">
              <p className="text-2xl font-display font-bold text-white">{mission.aiSummary.totalPeople}</p>
              <p className="text-xs text-geo-dark-400">People Detected</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-geo-dark-800/50">
              <p className="text-2xl font-display font-bold text-geo-400">{mission.aiSummary.totalDbMatches}</p>
              <p className="text-xs text-geo-dark-400">DB Matches</p>
            </div>
          </div>
          {mission.aiSummary.topLabels.length > 0 && (
            <div>
              <p className="text-xs text-geo-dark-500 mb-2">Top Scene Labels</p>
              <div className="flex flex-wrap gap-1.5">
                {mission.aiSummary.topLabels.map((l, i) => (
                  <span key={i} className="geo-badge-green">{l.label} ({l.count})</span>
                ))}
              </div>
            </div>
          )}
          {mission.aiSummary.dbMatches.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-geo-dark-500 mb-2">Database Matches Found</p>
              <div className="space-y-1.5">
                {mission.aiSummary.dbMatches.map((m, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-geo-900/20 border border-geo-700/20">
                    <div>
                      <span className="text-sm text-white font-medium">{m.refName}</span>
                      <span className="text-xs text-geo-dark-500 ml-2">({m.category})</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-geo-400">{m.count} matches</span>
                      <span className="text-xs text-geo-dark-500 ml-2">{formatPercentage(m.avgConfidence)} avg</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Image Grid + Detail Panel */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Grid */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-display font-semibold text-white">Mission Images</h2>
            <span className="text-xs text-geo-dark-500">{images.length} total</span>
          </div>
          {images.length === 0 ? (
            <div className="geo-card p-8 text-center">
              <p className="text-sm text-geo-dark-500">No images uploaded to this mission yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(img)}
                  className={`relative aspect-square rounded-lg overflow-hidden border transition-all group ${
                    selectedImage?.id === img.id
                      ? 'border-geo-500 ring-1 ring-geo-500/30'
                      : 'border-geo-dark-700/30 hover:border-geo-dark-600/50'
                  }`}
                >
                  <img src={img.fileUrl} alt={img.fileName} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                    img.analysisStatus === 'completed' ? 'bg-green-500' :
                    img.analysisStatus === 'processing' ? 'bg-blue-500 animate-pulse' :
                    img.analysisStatus === 'failed' ? 'bg-red-500' : 'bg-amber-500'
                  }`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="space-y-4">
          {selectedImage ? (
            <>
              <div className="geo-card overflow-hidden">
                <img src={selectedImage.fileUrl} alt={selectedImage.fileName} className="w-full aspect-video object-cover" />
                <div className="p-4">
                  <p className="text-sm font-medium text-white truncate">{selectedImage.fileName}</p>
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-geo-dark-400">Size: {formatFileSize(selectedImage.fileSize)}</p>
                    <p className="text-xs text-geo-dark-400">Uploaded: {formatDate(selectedImage.uploadedAt)}</p>
                    <p className={`text-xs ${getAnalysisStatusColor(selectedImage.analysisStatus)}`}>
                      Analysis: {selectedImage.analysisStatus}
                    </p>
                  </div>
                </div>
              </div>

              {/* AI Analysis Results */}
              {selectedImage.analysis && (
                <div className="geo-card p-4 space-y-4">
                  <h3 className="text-sm font-display font-semibold text-white">AI Analysis</h3>

                  {/* Labels */}
                  {selectedImage.analysis.labels.length > 0 && (
                    <div>
                      <p className="text-xs text-geo-dark-500 mb-1.5">Scene Labels</p>
                      <div className="flex flex-wrap gap-1">
                        {selectedImage.analysis.labels.slice(0, 8).map((l, i) => (
                          <span key={i} className="geo-badge-green text-[10px]">{l.description} {formatPercentage(l.score)}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Objects */}
                  {selectedImage.analysis.objects.length > 0 && (
                    <div>
                      <p className="text-xs text-geo-dark-500 mb-1.5">Detected Objects</p>
                      <div className="space-y-1">
                        {selectedImage.analysis.objects.map((o, i) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-geo-dark-300">{o.name}</span>
                            <span className="text-geo-dark-500">{formatPercentage(o.score)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* People */}
                  {selectedImage.analysis.people.length > 0 && (
                    <div>
                      <p className="text-xs text-geo-dark-500 mb-1.5">People Detected: {selectedImage.analysis.people.length}</p>
                    </div>
                  )}

                  {/* DB Matches */}
                  {selectedImage.analysis.dbMatches.length > 0 && (
                    <div>
                      <p className="text-xs text-geo-500 font-medium mb-1.5">✓ Database Matches</p>
                      {selectedImage.analysis.dbMatches.map((m, i) => (
                        <div key={i} className="p-2.5 rounded-lg bg-geo-900/20 border border-geo-700/20 mb-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-white">{m.referenceName}</span>
                            <span className="text-xs text-geo-400">{formatPercentage(m.confidence)}</span>
                          </div>
                          <p className="text-xs text-geo-dark-500 mt-0.5">Category: {m.category}</p>
                          {Object.entries(m.metadata).map(([k, v]) => (
                            <p key={k} className="text-xs text-geo-dark-400">{k}: {v}</p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Colors */}
                  {selectedImage.analysis.colors.length > 0 && (
                    <div>
                      <p className="text-xs text-geo-dark-500 mb-1.5">Dominant Colors</p>
                      <div className="flex gap-1.5">
                        {selectedImage.analysis.colors.map((c, i) => (
                          <div key={i} className="text-center">
                            <div className="w-8 h-8 rounded-md border border-geo-dark-700/50" style={{ backgroundColor: rgbToHex(c.red, c.green, c.blue) }} />
                            <span className="text-[9px] text-geo-dark-500 mt-0.5 block">{formatPercentage(c.pixelFraction)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-[10px] text-geo-dark-600">
                    Analyzed in {selectedImage.analysis.processingTimeMs}ms — GeoInfotech AI Engine
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="geo-card p-8 text-center">
              <p className="text-sm text-geo-dark-500">Select an image to view details and AI analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
