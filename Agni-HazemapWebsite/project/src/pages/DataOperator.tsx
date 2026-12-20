import { useEffect, useState } from 'react';
import { Activity, Users, Thermometer, Cpu, TrendingUp, AlertTriangle, CheckCircle2, Gauge, Camera } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase, type Workspace, type Sensor } from '@/lib/supabase';

const situations = [
  'Normal Operation',
  'High Temperature Alert',
  'Gas Leak Detected',
  'Emergency Evacuation',
  'Equipment Malfunction',
  'Maintenance Mode',
  'Production Halt',
];

export default function DataOperator() {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWsId, setSelectedWsId] = useState<string>('');
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [situation, setSituation] = useState(situations[0]);
  const [outsideTemp, setOutsideTemp] = useState('32');
  const [employeesWorking, setEmployeesWorking] = useState('');
  const [employeeSaveStatus, setEmployeeSaveStatus] = useState('');
  useEffect(() => {
    (async () => {
      if (!user) return;
      const { data } = await supabase.from('workspaces').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      const wsList = (data as Workspace[]) ?? [];
      setWorkspaces(wsList);
      if (wsList.length > 0) setSelectedWsId(wsList[0].id);
    })();
  }, [user]);

  useEffect(() => {
    if (!selectedWsId) return;
    (async () => {
      const { data } = await supabase.from('sensors').select('*').eq('workspace_id', selectedWsId);
      setSensors((data as Sensor[]) ?? []);
    })();
  }, [selectedWsId]);

  const selectedWs = workspaces.find((w) => w.id === selectedWsId);

  useEffect(() => {
    setEmployeesWorking(selectedWs?.employees_working_today?.toString() ?? '');
    setEmployeeSaveStatus('');
  }, [selectedWs?.id, selectedWs?.employees_working_today]);

  const saveEmployeesWorking = async () => {
    if (!selectedWs) return;

    const value = employeesWorking === '' ? null : Math.min(
      parseInt(employeesWorking) || 0,
      selectedWs.num_employees
    );

    setEmployeeSaveStatus('Saving...');
    const { error } = await supabase
      .from('workspaces')
      .update({ employees_working_today: value })
      .eq('id', selectedWs.id)
      .eq('user_id', user?.id);

    if (error) {
      setEmployeeSaveStatus(
        error.message.includes('employees_working_today')
          ? 'Database update needed: add the employees_working_today column in Supabase.'
          : error.message
      );
      return;
    }

    setWorkspaces((prev) => prev.map((ws) => (
      ws.id === selectedWs.id ? { ...ws, employees_working_today: value } : ws
    )));
    setEmployeesWorking(value?.toString() ?? '');
    setEmployeeSaveStatus('Saved');
  };

  const insideTemp = sensors.filter((s) => s.sensor_type === 'Temperature').length > 0
    ? (28 + Math.floor(Math.random() * 8))
    : 25;
  const tempDiff = insideTemp - parseInt(outsideTemp) || 0;

  const situationColor: Record<string, string> = {
    'Normal Operation': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    'High Temperature Alert': 'bg-orange-50 text-orange-700 ring-orange-200',
    'Gas Leak Detected': 'bg-red-50 text-red-700 ring-red-200',
    'Emergency Evacuation': 'bg-red-50 text-red-700 ring-red-200',
    'Equipment Malfunction': 'bg-amber-50 text-amber-700 ring-amber-200',
    'Maintenance Mode': 'bg-blue-50 text-blue-700 ring-blue-200',
    'Production Halt': 'bg-slate-100 text-slate-700 ring-slate-300',
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Activity className="h-7 w-7 text-blue-600" /> Data Operator Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">Real-time monitoring and sensor data overview</p>
      </div>

      {workspaces.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-16 text-center">
          <Activity className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 text-lg font-semibold text-slate-700">No workspaces available</h3>
          <p className="mt-1 text-sm text-slate-500">Create a workspace first to use the Data Operator dashboard</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Situation + Workspace selector */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <label className="mb-2 block text-sm font-semibold text-slate-700">Current Situation</label>
              <select
                value={situation}
                onChange={(e) => setSituation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                {situations.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ring-1 ${situationColor[situation]}`}>
                Status: {situation}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <label className="mb-2 block text-sm font-semibold text-slate-700">Select Workspace</label>
              <select
                value={selectedWsId}
                onChange={(e) => setSelectedWsId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              >
                {workspaces.map((w) => <option key={w.id} value={w.id}>{w.factory_name}</option>)}
              </select>
              {selectedWs && (
                <div className="mt-3 text-sm text-slate-500">
                  <p>{selectedWs.factory_area ?? 'Area not specified'} | Zone: {selectedWs.zone_of_factory ?? 'N/A'}</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-600 p-6 text-white shadow-lg">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                <span className="text-sm font-medium text-blue-100">
                  Employees Working Today
                </span>
              </div>

              <input
                type="number"
                min="0"
                max={selectedWs?.num_employees ?? undefined}
                value={employeesWorking}
                onChange={(e) => {
                  setEmployeesWorking(e.target.value);
                  setEmployeeSaveStatus('');
                }}
                placeholder="Enter number"
                className="mt-3 w-full rounded-lg border border-white/30 bg-white px-4 py-3 text-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-white/50"
              />

              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-blue-200">
                  Total employees: {selectedWs?.num_employees ?? 0}
                </p>
                <button
                  type="button"
                  onClick={saveEmployeesWorking}
                  className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/30"
                >
                  Save
                </button>
              </div>
              {employeeSaveStatus && (
                <p className="mt-2 text-xs text-blue-100">{employeeSaveStatus}</p>
              )}
            </div>
          </div>

          {/* Temperature comparison */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Thermometer className="h-5 w-5 text-orange-500" />
                <span className="text-sm font-semibold">Outside Temperature</span>
              </div>
              <div className="mt-4 flex items-baseline gap-1">
                <input
                  type="number"
                  value={outsideTemp}
                  onChange={(e) => setOutsideTemp(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-2xl font-bold text-slate-900"
                />
                <span className="text-lg text-slate-400">°C</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Thermometer className="h-5 w-5 text-red-500" />
                <span className="text-sm font-semibold">Inside Temperature</span>
              </div>
              <p className="mt-4 text-3xl font-bold text-slate-900">{insideTemp}°C</p>
            </div>

            <div className={`rounded-2xl p-6 shadow-sm ${tempDiff > 0 ? 'bg-orange-50' : 'bg-emerald-50'}`}>
              <div className="flex items-center gap-2 text-slate-500">
                <Gauge className="h-5 w-5 text-slate-600" />
                <span className="text-sm font-semibold">Temperature Difference</span>
              </div>
              <p className={`mt-4 text-3xl font-bold ${tempDiff > 0 ? 'text-orange-700' : 'text-emerald-700'}`}>
                {tempDiff > 0 ? '+' : ''}{tempDiff}°C
              </p>
              <p className="mt-1 text-xs text-slate-500">{tempDiff > 0 ? 'Inside is warmer' : 'Inside is cooler'}</p>
            </div>
          </div>

          {/* Sensors Working Form */}
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                  <Cpu className="h-5 w-5 text-violet-600" /> Sensors Working
                </h3>
                <p className="text-sm text-slate-500">Active sensors in {selectedWs?.factory_name}</p>
              </div>
              <div className="rounded-lg bg-violet-50 px-4 py-2">
                <span className="text-sm text-violet-600">Active: </span>
                <span className="text-lg font-bold text-violet-900">{sensors.length}</span>
              </div>
            </div>

            {sensors.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center">
                <Cpu className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">No sensors configured for this workspace</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-slate-600">Sensor Name</th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-600">Type</th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-600">Location</th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-600">Data Type</th>
                      <th className="px-4 py-3 text-left font-semibold text-slate-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sensors.map((sensor) => (
                      <tr key={sensor.id} className="transition hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{sensor.sensor_name}</td>
                        <td className="px-4 py-3 text-slate-600">{sensor.sensor_type ?? 'N/A'}</td>
                        <td className="px-4 py-3 text-slate-600">{sensor.location ?? 'N/A'}</td>
                        <td className="px-4 py-3 text-slate-600">{sensor.data_type ?? 'N/A'}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Working
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <StatBox icon={<Camera className="h-6 w-6" />} label="Cameras Working" value={selectedWs?.cameras_working ?? 0} color="bg-cyan-50 text-cyan-700" />
            <StatBox icon={<AlertTriangle className="h-6 w-6" />} label="Cases Reported" value={selectedWs?.num_cases ?? 0} color="bg-red-50 text-red-700" />
            <StatBox icon={<TrendingUp className="h-6 w-6" />} label="Red Zones" value={selectedWs?.red_zones ?? 0} color="bg-orange-50 text-orange-700" />
            <StatBox icon={<CheckCircle2 className="h-6 w-6" />} label="Green Zones" value={selectedWs?.green_zones ?? 0} color="bg-emerald-50 text-emerald-700" />
          </div>
        </div>
      )}
    </div>
  );
}

function StatBox({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${color}`}>{icon}</div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}
