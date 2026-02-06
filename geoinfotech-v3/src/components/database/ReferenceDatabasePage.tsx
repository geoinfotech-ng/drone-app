// ==========================================
// GeoInfotech — Reference Database Page
// ==========================================

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { createCategory, getUserCategories, deleteCategory, createReferenceEntry, getCategoryEntries, deleteEntry } from '../../services/database';
import { ReferenceCategory, ReferenceEntry } from '../../types';
import { formatDate, CATEGORY_ICONS, CATEGORY_COLORS } from '../../utils/helpers';
import Loading from '../common/Loading';

export default function ReferenceDatabasePage() {
  const { userProfile } = useAuth();
  const [categories, setCategories] = useState<ReferenceCategory[]>([]);
  const [selectedCat, setSelectedCat] = useState<ReferenceCategory | null>(null);
  const [entries, setEntries] = useState<ReferenceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewCat, setShowNewCat] = useState(false);
  const [showNewEntry, setShowNewEntry] = useState(false);

  // New category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catIcon, setCatIcon] = useState('tag');
  const [catColor, setCatColor] = useState('#22c55e');

  // New entry form
  const [entryName, setEntryName] = useState('');
  const [entryDesc, setEntryDesc] = useState('');
  const [entryMeta, setEntryMeta] = useState<Array<{ key: string; value: string }>>([{ key: '', value: '' }]);
  const [entryFiles, setEntryFiles] = useState<File[]>([]);
  const [entryCreating, setEntryCreating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!userProfile) return;
    loadCategories();
  }, [userProfile]);

  useEffect(() => {
    if (selectedCat) loadEntries(selectedCat.id);
  }, [selectedCat]);

  const loadCategories = async () => {
    const cats = await getUserCategories(userProfile!.uid);
    setCategories(cats);
    setLoading(false);
  };

  const loadEntries = async (catId: string) => {
    const e = await getCategoryEntries(catId, userProfile!.uid);
    setEntries(e);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    const cat = await createCategory(userProfile.uid, catName, catDesc, catIcon, catColor);
    setCategories((prev) => [cat, ...prev]);
    setCatName(''); setCatDesc(''); setShowNewCat(false);
  };

  const handleDeleteCategory = async (cat: ReferenceCategory) => {
    if (!window.confirm(`Delete category "${cat.name}" and all its entries?`)) return;
    await deleteCategory(cat.id, userProfile!.uid);
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    if (selectedCat?.id === cat.id) { setSelectedCat(null); setEntries([]); }
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !selectedCat) return;
    setEntryCreating(true);
    const metadata: Record<string, string> = {};
    entryMeta.forEach((m) => { if (m.key && m.value) metadata[m.key] = m.value; });
    try {
      const entry = await createReferenceEntry(
        userProfile.uid, selectedCat.id, selectedCat.name,
        entryName, entryDesc, metadata, entryFiles
      );
      setEntries((prev) => [entry, ...prev]);
      setEntryName(''); setEntryDesc(''); setEntryMeta([{ key: '', value: '' }]); setEntryFiles([]);
      setShowNewEntry(false);
    } catch (err) { console.error(err); alert('Failed to create entry'); }
    setEntryCreating(false);
  };

  const handleDeleteEntry = async (entry: ReferenceEntry) => {
    if (!window.confirm(`Delete "${entry.name}"?`)) return;
    await deleteEntry(entry.id, entry.categoryId);
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
  };

  const addMetaField = () => setEntryMeta((prev) => [...prev, { key: '', value: '' }]);
  const updateMeta = (idx: number, field: 'key' | 'value', val: string) => {
    setEntryMeta((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  if (loading) return <Loading message="Loading reference database..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Reference Database</h1>
          <p className="text-sm text-geo-dark-400 mt-1">
            Build your recognition library for AI cross-referencing
          </p>
        </div>
        <button onClick={() => setShowNewCat(true)} className="geo-btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          New Category
        </button>
      </div>

      {/* New Category Modal */}
      {showNewCat && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="geo-card p-6 w-full max-w-md animate-slide-up">
            <h3 className="text-lg font-display font-bold text-white mb-4">Create Category</h3>
            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="geo-label">Category Name</label>
                <input type="text" value={catName} onChange={(e) => setCatName(e.target.value)} className="geo-input" placeholder="e.g., Persons of Interest, Fleet Vehicles" required />
              </div>
              <div>
                <label className="geo-label">Description</label>
                <input type="text" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="geo-input" placeholder="What this category contains" />
              </div>
              <div>
                <label className="geo-label">Color</label>
                <div className="flex gap-2">
                  {CATEGORY_COLORS.map((c) => (
                    <button key={c.value} type="button" onClick={() => setCatColor(c.value)}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${catColor === c.value ? 'border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c.value }} />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewCat(false)} className="geo-btn-secondary">Cancel</button>
                <button type="submit" className="geo-btn-primary">Create Category</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Categories List */}
        <div className="space-y-2">
          <p className="text-xs text-geo-dark-500 uppercase tracking-wider font-medium mb-2">Categories ({categories.length})</p>
          {categories.length === 0 ? (
            <div className="geo-card p-6 text-center">
              <p className="text-sm text-geo-dark-500 mb-2">No categories yet</p>
              <p className="text-xs text-geo-dark-600">Create categories like "People", "Vehicles", "Buildings" to organize your reference data.</p>
            </div>
          ) : (
            categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(cat)}
                className={`w-full text-left p-3 rounded-lg border transition-all group ${
                  selectedCat?.id === cat.id
                    ? 'border-geo-600/40 bg-geo-900/20'
                    : 'border-geo-dark-700/30 hover:border-geo-dark-600/50 bg-geo-dark-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-sm font-medium text-white">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-geo-dark-500">{cat.entryCount}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat); }}
                      className="opacity-0 group-hover:opacity-100 text-geo-dark-500 hover:text-red-400 transition-all"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
                    </button>
                  </div>
                </div>
                {cat.description && <p className="text-xs text-geo-dark-500 mt-1 ml-5.5">{cat.description}</p>}
              </button>
            ))
          )}
        </div>

        {/* Entries */}
        <div className="lg:col-span-2">
          {selectedCat ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedCat.color }} />
                  <h2 className="text-lg font-display font-bold text-white">{selectedCat.name}</h2>
                </div>
                <button onClick={() => setShowNewEntry(true)} className="geo-btn-primary text-xs">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                  Add Entry
                </button>
              </div>

              {/* New Entry Modal */}
              {showNewEntry && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="geo-card p-6 w-full max-w-lg animate-slide-up max-h-[85vh] overflow-y-auto">
                    <h3 className="text-lg font-display font-bold text-white mb-4">
                      Add to {selectedCat.name}
                    </h3>
                    <form onSubmit={handleCreateEntry} className="space-y-4">
                      <div>
                        <label className="geo-label">Name</label>
                        <input type="text" value={entryName} onChange={(e) => setEntryName(e.target.value)} className="geo-input" placeholder="e.g., John Doe, Truck A-205" required />
                      </div>
                      <div>
                        <label className="geo-label">Description</label>
                        <input type="text" value={entryDesc} onChange={(e) => setEntryDesc(e.target.value)} className="geo-input" placeholder="Brief description" />
                      </div>

                      {/* Custom Metadata Fields */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="geo-label mb-0">Custom Fields</label>
                          <button type="button" onClick={addMetaField} className="text-xs text-geo-500 hover:text-geo-400">+ Add field</button>
                        </div>
                        <div className="space-y-2">
                          {entryMeta.map((m, i) => (
                            <div key={i} className="grid grid-cols-2 gap-2">
                              <input type="text" value={m.key} onChange={(e) => updateMeta(i, 'key', e.target.value)} className="geo-input text-xs" placeholder="Field name" />
                              <input type="text" value={m.value} onChange={(e) => updateMeta(i, 'value', e.target.value)} className="geo-input text-xs" placeholder="Value" />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Reference Images */}
                      <div>
                        <label className="geo-label">Reference Images</label>
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="border-2 border-dashed border-geo-dark-700/50 rounded-lg p-4 text-center cursor-pointer hover:border-geo-dark-600/50"
                        >
                          <p className="text-xs text-geo-dark-400">Click to upload reference images</p>
                          <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={(e) => e.target.files && setEntryFiles(Array.from(e.target.files))} className="hidden" />
                        </div>
                        {entryFiles.length > 0 && (
                          <p className="text-xs text-geo-dark-500 mt-1">{entryFiles.length} file(s) selected</p>
                        )}
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => { setShowNewEntry(false); setEntryFiles([]); }} className="geo-btn-secondary">Cancel</button>
                        <button type="submit" disabled={entryCreating} className="geo-btn-primary">
                          {entryCreating ? <span className="flex items-center gap-2"><span className="geo-spinner" /> Adding...</span> : 'Add Entry'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Entries Grid */}
              {entries.length === 0 ? (
                <div className="geo-card p-8 text-center">
                  <p className="text-sm text-geo-dark-500">No entries in this category yet</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {entries.map((entry) => (
                    <div key={entry.id} className="geo-card-hover p-4 group">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          {entry.thumbnailUrl ? (
                            <img src={entry.thumbnailUrl} alt={entry.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-geo-dark-800/50 flex items-center justify-center shrink-0">
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-white">{entry.name}</p>
                            <p className="text-xs text-geo-dark-500 mt-0.5">{entry.description}</p>
                            <div className="mt-1.5 space-y-0.5">
                              {Object.entries(entry.metadata).slice(0, 3).map(([k, v]) => (
                                <p key={k} className="text-[11px] text-geo-dark-400"><span className="text-geo-dark-500">{k}:</span> {v}</p>
                              ))}
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-[10px] text-geo-dark-500">{entry.imageUrls.length} ref images</span>
                              <span className={`text-[10px] ${entry.embeddingStatus === 'ready' ? 'text-green-400' : 'text-amber-400'}`}>
                                {entry.embeddingStatus}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteEntry(entry)}
                          className="opacity-0 group-hover:opacity-100 text-geo-dark-500 hover:text-red-400 transition-all shrink-0"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="geo-card p-12 text-center">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="1.5" className="mx-auto mb-3">
                <ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
              </svg>
              <p className="text-sm text-geo-dark-500">Select a category to view and manage entries</p>
              <p className="text-xs text-geo-dark-600 mt-1">
                The AI engine will cross-reference drone images against these entries
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
