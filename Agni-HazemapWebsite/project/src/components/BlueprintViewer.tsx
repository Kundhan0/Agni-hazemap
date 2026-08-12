import { useEffect, useState } from 'react';
import { AlertTriangle, Camera, MapPin } from 'lucide-react';
import { detectorMapUrl, type DetectorRoom, type DetectorStats } from '@/lib/zoneDetector';

type BlueprintViewerProps = {
  blueprintUrl?: string | null;
  rooms?: Record<string, DetectorRoom>;
  stats?: DetectorStats;
  mapUpdatedAt?: number;
};

const zoneStyle: Record<string, string> = {
  red: 'bg-red-100 text-red-700', orange: 'bg-orange-100 text-orange-700',
  yellow: 'bg-amber-100 text-amber-700', green: 'bg-emerald-100 text-emerald-700',
  high_alert: 'bg-red-200 text-red-900',
};

export default function BlueprintViewer({ blueprintUrl, rooms = {}, stats, mapUpdatedAt }: BlueprintViewerProps) {
  const entries = Object.entries(rooms);
  const [mapTick, setMapTick] = useState(Date.now());

  useEffect(() => {
    if (!mapUpdatedAt) return;
    setMapTick(Date.now());
    const timer = window.setInterval(() => setMapTick(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, [mapUpdatedAt]);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {blueprintUrl && <MapPanel title="Uploaded blueprint" imageUrl={blueprintUrl} />}
        {mapUpdatedAt && <MapPanel title="Live factory hazard map" imageUrl={detectorMapUrl(mapTick)} />}
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-5">
          <Metric label="Rooms" value={stats.total ?? entries.length} />
          <Metric label="Red" value={stats.red ?? 0} className="text-red-600" />
          <Metric label="Orange" value={stats.orange ?? 0} className="text-orange-600" />
          <Metric label="Yellow" value={stats.yellow ?? 0} className="text-amber-600" />
          <Metric label="Green" value={stats.green ?? 0} className="text-emerald-600" />
        </div>
      )}

      {entries.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">
            <MapPin className="h-4 w-4 text-blue-600" /> Detected rooms ({entries.length})
          </div>
          <div className="divide-y divide-slate-100">
            {entries.map(([name, room]) => (
              <div key={name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="font-medium text-slate-800">{name}</span>
                <span className="flex items-center gap-2">
                  {room.camera && <Camera className="h-4 w-4 text-cyan-600" aria-label="Camera assigned" />}
                  {room.alert && <AlertTriangle className="h-4 w-4 text-red-600" aria-label="Alert" />}
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${zoneStyle[room.zone] ?? 'bg-slate-100 text-slate-700'}`}>{room.zone.replace('_', ' ')}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MapPanel({ title, imageUrl }: { title: string; imageUrl: string }) {
  return <div className="overflow-hidden rounded-xl border border-slate-200 bg-white"><p className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">{title}</p><div className="aspect-video bg-slate-50"><img src={imageUrl} alt={title} className="h-full w-full object-contain p-3" /></div></div>;
}

function Metric({ label, value, className = 'text-slate-900' }: { label: string; value: number; className?: string }) {
  return <div className="text-center"><p className={`text-lg font-bold ${className}`}>{value}</p><p className="text-xs text-slate-500">{label}</p></div>;
}
