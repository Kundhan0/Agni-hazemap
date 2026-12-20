import { useState } from 'react';
import {
  Building2, Users, MapPin, Camera, Plus, Trash2, ArrowRight, ArrowLeft,
  Cpu, FileText, Upload, Check, Loader2,
} from 'lucide-react';
import Modal from '@/components/Modal';
import SuccessPopup from '@/components/SuccessPopup';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import BlueprintViewer from '@/components/BlueprintViewer';
import { processBlueprint, processBlueprintUrl, syncCameras, type BlueprintResult } from '@/lib/zoneDetector';

type NewWorkspaceModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
};

type CameraEntry = { camera_name: string; camera_number: string; location: string; cloud_url: string };
type SensorEntry = { sensor_name: string; sensor_type: string; location: string; data_type: string };

type Step1Form = {
  factory_name: string;
  num_employees: string;
  factory_area: string;
  zone_of_factory: string;
  nearby_infrastructure: string;
  factory_address: string;
  live_location: string;
  num_cc_cameras: string;
  license_number: string;
};

const zones = ['Red Zone', 'Orange Zone', 'Yellow Zone', 'Green Zone', 'Mixed'];
const sensorTypes = ['Temperature', 'Humidity', 'Gas', 'Smoke', 'Motion', 'Pressure', 'Vibration', 'Air Quality'];
const dataTypes = ['Count', 'Temperature (°C)', 'Percentage (%)', 'On/Off', 'Level (ppm)', 'Pressure (Pa)'];

export default function NewWorkspaceModal({ open, onClose, onCreated }: NewWorkspaceModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Step1Form>({
    factory_name: '', num_employees: '', factory_area: '', zone_of_factory: '',
    nearby_infrastructure: '', factory_address: '', live_location: '',
    num_cc_cameras: '', license_number: '',
  });
 const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [blueprintFile, setBlueprintFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [licenseUrl, setLicenseUrl] = useState('');
  const [blueprintUrl, setBlueprintUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [cameras, setCameras] = useState<CameraEntry[]>([]);
  const [sensors, setSensors] = useState<SensorEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [blueprintResult, setBlueprintResult] = useState<BlueprintResult | null>(null);
  const [processingBlueprint, setProcessingBlueprint] = useState(false);

  const update = (key: keyof Step1Form, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const addCamera = () => setCameras((p) => [...p, { camera_name: '', camera_number: '', location: '', cloud_url: '' }]);
  const removeCamera = (i: number) => setCameras((p) => p.filter((_, idx) => idx !== i));
  const updateCamera = (i: number, key: keyof CameraEntry, value: string) =>
    setCameras((p) => p.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)));

  const addSensor = () => setSensors((p) => [...p, { sensor_name: '', sensor_type: '', location: '', data_type: '' }]);
  const removeSensor = (i: number) => setSensors((p) => p.filter((_, idx) => idx !== i));
  const updateSensor = (i: number, key: keyof SensorEntry, value: string) =>
    setSensors((p) => p.map((s, idx) => (idx === i ? { ...s, [key]: value } : s)));

  const uploadFile = async (file: File, bucket: string, path: string): Promise<string | null> => {
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    if (upErr) throw new Error(`Could not upload ${file.name}: ${upErr.message}`);
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  };

  const handleNext = (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!form.factory_name || !form.num_employees) {
        setError('Please fill in factory name and number of employees');
        return;
      }
      setError(null);
      setStep(2);
      return;
    }

    if (step === 2) {
      setError(null);
      setStep(3);
    }
  };

  const handleProcessBlueprint = async () => {
    if (!blueprintFile && !blueprintUrl.trim()) {
      setError('Upload a blueprint image or enter a public blueprint image URL first.');
      return;
    }
    setProcessingBlueprint(true);
    setError(null);
    try {
      const result = blueprintFile ? await processBlueprint(blueprintFile) : await processBlueprintUrl(blueprintUrl.trim());
      setBlueprintResult(result);
      if (result.rooms && Object.keys(result.rooms).length) {
        setCameras((current) => current.map((camera) => camera.location ? camera : { ...camera, location: Object.keys(result.rooms)[0] }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The blueprint could not be processed.');
    } finally {
      setProcessingBlueprint(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!user) return;
    setError(null);
    setLoading(true);

   let licenseFinalUrl: string | null = licenseUrl || null;
   let blueprintFinalUrl: string | null = blueprintUrl || null;
   let imageFinalUrl: string | null = imageUrl || null;

    try {
      if (licenseFile) {
        licenseFinalUrl = await uploadFile(
          licenseFile,
          'workspace-docs',
          `${user.id}/license-${Date.now()}-${licenseFile.name}`
        );
      }

      if (blueprintFile) {
        blueprintFinalUrl = await uploadFile(
          blueprintFile,
          'workspace-docs',
          `${user.id}/blueprint-${Date.now()}-${blueprintFile.name}`
        );
      }

      if (imageFile) {
        imageFinalUrl = await uploadFile(
          imageFile,
          'workspace-docs',
          `${user.id}/image-${Date.now()}-${imageFile.name}`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'A workspace file could not be uploaded.');
      setLoading(false);
      return;
    }

    const camerasWorking = cameras.filter((c) => c.camera_name.trim()).length;
    const sensorsWorking = sensors.filter((s) => s.sensor_name.trim()).length;
    const numCc = parseInt(form.num_cc_cameras) || camerasWorking;

    const { data: wsData, error: wsErr } = await supabase.from('workspaces').insert({
      user_id: user.id,
      factory_name: form.factory_name,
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
      red_zones: blueprintResult?.statistics.red ?? 0,
      orange_zones: blueprintResult?.statistics.orange ?? 0,
      yellow_zones: blueprintResult?.statistics.yellow ?? 0,
      green_zones: blueprintResult?.statistics.green ?? 0,
      summary_report: `Factory "${form.factory_name}" with ${parseInt(form.num_employees) || 0} employees, ${camerasWorking} cameras, and ${sensorsWorking} sensors. Located in ${form.zone_of_factory || 'unspecified'} zone.`,
    }).select().single();

    if (wsErr) {
      setError(wsErr.message);
      setLoading(false);
      return;
    }

    const wsId = wsData.id;

    const savedCameras = cameras.filter((c) => c.camera_name.trim());
    if (savedCameras.length > 0) {
      const cameraRows = savedCameras.map((c) => ({
          workspace_id: wsId,
          camera_name: c.camera_name,
          camera_number: c.camera_number || null,
          location: c.location || null,
          cloud_url: c.cloud_url || null,
      }));

      const { error: cameraErr } = await supabase.from('cameras').insert(cameraRows);

      if (cameraErr) {
        if (!isMissingCloudUrlError(cameraErr.message)) {
          setError(cameraErr.message);
          setLoading(false);
          return;
        }

        const { error: fallbackCameraErr } = await supabase.from('cameras').insert(
          cameraRows.map(({ workspace_id, camera_name, camera_number, location }) => ({
            workspace_id,
            camera_name,
            camera_number,
            location,
          }))
        );

        if (fallbackCameraErr) {
          setError(fallbackCameraErr.message);
          setLoading(false);
          return;
        }
      }
    }

    if (sensors.filter((s) => s.sensor_name.trim()).length > 0) {
      await supabase.from('sensors').insert(
        sensors.filter((s) => s.sensor_name.trim()).map((s) => ({
          workspace_id: wsId,
          sensor_name: s.sensor_name,
          sensor_type: s.sensor_type || null,
          location: s.location || null,
          data_type: s.data_type || null,
        }))
      );
    }

    if (blueprintResult) {
      const detectorCameras = savedCameras
        .filter((camera) => camera.location.trim() && camera.cloud_url.trim())
        .map((camera) => ({ camera_name: camera.camera_name, location: camera.location, cloud_url: camera.cloud_url }));
      if (detectorCameras.length > 0) {
        await syncCameras(detectorCameras);
      }
    }

    setLoading(false);
    setSuccess(true);
  };

  const handleSuccessDismiss = () => {
    setSuccess(false);
    resetForm();
    onCreated();
  };

  const resetForm = () => {
    setStep(1);
    setForm({
      factory_name: '', num_employees: '', factory_area: '', zone_of_factory: '',
      nearby_infrastructure: '', factory_address: '', live_location: '',
      num_cc_cameras: '', license_number: '',
    });
    setLicenseFile(null);
    setBlueprintFile(null);
    setImageFile(null);
    setLicenseUrl('');
    setBlueprintUrl('');
    setImageUrl('');
    setCameras([]);
    setSensors([]);
    setBlueprintResult(null);
    setError(null);
  };

  const inputClass = 'w-full rounded-lg border border-slate-300 py-2.5 px-4 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

  const stepIndicator = (
    <div className="mb-6 flex items-center justify-center gap-2">
      {[1, 2, 3].map((s) => (
        <div key={s} className="flex items-center gap-2">
          <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${
            step >= s ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-400'
          }`}>
            {step > s ? <Check className="h-4 w-4" /> : s}
          </div>
          {s < 3 && <div className={`h-0.5 w-12 ${step > s ? 'bg-blue-600' : 'bg-slate-200'}`} />}
        </div>
      ))}
    </div>
  );

  const stepLabels = ['Factory Details', 'Cameras', 'Sensors'];

  return (
    <>
      <Modal
        open={open && !success}
        onClose={() => { resetForm(); onClose(); }}
        title="Create New Workspace"
        subtitle={`Step ${step} of 3 — ${stepLabels[step - 1]}`}
        size="lg"
        footer={
          <div className="flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            ) : <span />}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                form={step === 1 ? 'step1-form' : undefined}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-105"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-105 disabled:opacity-60"
              >
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><Check className="h-4 w-4" /> Create workspace</>}
              </button>
            )}
          </div>
        }
      >
        {stepIndicator}

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        {/* Step 1: Factory Details */}
        {step === 1 && (
          <form id="step1-form" onSubmit={handleNext} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Factory Name *">
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input required value={form.factory_name} onChange={(e) => update('factory_name', e.target.value)} placeholder="Acme Factory" className={`${inputClass} pl-10`} />
                </div>
              </Field>
              <Field label="Number of Employees *">
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="number" required min="0" value={form.num_employees} onChange={(e) => update('num_employees', e.target.value)} placeholder="150" className={`${inputClass} pl-10`} />
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Factory Area">
                <input value={form.factory_area} onChange={(e) => update('factory_area', e.target.value)} placeholder="5000 sq ft" className={inputClass} />
              </Field>
              <Field label="Zone of Factory">
                <select value={form.zone_of_factory} onChange={(e) => update('zone_of_factory', e.target.value)} className={inputClass}>
                  <option value="">Select zone</option>
                  {zones.map((z) => <option key={z} value={z}>{z}</option>)}
                </select>
              </Field>
            </div>

            <Field label="Nearby Infrastructure (schools, hospitals, malls, etc.)">
              <input value={form.nearby_infrastructure} onChange={(e) => update('nearby_infrastructure', e.target.value)} placeholder="School, Hospital, Mall" className={inputClass} />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Factory Address">
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input value={form.factory_address} onChange={(e) => update('factory_address', e.target.value)} placeholder="123 Industrial Park" className={`${inputClass} pl-10`} />
                </div>
              </Field>
              <Field label="Live Location (coordinates or URL)">
                <input value={form.live_location} onChange={(e) => update('live_location', e.target.value)} placeholder="12.97, 77.59" className={inputClass} />
              </Field>
            </div>

            <Field label="Number of CC Cameras">
              <input type="number" min="0" value={form.num_cc_cameras} onChange={(e) => update('num_cc_cameras', e.target.value)} placeholder="20" className={inputClass} />
            </Field>

            <Field label="License Number">
              <div className="relative">
                <FileText className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={form.license_number} onChange={(e) => update('license_number', e.target.value)} placeholder="LIC-2024-001" className={`${inputClass} pl-10`} />
              </div>
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FileUpload
                label="License"
                file={licenseFile}
                url={licenseUrl}
                onChange={setLicenseFile}
                onUrlChange={setLicenseUrl}
              />

              <FileUpload
                label="Blueprint"
                file={blueprintFile}
                url={blueprintUrl}
                onChange={setBlueprintFile}
                onUrlChange={setBlueprintUrl}
              />

              <FileUpload
                label="Factory Image"
                file={imageFile}
                url={imageUrl}
                onChange={setImageFile}
                onUrlChange={setImageUrl}
              />
            </div>

            <div className="rounded-xl border border-cyan-100 bg-cyan-50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-semibold text-cyan-950">Factory zone detection</p><p className="text-sm text-cyan-800">Process the blueprint to discover rooms before assigning cameras.</p></div>
                <button type="button" onClick={handleProcessBlueprint} disabled={processingBlueprint || (!blueprintFile && !blueprintUrl.trim())} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60">
                  {processingBlueprint ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</> : 'Process blueprint'}
                </button>
              </div>
              {!blueprintFile && !blueprintUrl && <p className="mt-2 text-xs text-cyan-700">Choose an image file or enter a public direct PNG/JPG URL to run detection.</p>}
              {blueprintResult && <div className="mt-4"><BlueprintViewer blueprintUrl={blueprintUrl} rooms={blueprintResult.rooms} stats={blueprintResult.statistics} mapUpdatedAt={Date.now()} /></div>}
            </div>
          </form>
        )}

        {/* Step 2: Cameras */}
        {step === 2 && (
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">Camera Configuration</h3>
                <p className="text-sm text-slate-500">Add cameras installed in your factory</p>
              </div>
              <button
                onClick={addCamera}
                className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
              >
                <Plus className="h-4 w-4" /> Add Camera
              </button>
            </div>

            <div className="mb-4 rounded-xl bg-cyan-50 p-3 text-center">
              <span className="text-sm text-cyan-700">Camera Count: </span>
              <span className="text-lg font-bold text-cyan-900">{cameras.length}</span>
            </div>

            {!blueprintResult && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Go back to Factory Details and select <b>Process blueprint</b> to load the available rooms for camera assignment.
              </div>
            )}

            {cameras.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center">
                <Camera className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">No cameras added yet. Click "Add Camera" to start.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cameras.map((cam, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <Camera className="h-4 w-4 text-cyan-600" /> Camera #{i + 1}
                      </span>
                      <button onClick={() => removeCamera(i)} className="text-slate-400 transition hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input value={cam.camera_name} onChange={(e) => updateCamera(i, 'camera_name', e.target.value)} placeholder="Camera name" className={inputClass} />
                      <input value={cam.camera_number} onChange={(e) => updateCamera(i, 'camera_number', e.target.value)} placeholder="Camera #" className={inputClass} />
                      {blueprintResult && Object.keys(blueprintResult.rooms).length > 0 ? (
                        <select value={cam.location} onChange={(e) => updateCamera(i, 'location', e.target.value)} className={inputClass}>
                          <option value="">Assign detected room</option>
                          {Object.keys(blueprintResult.rooms).map((room) => <option key={room} value={room}>{room}</option>)}
                        </select>
                      ) : <input value={cam.location} onChange={(e) => updateCamera(i, 'location', e.target.value)} placeholder="Location in factory" className={inputClass} />}
                      <input type="url" value={cam.cloud_url} onChange={(e) => updateCamera(i, 'cloud_url', e.target.value)} placeholder="Camera stream link (RTSP, HTTP, YouTube)" className={inputClass} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Sensors */}
        {step === 3 && (
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">Sensor Configuration</h3>
                <p className="text-sm text-slate-500">Add sensors monitoring your factory</p>
              </div>
              <button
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
                {sensors.map((sensor, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <Cpu className="h-4 w-4 text-violet-600" /> Sensor #{i + 1}
                      </span>
                      <button onClick={() => removeSensor(i)} className="text-slate-400 transition hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input value={sensor.sensor_name} onChange={(e) => updateSensor(i, 'sensor_name', e.target.value)} placeholder="Sensor name" className={inputClass} />
                      <select value={sensor.sensor_type} onChange={(e) => updateSensor(i, 'sensor_type', e.target.value)} className={inputClass}>
                        <option value="">Select type</option>
                        {sensorTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <input value={sensor.location} onChange={(e) => updateSensor(i, 'location', e.target.value)} placeholder="Location" className={inputClass} />
                      <select value={sensor.data_type} onChange={(e) => updateSensor(i, 'data_type', e.target.value)} className={inputClass}>
                        <option value="">Data type</option>
                        {dataTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <SuccessPopup
        open={success}
        message="Workspace creation completed successfully! Your factory is now being monitored."
        onDismiss={handleSuccessDismiss}
      />
    </>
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
  onChange: (f: File | null) => void;
  onUrlChange: (url: string) => void;
}) {
  const [mode, setMode] = useState<'file' | 'url'>('file');

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>

      {/* File / URL choice */}
      <div className="mb-2 flex rounded-lg border border-slate-300 p-1">
        <button
          type="button"
          onClick={() => setMode('file')}
          className={`flex-1 rounded-md px-2 py-2 text-xs font-medium ${
            mode === 'file'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Upload File
        </button>

        <button
          type="button"
          onClick={() => setMode('url')}
          className={`flex-1 rounded-md px-2 py-2 text-xs font-medium ${
            mode === 'url'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Enter URL
        </button>
      </div>

      {/* File option */}
      {mode === 'file' && (
        <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 p-4 transition hover:border-blue-500 hover:bg-blue-50">
          <Upload className="h-5 w-5 text-slate-400" />

          <span className="text-xs text-slate-500">
            {file ? file.name : 'Click to upload'}
          </span>

          <input
            type="file"
            className="hidden"
            onChange={(e) => {
              onChange(e.target.files?.[0] ?? null);
              onUrlChange('');
            }}
          />
        </label>
      )}

      {/* URL option */}
      {mode === 'url' && (
        <div className="rounded-lg border-2 border-dashed border-slate-300 p-3">
          <input
            type="url"
            value={url}
            onChange={(e) => {
              onUrlChange(e.target.value);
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
