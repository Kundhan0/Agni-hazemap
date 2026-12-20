import { useEffect, useState } from 'react';
import {
  Building2, Plus, MapPin, Users, Camera, Cpu, Pencil, Save, Loader2,
  ArrowLeft, ArrowRight, Check, Trash2, Upload,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase, type Workspace, type Camera as WorkspaceCamera, type Sensor } from '@/lib/supabase';
import NewWorkspaceModal from '@/components/NewWorkspaceModal';
import Modal from '@/components/Modal';
import BlueprintViewer from '@/components/BlueprintViewer';
import { processBlueprint, processBlueprintUrl, startDetector, syncCameras, type BlueprintResult } from '@/lib/zoneDetector';
import type { Page } from '@/App';

type WorkspacesProps = {
  onNavigate: (page: Page) => void;
};

export default function Workspaces({ onNavigate }: WorkspacesProps) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);
  const [deletingWorkspaceId, setDeletingWorkspaceId] = useState<string | null>(null);
  const [blueprintWorkspace, setBlueprintWorkspace] = useState<Workspace | null>(null);
  const [monitorMessage, setMonitorMessage] = useState<string | null>(null);
  const [startingMonitor, setStartingMonitor] = useState(false);

  const loadWorkspaces = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('workspaces')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setWorkspaces((data as Workspace[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadWorkspaces();
  }, [user]);

  const handleCreated = () => {
    setShowNew(false);
    loadWorkspaces();
  };

  const handleUpdated = (workspace: Workspace) => {
    setWorkspaces((prev) => prev.map((ws) => (ws.id === workspace.id ? workspace : ws)));
    setEditingWorkspace(null);
  };

  const handleDelete = async (workspace: Workspace) => {
    if (!user || deletingWorkspaceId) return;

    const confirmed = window.confirm(`Delete "${workspace.factory_name}"? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingWorkspaceId(workspace.id);

    const { error: cameraErr } = await supabase
      .from('cameras')
      .delete()
      .eq('workspace_id', workspace.id);

    if (cameraErr) {
      alert(cameraErr.message);
      setDeletingWorkspaceId(null);
      return;
    }

    const { error: sensorErr } = await supabase
      .from('sensors')
      .delete()
      .eq('workspace_id', workspace.id);

    if (sensorErr) {
      alert(sensorErr.message);
      setDeletingWorkspaceId(null);
      return;
    }

    const { error: workspaceErr } = await supabase
      .from('workspaces')
      .delete()
      .eq('id', workspace.id)
      .eq('user_id', user.id);

    if (workspaceErr) {
      alert(workspaceErr.message);
      setDeletingWorkspaceId(null);
      return;
    }

    setWorkspaces((prev) => prev.filter((ws) => ws.id !== workspace.id));
    if (editingWorkspace?.id === workspace.id) {
      setEditingWorkspace(null);
    }
    setDeletingWorkspaceId(null);
  };

  const handleStartMonitoring = async () => {
    setStartingMonitor(true);
    setMonitorMessage(null);
    try {
      const result = await startDetector();
      setMonitorMessage(result.message || 'Monitoring started.');
    } catch (err) {
      setMonitorMessage(err instanceof Error ? err.message : 'Unable to start monitoring.');
    } finally {
      setStartingMonitor(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workspaces</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your factory monitoring workspaces</p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:scale-105"
        >
          <Plus className="h-4 w-4" /> New Workspace
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200">
            <Building2 className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="mt-5 text-lg font-semibold text-slate-700">No workspaces uploaded yet</h3>
          <p className="mt-1 text-sm text-slate-500">Click "New Workspace" to create your first monitoring workspace</p>
          <button
            onClick={() => setShowNew(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:scale-105"
          >
            <Plus className="h-5 w-5" /> Add New Workspace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws) => (
            <div key={ws.id} className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-xl">
              <div className="relative h-44 overflow-hidden">
                <div className="absolute right-3 top-3 z-10 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingWorkspace(ws)}
                    className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-white hover:text-blue-700"
                    aria-label={`Edit ${ws.factory_name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ws)}
                    disabled={deletingWorkspaceId === ws.id}
                    className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-70"
                    aria-label={`Delete ${ws.factory_name}`}
                  >
                    {deletingWorkspaceId === ws.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </button>
                </div>
                {ws.image_url || ws.blueprint_image_url ? (
                  <img src={ws.image_url ?? ws.blueprint_image_url ?? ''} alt={ws.factory_name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                    <Building2 className="h-12 w-12 text-slate-300" />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4">
                  <h3 className="font-bold text-white">{ws.factory_name}</h3>
                  <p className="flex items-center gap-1 text-xs text-slate-200">
                    <MapPin className="h-3 w-3" /> {ws.factory_address ?? 'N/A'}
                  </p>
                </div>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-500" />
                    <span className="text-slate-600">Employees: <b className="text-slate-900">{ws.employees_working_today ?? 0}/{ws.num_employees}</b></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Camera className="h-4 w-4 text-cyan-500" />
                    <span className="text-slate-600">Cameras: <b className="text-slate-900">{ws.cameras_working}</b></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-violet-500" />
                    <span className="text-slate-600">Sensors: <b className="text-slate-900">{ws.sensors_working}</b></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    <span className="text-slate-600">Area: <b className="text-slate-900">{ws.factory_area ?? 'N/A'}</b></span>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">Red: {ws.red_zones}</span>
                  <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-medium text-orange-700">Orange: {ws.orange_zones}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700">Yellow: {ws.yellow_zones}</span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">Green: {ws.green_zones}</span>
                </div>
                <div className="mt-5 overflow-hidden rounded-xl border border-cyan-100 bg-cyan-50">
                  <div className="flex items-center justify-between border-b border-cyan-100 px-3 py-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-cyan-800">Factory blueprint</span>
                    {ws.blueprint_image_url && <button type="button" onClick={() => { setBlueprintWorkspace(ws); setMonitorMessage(null); }} className="text-xs font-semibold text-cyan-700 hover:text-cyan-950">Open live map</button>}
                  </div>
                  {ws.blueprint_image_url ? (
                    <button type="button" onClick={() => { setBlueprintWorkspace(ws); setMonitorMessage(null); }} className="block h-36 w-full bg-white p-2" aria-label={`Open ${ws.factory_name} blueprint`}>
                      <img src={ws.blueprint_image_url} alt={`${ws.factory_name} blueprint`} className="h-full w-full object-contain" />
                    </button>
                  ) : (
                    <div className="flex h-24 items-center justify-center px-4 text-center text-xs text-slate-500">No blueprint saved. Edit this workspace and upload a blueprint image.</div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <NewWorkspaceModal open={showNew} onClose={() => setShowNew(false)} onCreated={handleCreated} />
      <EditWorkspaceModal
        workspace={editingWorkspace}
        userId={user?.id}
        onClose={() => setEditingWorkspace(null)}
        onUpdated={handleUpdated}
      />
      <Modal
        open={Boolean(blueprintWorkspace)}
        onClose={() => setBlueprintWorkspace(null)}
        title={blueprintWorkspace ? `${blueprintWorkspace.factory_name} blueprint` : 'Blueprint'}
        subtitle="The hazard map refreshes whenever the detector processes an alert."
        size="xl"
        footer={<div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-600">{monitorMessage}</p><button type="button" onClick={handleStartMonitoring} disabled={startingMonitor} className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{startingMonitor ? 'Starting…' : 'Start camera monitoring'}</button></div>}
      >
        {blueprintWorkspace && <BlueprintViewer blueprintUrl={blueprintWorkspace.blueprint_image_url} mapUpdatedAt={Date.now()} stats={{ red: blueprintWorkspace.red_zones, orange: blueprintWorkspace.orange_zones, yellow: blueprintWorkspace.yellow_zones, green: blueprintWorkspace.green_zones }} />}
      </Modal>
    </div>
  );
}

type EditWorkspaceModalProps = {
  workspace: Workspace | null;
  userId?: string;
  onClose: () => void;
  onUpdated: (workspace: Workspace) => void;
};

type EditWorkspaceForm = {
  factory_name: string;
  num_employees: string;
  factory_area: string;
  zone_of_factory: string;
  nearby_infrastructure: string;
  factory_address: string;
  live_location: string;
  num_cc_cameras: string;
  license_number: string;
  license_image_url: string;
  blueprint_image_url: string;
  image_url: string;
};

type EditableCameraEntry = {
  id?: string;
  camera_name: string;
  camera_number: string;
  location: string;
  cloud_url: string;
};

type EditableSensorEntry = {
  sensor_name: string;
  sensor_type: string;
  location: string;
  data_type: string;
};

const zones = ['Red Zone', 'Orange Zone', 'Yellow Zone', 'Green Zone', 'Mixed'];
const sensorTypes = ['Temperature', 'Humidity', 'Gas', 'Smoke', 'Motion', 'Pressure', 'Vibration', 'Air Quality'];
const dataTypes = ['Count', 'Temperature (°C)', 'Percentage (%)', 'On/Off', 'Level (ppm)', 'Pressure (Pa)'];
const inputClass = 'w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

function EditWorkspaceModal({ workspace, userId, onClose, onUpdated }: EditWorkspaceModalProps) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<EditWorkspaceForm>(() => toEditForm(workspace));
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [blueprintFile, setBlueprintFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [cameras, setCameras] = useState<EditableCameraEntry[]>([]);
  const [sensors, setSensors] = useState<EditableSensorEntry[]>([]);
  const [loadedCameraIds, setLoadedCameraIds] = useState<string[]>([]);
  const [loadedCameraRows, setLoadedCameraRows] = useState(0);
  const [loadedSensorRows, setLoadedSensorRows] = useState(0);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blueprintResult, setBlueprintResult] = useState<BlueprintResult | null>(null);
  const [processingBlueprint, setProcessingBlueprint] = useState(false);

  useEffect(() => {
    setForm(toEditForm(workspace));
    setLicenseFile(null);
    setBlueprintFile(null);
    setImageFile(null);
    setBlueprintResult(null);
    setLoadedCameraIds([]);
    setStep(1);
    setError(null);
  }, [workspace]);

  useEffect(() => {
    if (!workspace) {
      setCameras([]);
      setSensors([]);
      setLoadedCameraIds([]);
      setLoadedCameraRows(0);
      setLoadedSensorRows(0);
      return;
    }

    setLoadingDetails(true);
    (async () => {
      const [cameraResult, sensorResult] = await Promise.all([
        supabase.from('cameras').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: true }),
        supabase.from('sensors').select('*').eq('workspace_id', workspace.id).order('created_at', { ascending: true }),
      ]);

      if (cameraResult.error) {
        setError(cameraResult.error.message);
      } else {
        const cameraRows = ((cameraResult.data as WorkspaceCamera[]) ?? []).map(toEditableCamera);
        setCameras(cameraRows.length > 0 ? cameraRows : createCameraPlaceholders(workspace.cameras_working));
        setLoadedCameraIds(cameraRows.map((camera) => camera.id).filter(Boolean) as string[]);
        setLoadedCameraRows(cameraRows.length);
      }

      if (sensorResult.error) {
        setError(sensorResult.error.message);
      } else {
        const sensorRows = ((sensorResult.data as Sensor[]) ?? []).map(toEditableSensor);
        setSensors(sensorRows);
        setLoadedSensorRows(sensorRows.length);
      }

      setLoadingDetails(false);
    })();
  }, [workspace]);

  const update = (key: keyof EditWorkspaceForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const addCamera = () => setCameras((prev) => [...prev, { camera_name: '', camera_number: '', location: '', cloud_url: '' }]);
  const removeCamera = (index: number) => setCameras((prev) => prev.filter((_, i) => i !== index));
  const updateCamera = (index: number, key: keyof EditableCameraEntry, value: string) => {
    setCameras((prev) => prev.map((camera, i) => (i === index ? { ...camera, [key]: value } : camera)));
  };

  const addSensor = () => setSensors((prev) => [...prev, { sensor_name: '', sensor_type: '', location: '', data_type: '' }]);
  const removeSensor = (index: number) => setSensors((prev) => prev.filter((_, i) => i !== index));
  const updateSensor = (index: number, key: keyof EditableSensorEntry, value: string) => {
    setSensors((prev) => prev.map((sensor, i) => (i === index ? { ...sensor, [key]: value } : sensor)));
  };

  const uploadFile = async (file: File, pathPrefix: string): Promise<string | null> => {
    if (!userId) return null;
    const path = `${userId}/${pathPrefix}-${Date.now()}-${file.name}`;
    const { error: uploadErr } = await supabase.storage.from('workspace-docs').upload(path, file, { upsert: true });
    if (uploadErr) throw new Error(`Could not upload ${file.name}: ${uploadErr.message}`);
    const { data } = supabase.storage.from('workspace-docs').getPublicUrl(path);
    return data.publicUrl;
  };

  const validateStepOne = () => {
    if (!form.factory_name.trim() || !form.num_employees.trim()) {
      setError('Please fill in factory name and number of employees');
      return false;
    }
    setError(null);
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStepOne()) return;
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const handleProcessBlueprint = async () => {
    if (!blueprintFile && !form.blueprint_image_url.trim()) {
      setError('Upload a blueprint image or enter a public blueprint image URL first.');
      return;
    }
    setProcessingBlueprint(true);
    setError(null);
    try {
      const result = blueprintFile ? await processBlueprint(blueprintFile) : await processBlueprintUrl(form.blueprint_image_url.trim());
      setBlueprintResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The blueprint could not be processed.');
    } finally {
      setProcessingBlueprint(false);
    }
  };

  const handleSave = async () => {
    if (!workspace || !userId) return;
    if (!validateStepOne()) return;

    setSaving(true);
    setError(null);

    const savedCameras = cameras.filter((camera) => camera.camera_name.trim());
    const savedSensors = sensors.filter((sensor) => sensor.sensor_name.trim());
    const numCc = parseInt(form.num_cc_cameras) || savedCameras.length;
    const camerasWorking = savedCameras.length || (loadedCameraRows === 0 ? workspace.cameras_working : 0);
    const sensorsWorking = savedSensors.length || (loadedSensorRows === 0 ? workspace.sensors_working : 0);

    let licenseFinalUrl: string | null = form.license_image_url || null;
    let blueprintFinalUrl: string | null = form.blueprint_image_url || null;
    let imageFinalUrl: string | null = form.image_url || null;

    try {
      if (licenseFile) licenseFinalUrl = await uploadFile(licenseFile, 'license');
      if (blueprintFile) blueprintFinalUrl = await uploadFile(blueprintFile, 'blueprint');
      if (imageFile) imageFinalUrl = await uploadFile(imageFile, 'image');
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : 'A workspace file could not be uploaded.');
      return;
    }

    const payload = {
      factory_name: form.factory_name.trim(),
      num_employees: parseInt(form.num_employees) || 0,
      factory_area: form.factory_area || null,
      zone_of_factory: form.zone_of_factory || null,
      nearby_infrastructure: form.nearby_infrastructure || null,
      factory_address: form.factory_address || null,
      live_location: form.live_location || null,
      num_cc_cameras: numCc,
      license_number: form.license_number || null,
      license_image_url: licenseFinalUrl,
      blueprint_image_url: blueprintFinalUrl,
      image_url: imageFinalUrl,
      cameras_working: camerasWorking,
      sensors_working: sensorsWorking,
      summary_report: `Factory "${form.factory_name}" with ${parseInt(form.num_employees) || 0} employees, ${camerasWorking} cameras, and ${sensorsWorking} sensors. Located in ${form.zone_of_factory || 'unspecified'} zone.`,
    };

    const { data, error: updateErr } = await supabase
      .from('workspaces')
      .update(payload)
      .eq('id', workspace.id)
      .eq('user_id', userId)
      .select()
      .single();

    if (updateErr) {
      setSaving(false);
      setError(updateErr.message);
      return;
    }

    const hasCloudUrls = savedCameras.some((camera) => camera.cloud_url.trim());
    const savedCameraIds = new Set(savedCameras.map((camera) => camera.id).filter(Boolean));
    const removedCameraIds = loadedCameraIds.filter((id) => !savedCameraIds.has(id));

    if (savedCameras.length > 0) {
      for (const camera of savedCameras) {
        const cameraRow = {
          camera_name: camera.camera_name,
          camera_number: camera.camera_number || null,
          location: camera.location || null,
          ...(hasCloudUrls ? { cloud_url: camera.cloud_url || null } : {}),
        };

        const cameraResult = camera.id
          ? await supabase.from('cameras').update(cameraRow).eq('id', camera.id).eq('workspace_id', workspace.id)
          : await supabase.from('cameras').insert({ workspace_id: workspace.id, ...cameraRow });

        if (cameraResult.error) {
          if (isMissingCloudUrlError(cameraResult.error.message)) {
            const cameraRowWithoutCloudUrl = {
              camera_name: camera.camera_name,
              camera_number: camera.camera_number || null,
              location: camera.location || null,
            };
            const fallbackResult = camera.id
              ? await supabase.from('cameras').update(cameraRowWithoutCloudUrl).eq('id', camera.id).eq('workspace_id', workspace.id)
              : await supabase.from('cameras').insert({ workspace_id: workspace.id, ...cameraRowWithoutCloudUrl });

            if (!fallbackResult.error) {
              continue;
            }

            setSaving(false);
            setError(fallbackResult.error.message);
            return;
          }

          setSaving(false);
          setError(cameraResult.error.message);
          return;
        }
      }
    }

    for (const cameraId of removedCameraIds) {
      const { error: deleteCameraErr } = await supabase.from('cameras').delete().eq('id', cameraId).eq('workspace_id', workspace.id);
      if (deleteCameraErr) {
        setSaving(false);
        setError(deleteCameraErr.message);
        return;
      }
    }

    const { error: deleteSensorsErr } = await supabase.from('sensors').delete().eq('workspace_id', workspace.id);
    if (deleteSensorsErr) {
      setSaving(false);
      setError(deleteSensorsErr.message);
      return;
    }

    if (savedSensors.length > 0) {
      const { error: insertSensorsErr } = await supabase.from('sensors').insert(
        savedSensors.map((sensor) => ({
          workspace_id: workspace.id,
          sensor_name: sensor.sensor_name,
          sensor_type: sensor.sensor_type || null,
          location: sensor.location || null,
          data_type: sensor.data_type || null,
        }))
      );

      if (insertSensorsErr) {
        setSaving(false);
        setError(insertSensorsErr.message);
        return;
      }
    }

    if (blueprintResult) {
      const detectorCameras = savedCameras
        .filter((camera) => camera.location.trim() && camera.cloud_url.trim())
        .map((camera) => ({ camera_name: camera.camera_name, location: camera.location, cloud_url: camera.cloud_url }));
      if (detectorCameras.length > 0) await syncCameras(detectorCameras);
    }

    setSaving(false);
    onUpdated(data as Workspace);
  };

  const stepLabels = ['Factory Details', 'Cameras', 'Sensors'];

  return (
    <Modal
      open={Boolean(workspace)}
      onClose={onClose}
      title="Edit Workspace"
      subtitle={`Step ${step} of 3 - ${stepLabels[step - 1]}`}
      size="lg"
      footer={
        <div className="flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => prev - 1)}
              className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={loadingDetails}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-lg transition hover:scale-105 disabled:opacity-60"
            >
              Next <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loadingDetails}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-600 px-5 py-2 text-sm font-semibold text-white shadow-lg transition hover:scale-105 disabled:opacity-60"
            >
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><Save className="h-4 w-4" /> Save Changes</>}
            </button>
          )}
        </div>
      }
    >
      <div className="mb-6 flex items-center justify-center gap-2">
        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${
              step >= item ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-400'
            }`}>
              {step > item ? <Check className="h-4 w-4" /> : item}
            </div>
            {item < 3 && <div className={`h-0.5 w-12 ${step > item ? 'bg-blue-600' : 'bg-slate-200'}`} />}
          </div>
        ))}
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {loadingDetails && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading workspace details...
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Factory Name *">
              <input required value={form.factory_name} onChange={(e) => update('factory_name', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Number of Employees *">
              <input type="number" required min="0" value={form.num_employees} onChange={(e) => update('num_employees', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Factory Area">
              <input value={form.factory_area} onChange={(e) => update('factory_area', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Zone of Factory">
              <select value={form.zone_of_factory} onChange={(e) => update('zone_of_factory', e.target.value)} className={inputClass}>
                <option value="">Select zone</option>
                {zones.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Nearby Infrastructure">
            <input value={form.nearby_infrastructure} onChange={(e) => update('nearby_infrastructure', e.target.value)} className={inputClass} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Factory Address">
              <input value={form.factory_address} onChange={(e) => update('factory_address', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Live Location">
              <input value={form.live_location} onChange={(e) => update('live_location', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <Field label="Number of CC Cameras">
            <input type="number" min="0" value={form.num_cc_cameras} onChange={(e) => update('num_cc_cameras', e.target.value)} className={inputClass} />
          </Field>

          <Field label="License Number">
            <input value={form.license_number} onChange={(e) => update('license_number', e.target.value)} className={inputClass} />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FileUpload
              label="License"
              file={licenseFile}
              url={form.license_image_url}
              onChange={setLicenseFile}
              onUrlChange={(value) => update('license_image_url', value)}
            />
            <FileUpload
              label="Blueprint"
              file={blueprintFile}
              url={form.blueprint_image_url}
              onChange={setBlueprintFile}
              onUrlChange={(value) => update('blueprint_image_url', value)}
            />
            <FileUpload
              label="Factory Image"
              file={imageFile}
              url={form.image_url}
              onChange={setImageFile}
              onUrlChange={(value) => update('image_url', value)}
            />
          </div>

          <div className="rounded-xl border border-cyan-100 bg-cyan-50 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="font-semibold text-cyan-950">Detected rooms for cameras</p><p className="text-sm text-cyan-800">Process an uploaded image or public blueprint URL to select rooms for every camera.</p></div>
              <button type="button" onClick={handleProcessBlueprint} disabled={(!blueprintFile && !form.blueprint_image_url.trim()) || processingBlueprint} className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{processingBlueprint ? 'Processing…' : 'Process blueprint'}</button>
            </div>
            {blueprintResult && <p className="mt-2 text-sm text-cyan-800">{Object.keys(blueprintResult.rooms).length} rooms are ready to assign.</p>}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900">Camera Configuration</h3>
              <p className="text-sm text-slate-500">Edit cameras installed in your factory</p>
            </div>
            <button
              type="button"
              onClick={addCamera}
              className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <Plus className="h-4 w-4" /> Add Camera
            </button>
          </div>

          <div className="mb-4 rounded-xl bg-cyan-50 p-3 text-center">
            <span className="text-sm text-cyan-700">Camera Count: </span>
            <span className="text-lg font-bold text-cyan-900">{cameras.length || (loadedCameraRows === 0 ? workspace?.cameras_working ?? 0 : 0)}</span>
          </div>

          {!blueprintResult && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Process the blueprint in Factory Details to choose from its detected rooms.</div>}

          {cameras.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center">
              <Camera className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">No cameras added yet. Click "Add Camera" to start.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cameras.map((camera, index) => (
                <div key={index} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Camera className="h-4 w-4 text-cyan-600" /> Camera #{index + 1}
                    </span>
                    <button type="button" onClick={() => removeCamera(index)} className="text-slate-400 transition hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input value={camera.camera_name} onChange={(e) => updateCamera(index, 'camera_name', e.target.value)} placeholder="Camera name" className={inputClass} />
                    <input value={camera.camera_number} onChange={(e) => updateCamera(index, 'camera_number', e.target.value)} placeholder="Camera #" className={inputClass} />
                    {blueprintResult && Object.keys(blueprintResult.rooms).length > 0 ? (
                      <select value={camera.location} onChange={(e) => updateCamera(index, 'location', e.target.value)} className={inputClass}>
                        <option value="">Assign detected room</option>
                        {Object.keys(blueprintResult.rooms).map((room) => <option key={room} value={room}>{room}</option>)}
                      </select>
                    ) : <input value={camera.location} onChange={(e) => updateCamera(index, 'location', e.target.value)} placeholder="Room location" className={inputClass} />}
                    <input type="url" value={camera.cloud_url} onChange={(e) => updateCamera(index, 'cloud_url', e.target.value)} placeholder="Camera stream link (RTSP, HTTP, YouTube)" className={inputClass} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900">Sensor Configuration</h3>
              <p className="text-sm text-slate-500">Edit sensors monitoring your factory</p>
            </div>
            <button
              type="button"
              onClick={addSensor}
              className="flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
            >
              <Plus className="h-4 w-4" /> Add Sensor
            </button>
          </div>

          {sensors.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center">
              <Cpu className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">No sensors added yet. Click "Add Sensor" to start.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sensors.map((sensor, index) => (
                <div key={index} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Cpu className="h-4 w-4 text-violet-600" /> Sensor #{index + 1}
                    </span>
                    <button type="button" onClick={() => removeSensor(index)} className="text-slate-400 transition hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input value={sensor.sensor_name} onChange={(e) => updateSensor(index, 'sensor_name', e.target.value)} placeholder="Sensor name" className={inputClass} />
                    <select value={sensor.sensor_type} onChange={(e) => updateSensor(index, 'sensor_type', e.target.value)} className={inputClass}>
                      <option value="">Select type</option>
                      {sensorTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                    <input value={sensor.location} onChange={(e) => updateSensor(index, 'location', e.target.value)} placeholder="Location" className={inputClass} />
                    <select value={sensor.data_type} onChange={(e) => updateSensor(index, 'data_type', e.target.value)} className={inputClass}>
                      <option value="">Data type</option>
                      {dataTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      {children}
    </div>
  );
}

function isMissingCloudUrlError(message: string) {
  return message.includes('cloud_url') && message.includes('schema cache');
}

function FileUpload({
  label,
  file,
  url,
  onChange,
  onUrlChange,
}: {
  label: string;
  file: File | null;
  url: string;
  onChange: (file: File | null) => void;
  onUrlChange: (url: string) => void;
}) {
  const [mode, setMode] = useState<'file' | 'url'>(url ? 'url' : 'file');

  useEffect(() => {
    setMode(url ? 'url' : 'file');
  }, [url]);

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>

      <div className="mb-2 flex rounded-lg border border-slate-300 p-1">
        <button
          type="button"
          onClick={() => setMode('file')}
          className={`flex-1 rounded-md px-2 py-2 text-xs font-medium ${
            mode === 'file' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Upload File
        </button>
        <button
          type="button"
          onClick={() => setMode('url')}
          className={`flex-1 rounded-md px-2 py-2 text-xs font-medium ${
            mode === 'url' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Enter URL
        </button>
      </div>

      {mode === 'file' && (
        <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 p-4 transition hover:border-blue-500 hover:bg-blue-50">
          <Upload className="h-5 w-5 text-slate-400" />
          <span className="text-xs text-slate-500">{file ? file.name : 'Click to upload'}</span>
          <input
            type="file"
            className="hidden"
            onChange={(event) => {
              onChange(event.target.files?.[0] ?? null);
              onUrlChange('');
            }}
          />
        </label>
      )}

      {mode === 'url' && (
        <div className="rounded-lg border-2 border-dashed border-slate-300 p-3">
          <input
            type="url"
            value={url}
            onChange={(event) => {
              onUrlChange(event.target.value);
              onChange(null);
            }}
            placeholder="https://example.com/file"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      )}
    </div>
  );
}

function toEditForm(workspace: Workspace | null): EditWorkspaceForm {
  return {
    factory_name: workspace?.factory_name ?? '',
    num_employees: String(workspace?.num_employees ?? ''),
    factory_area: workspace?.factory_area ?? '',
    zone_of_factory: workspace?.zone_of_factory ?? '',
    nearby_infrastructure: workspace?.nearby_infrastructure ?? '',
    factory_address: workspace?.factory_address ?? '',
    live_location: workspace?.live_location ?? '',
    num_cc_cameras: String(workspace?.num_cc_cameras ?? ''),
    license_number: workspace?.license_number ?? '',
    license_image_url: workspace?.license_image_url ?? '',
    blueprint_image_url: workspace?.blueprint_image_url ?? '',
    image_url: workspace?.image_url ?? '',
  };
}

function toEditableCamera(camera: WorkspaceCamera): EditableCameraEntry {
  return {
    id: camera.id,
    camera_name: camera.camera_name ?? '',
    camera_number: camera.camera_number ?? '',
    location: camera.location ?? '',
    cloud_url: camera.cloud_url ?? '',
  };
}

function createCameraPlaceholders(count: number): EditableCameraEntry[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => ({
    camera_name: `Camera ${index + 1}`,
    camera_number: String(index + 1),
    location: '',
    cloud_url: '',
  }));
}

function toEditableSensor(sensor: Sensor): EditableSensorEntry {
  return {
    sensor_name: sensor.sensor_name ?? '',
    sensor_type: sensor.sensor_type ?? '',
    location: sensor.location ?? '',
    data_type: sensor.data_type ?? '',
  };
}
