// ==========================================
// GeoInfotech — Utility Functions
// ==========================================

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatPercentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'completed': return 'geo-badge-green';
    case 'analyzing':
    case 'processing':
    case 'uploading': return 'geo-badge-blue';
    case 'created': return 'geo-badge-amber';
    case 'failed': return 'geo-badge-red';
    default: return 'geo-badge-amber';
  }
}

export function getAnalysisStatusColor(status: string): string {
  switch (status) {
    case 'completed': return 'text-green-400';
    case 'processing': return 'text-blue-400';
    case 'pending': return 'text-amber-400';
    case 'failed': return 'text-red-400';
    default: return 'text-gray-400';
  }
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = Math.round(x).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

export function classNames(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export const CATEGORY_ICONS = [
  { value: 'user', label: 'Person' },
  { value: 'car', label: 'Vehicle' },
  { value: 'building', label: 'Building' },
  { value: 'map-pin', label: 'Location' },
  { value: 'box', label: 'Equipment' },
  { value: 'tree', label: 'Vegetation' },
  { value: 'droplet', label: 'Water' },
  { value: 'zap', label: 'Electrical' },
  { value: 'shield', label: 'Security' },
  { value: 'tag', label: 'Custom' },
];

export const CATEGORY_COLORS = [
  { value: '#22c55e', label: 'Green' },
  { value: '#3b82f6', label: 'Blue' },
  { value: '#f59e0b', label: 'Amber' },
  { value: '#ef4444', label: 'Red' },
  { value: '#8b5cf6', label: 'Purple' },
  { value: '#06b6d4', label: 'Cyan' },
  { value: '#f97316', label: 'Orange' },
  { value: '#ec4899', label: 'Pink' },
];
