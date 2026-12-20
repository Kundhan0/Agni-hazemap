import { useEffect, useState } from 'react';
import {
  Bot, Users, MapPin, Camera, Cpu, AlertTriangle, FileText,
  TrendingUp, Star, Shield, Activity, ArrowRight, Sparkles, Building2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase, type Review, type Workspace } from '@/lib/supabase';
import type { Page } from '@/App';

type HomeProps = {
  onNavigate: (page: Page) => void;
  onLoginClick: () => void;
  onAIAgentClick: () => void;
};

export default function Home({ onNavigate, onLoginClick, onAIAgentClick }: HomeProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: reviewData } = await supabase
        .from('reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(6);
      setReviews((reviewData as Review[]) ?? []);

      if (user) {
        const { data: wsData } = await supabase
          .from('workspaces')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        setWorkspaces((wsData as Workspace[]) ?? []);
      }
      setLoading(false);
    })();
  }, [user]);

  const handleWorkspaceClick = () => {
    if (!user) {
      onLoginClick();
    } else {
      onNavigate('workspaces');
    }
  };

  const handleAIAgent = () => {
    if (!user) {
      onLoginClick();
    } else {
      onAIAgentClick();
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="absolute inset-0">
          <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="animate-[slideInLeft_0.6s_ease-out]">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1.5 text-sm font-medium text-cyan-300 ring-1 ring-cyan-500/20">
                <Sparkles className="h-4 w-4" />
                AI-Powered Industrial Safety Monitoring
              </div>
              <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
                Monitor Your Factory in Real-Time
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-300">
                Agni- Hazemap combines AI agents, camera networks, and sensor data to keep your
                workplace safe, compliant, and efficient — all in one dashboard.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <button
                  onClick={handleAIAgent}
                  className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 font-semibold text-white shadow-xl shadow-blue-500/30 transition hover:scale-105"
                >
                  <Bot className="h-5 w-5" />
                  AI Agent
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </button>
                <button
                  onClick={handleWorkspaceClick}
                  className="rounded-xl border border-slate-600 bg-slate-800/50 px-6 py-3.5 font-semibold text-white backdrop-blur transition hover:bg-slate-700"
                >
                  View Workspaces
                </button>
              </div>
            </div>

            <div className="relative animate-[slideInRight_0.6s_ease-out]">
              <div className="grid grid-cols-2 gap-4">
                <StatCard icon={<Camera className="h-6 w-6" />} label="Cameras" value="24/7" color="cyan" />
                <StatCard icon={<Cpu className="h-6 w-6" />} label="Sensors" value="Real-time" color="blue" />
                <StatCard icon={<Shield className="h-6 w-6" />} label="Compliance" value="100%" color="emerald" />
                <StatCard icon={<Activity className="h-6 w-6" />} label="Monitoring" value="Active" color="amber" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Login Suggestion Banner for non-logged-in users */}
      {!user && !loading && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 sm:flex-row sm:px-6 lg:px-8">
            <p className="text-sm font-medium text-amber-800">
              New to Agni- Hazemap? Login or register to create workspaces and start monitoring your factory.
            </p>
            <button
              onClick={onLoginClick}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
            >
              Login / Register
            </button>
          </div>
        </div>
      )}

      {/* Workspace Cards */}
      {user && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Your Workspaces</h2>
              <p className="mt-1 text-sm text-slate-500">Monitor your factory operations in real-time</p>
            </div>
            <button
              onClick={() => onNavigate('workspaces')}
              className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
            >
              Manage <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {workspaces.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <Building2 className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-4 text-lg font-semibold text-slate-700">No workspaces yet</h3>
              <p className="mt-1 text-sm text-slate-500">Create your first workspace to start monitoring</p>
              <button
                onClick={() => onNavigate('workspaces')}
                className="mt-5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-105"
              >
                Add New Workspace
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {workspaces.map((ws) => (
                <WorkspaceCard key={ws.id} workspace={ws} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Reviews Section */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900">What Our Users Say</h2>
            <p className="mt-2 text-sm text-slate-500">Reviews from factories using Agni- Hazemap</p>
          </div>

          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Star className="mx-auto h-12 w-12 text-slate-300" />
              <p className="mt-4 text-slate-500">No reviews yet. Be the first to share your experience!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const colorMap: Record<string, string> = {
    cyan: 'from-cyan-500/20 to-cyan-500/5 text-cyan-300 ring-cyan-500/20',
    blue: 'from-blue-500/20 to-blue-500/5 text-blue-300 ring-blue-500/20',
    emerald: 'from-emerald-500/20 to-emerald-500/5 text-emerald-300 ring-emerald-500/20',
    amber: 'from-amber-500/20 to-amber-500/5 text-amber-300 ring-amber-500/20',
  };
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${colorMap[color]} p-5 ring-1 backdrop-blur`}>
      <div className="mb-3">{icon}</div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-300">{label}</p>
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-lg">
      {review.image_url && (
        <div className="h-48 overflow-hidden">
          <img src={review.image_url} alt={review.name} className="h-full w-full object-cover transition hover:scale-105" />
        </div>
      )}
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">{review.name}</h3>
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
            ))}
          </div>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{review.description}</p>
      </div>
    </div>
  );
}

function WorkspaceCard({ workspace: ws }: { workspace: Workspace }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-xl">
      <div className="relative h-44 overflow-hidden">
        {ws.image_url || ws.blueprint_image_url ? (
          <img src={ws.image_url ?? ws.blueprint_image_url ?? ''} alt={ws.factory_name} className="h-full w-full object-cover transition hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
            <Building2 className="h-12 w-12 text-slate-300" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4">
          <h3 className="font-bold text-white">{ws.factory_name}</h3>
          <p className="flex items-center gap-1 text-xs text-slate-200">
            <MapPin className="h-3 w-3" /> {ws.factory_address ?? 'Location not set'}
          </p>
        </div>
      </div>
      <div className="p-5">
        <div className="grid grid-cols-2 gap-3">
          <Metric icon={<Users className="h-4 w-4" />} label="Employees" value={`${ws.employees_working_today ?? 0}/${ws.num_employees}`} color="text-blue-600 bg-blue-50" />
          <Metric icon={<Camera className="h-4 w-4" />} label="Cameras" value={ws.cameras_working} color="text-cyan-600 bg-cyan-50" />
          <Metric icon={<Cpu className="h-4 w-4" />} label="Sensors" value={ws.sensors_working} color="text-violet-600 bg-violet-50" />
          <Metric icon={<AlertTriangle className="h-4 w-4" />} label="Cases" value={ws.num_cases} color="text-red-600 bg-red-50" />
        </div>

        <div className="mt-4 flex gap-2">
          <ZoneBadge label="Red" count={ws.red_zones} color="bg-red-100 text-red-700" />
          <ZoneBadge label="Orange" count={ws.orange_zones} color="bg-orange-100 text-orange-700" />
          <ZoneBadge label="Yellow" count={ws.yellow_zones} color="bg-amber-100 text-amber-700" />
          <ZoneBadge label="Green" count={ws.green_zones} color="bg-emerald-100 text-emerald-700" />
        </div>

        {ws.summary_report && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <FileText className="h-3.5 w-3.5" /> Summary Report
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{ws.summary_report}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${color}`}>{icon}</div>
      <div>
        <p className="text-sm font-bold text-slate-900">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function ZoneBadge({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}: {count}
    </div>
  );
}
