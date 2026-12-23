import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Building2, Plus, MapPin, Users, Camera, Cpu, Pencil, Save, Loader2, ArrowLeft, ArrowRight, Check, Trash2, Upload, } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import NewWorkspaceModal from '@/components/NewWorkspaceModal';
import Modal from '@/components/Modal';
import BlueprintViewer from '@/components/BlueprintViewer';
import CameraMonitorPanel from '@/components/CameraMonitorPanel';
import ThingSpeakKeyInput, { isMissingThingSpeakKeyError } from '@/components/ThingSpeakKeyInput';
import { loadLocalThingSpeakConfig, saveLocalThingSpeakConfig } from '@/lib/thingspeakClient';
import { processBlueprint, processBlueprintUrl, saveWorkspaceBlueprint, startDetector, syncCameras } from '@/lib/zoneDetector';
export default function Workspaces({ onNavigate }) {
    const { user } = useAuth();
    const [workspaces, setWorkspaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showNew, setShowNew] = useState(false);
    const [editingWorkspace, setEditingWorkspace] = useState(null);
    const [deletingWorkspaceId, setDeletingWorkspaceId] = useState(null);
    const [blueprintWorkspace, setBlueprintWorkspace] = useState(null);
    const [monitorMessage, setMonitorMessage] = useState(null);
    const [startingMonitor, setStartingMonitor] = useState(false);
    const [monitoringActive, setMonitoringActive] = useState(false);
    const loadWorkspaces = async () => {
        if (!user)
            return;
        const { data } = await supabase
            .from('workspaces')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        setWorkspaces(data ?? []);
        setLoading(false);
    };
    useEffect(() => {
        loadWorkspaces();
    }, [user]);
    const handleCreated = () => {
        setShowNew(false);
        loadWorkspaces();
    };
    const handleUpdated = (workspace) => {
        setWorkspaces((prev) => prev.map((ws) => (ws.id === workspace.id ? workspace : ws)));
        setEditingWorkspace(null);
    };
    const handleDelete = async (workspace) => {
        if (!user || deletingWorkspaceId)
            return;
        const confirmed = window.confirm(`Delete "${workspace.factory_name}"? This cannot be undone.`);
        if (!confirmed)
            return;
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
        if (monitoringActive) {
            setMonitoringActive(false);
            setMonitorMessage('Live camera monitoring paused.');
            return;
        }
        setStartingMonitor(true);
        setMonitorMessage(null);
        setMonitoringActive(true);
        try {
            const result = await startDetector();
            setMonitorMessage(result.message || 'Live dual Vision + Fire monitoring active.');
        }
        catch (err) {
            setMonitorMessage(err instanceof Error ? err.message : 'Unable to reach Vision AI camera registry — Webcam mode is still available.');
        }
        finally {
            setStartingMonitor(false);
        }
    };
    return (_jsxs("div", { className: "mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8", children: [_jsxs("div", { className: "mb-8 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold text-slate-900", children: "Workspaces" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Manage your factory monitoring workspaces" })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { type: "button", onClick: () => onNavigate('home'), className: "hidden text-sm font-medium text-slate-500 transition hover:text-orange-700 sm:block", children: "Home" }), _jsxs("button", { onClick: () => setShowNew(true), className: "flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:scale-105", children: [_jsx(Plus, { className: "h-4 w-4" }), " New Workspace"] })] })] }), loading ? (_jsx("div", { className: "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3", children: [1, 2, 3].map((i) => (_jsx("div", { className: "h-64 animate-pulse rounded-2xl bg-slate-100" }, i))) })) : workspaces.length === 0 ? (_jsxs("div", { className: "rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-16 text-center", children: [_jsx("div", { className: "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200", children: _jsx(Building2, { className: "h-8 w-8 text-slate-400" }) }), _jsx("h3", { className: "mt-5 text-lg font-semibold text-slate-700", children: "No workspaces uploaded yet" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Click \"New Workspace\" to create your first monitoring workspace" }), _jsxs("button", { onClick: () => setShowNew(true), className: "mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:scale-105", children: [_jsx(Plus, { className: "h-5 w-5" }), " Add New Workspace"] })] })) : (_jsx("div", { className: "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3", children: workspaces.map((ws) => (_jsxs("div", { className: "overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-xl", children: [_jsxs("div", { className: "relative h-44 overflow-hidden", children: [_jsxs("div", { className: "absolute right-3 top-3 z-10 flex gap-2", children: [_jsxs("button", { type: "button", onClick: () => setEditingWorkspace(ws), className: "flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-white hover:text-blue-700", "aria-label": `Edit ${ws.factory_name}`, children: [_jsx(Pencil, { className: "h-3.5 w-3.5" }), " Edit"] }), _jsxs("button", { type: "button", onClick: () => handleDelete(ws), disabled: deletingWorkspaceId === ws.id, className: "flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-red-600 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-70", "aria-label": `Delete ${ws.factory_name}`, children: [deletingWorkspaceId === ws.id ? (_jsx(Loader2, { className: "h-3.5 w-3.5 animate-spin" })) : (_jsx(Trash2, { className: "h-3.5 w-3.5" })), "Delete"] })] }), ws.image_url || ws.blueprint_image_url ? (_jsx("img", { src: ws.image_url ?? ws.blueprint_image_url ?? '', alt: ws.factory_name, className: "h-full w-full object-cover" })) : (_jsx("div", { className: "flex h-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200", children: _jsx(Building2, { className: "h-12 w-12 text-slate-300" }) })), _jsxs("div", { className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4", children: [_jsx("h3", { className: "font-bold text-white", children: ws.factory_name }), _jsxs("p", { className: "flex items-center gap-1 text-xs text-slate-200", children: [_jsx(MapPin, { className: "h-3 w-3" }), " ", ws.factory_address ?? 'N/A'] })] })] }), _jsxs("div", { className: "p-5", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4 text-sm", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Users, { className: "h-4 w-4 text-blue-500" }), _jsxs("span", { className: "text-slate-600", children: ["Employees: ", _jsxs("b", { className: "text-slate-900", children: [ws.employees_working_today ?? 0, "/", ws.num_employees] })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Camera, { className: "h-4 w-4 text-cyan-500" }), _jsxs("span", { className: "text-slate-600", children: ["Cameras: ", _jsx("b", { className: "text-slate-900", children: ws.cameras_working })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Cpu, { className: "h-4 w-4 text-violet-500" }), _jsxs("span", { className: "text-slate-600", children: ["Sensors: ", _jsx("b", { className: "text-slate-900", children: ws.sensors_working })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Building2, { className: "h-4 w-4 text-slate-400" }), _jsxs("span", { className: "text-slate-600", children: ["Area: ", _jsx("b", { className: "text-slate-900", children: ws.factory_area ?? 'N/A' })] })] })] }), _jsxs("div", { className: "mt-4 flex gap-2", children: [_jsxs("span", { className: "rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700", children: ["Red: ", ws.red_zones] }), _jsxs("span", { className: "rounded-full bg-orange-100 px-2.5 py-1 text-xs font-medium text-orange-700", children: ["Orange: ", ws.orange_zones] }), _jsxs("span", { className: "rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700", children: ["Yellow: ", ws.yellow_zones] }), _jsxs("span", { className: "rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700", children: ["Green: ", ws.green_zones] })] }), _jsxs("div", { className: "mt-5 overflow-hidden rounded-xl border border-cyan-100 bg-cyan-50", children: [_jsxs("div", { className: "flex items-center justify-between border-b border-cyan-100 px-3 py-2", children: [_jsx("span", { className: "text-xs font-bold uppercase tracking-wide text-cyan-800", children: "Factory blueprint" }), ws.blueprint_image_url && _jsx("button", { type: "button", onClick: () => { setBlueprintWorkspace(ws); setMonitorMessage(null); }, className: "text-xs font-semibold text-cyan-700 hover:text-cyan-950", children: "Open live map" })] }), ws.blueprint_image_url ? (_jsx("button", { type: "button", onClick: () => { setBlueprintWorkspace(ws); setMonitorMessage(null); }, className: "block h-36 w-full bg-white p-2", "aria-label": `Open ${ws.factory_name} blueprint`, children: _jsx("img", { src: ws.blueprint_image_url, alt: `${ws.factory_name} blueprint`, className: "h-full w-full object-contain" }) })) : (_jsx("div", { className: "flex h-24 items-center justify-center px-4 text-center text-xs text-slate-500", children: "No blueprint saved. Edit this workspace and upload a blueprint image." }))] })] })] }, ws.id))) })), _jsx(NewWorkspaceModal, { open: showNew, onClose: () => setShowNew(false), onCreated: handleCreated }), _jsx(EditWorkspaceModal, { workspace: editingWorkspace, userId: user?.id, onClose: () => setEditingWorkspace(null), onUpdated: handleUpdated }), _jsx(Modal, { open: Boolean(blueprintWorkspace), onClose: () => { setMonitoringActive(false); setBlueprintWorkspace(null); }, title: blueprintWorkspace ? `${blueprintWorkspace.factory_name} blueprint` : 'Blueprint', subtitle: "AI-detected room polygons, hazard zones, and live dual Vision + Fire AI camera monitoring.", size: "xl", footer: _jsxs("div", { className: "flex items-center justify-between gap-3", children: [_jsx("p", { className: "text-sm text-slate-600", children: monitorMessage }), _jsx("button", { type: "button", onClick: handleStartMonitoring, disabled: startingMonitor, className: `rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-60 ${monitoringActive ? 'bg-slate-700 hover:bg-slate-800' : 'bg-cyan-600 hover:bg-cyan-700'}`, children: startingMonitor ? 'Starting…' : (monitoringActive ? 'Stop camera monitoring' : 'Start camera monitoring') })] }), children: blueprintWorkspace && _jsxs(_Fragment, { children: [_jsx(CameraMonitorPanel, { active: monitoringActive, onClose: () => setMonitoringActive(false) }), _jsx(BlueprintViewer, { workspaceId: blueprintWorkspace.id, blueprintUrl: blueprintWorkspace.blueprint_image_url, mapUpdatedAt: Date.now(), stats: { red: blueprintWorkspace.red_zones, orange: blueprintWorkspace.orange_zones, yellow: blueprintWorkspace.yellow_zones, green: blueprintWorkspace.green_zones } })] }) })] }));
}
const zones = ['Red Zone', 'Orange Zone', 'Yellow Zone', 'Green Zone', 'Mixed'];
const sensorTypes = ['Temperature', 'Humidity', 'Gas', 'Smoke', 'Motion', 'Pressure', 'Vibration', 'Air Quality'];
const dataTypes = ['Count', 'Temperature (°C)', 'Percentage (%)', 'On/Off', 'Level (ppm)', 'Pressure (Pa)'];
const inputClass = 'w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
function EditWorkspaceModal({ workspace, userId, onClose, onUpdated }) {
    const [step, setStep] = useState(1);
    const [form, setForm] = useState(() => toEditForm(workspace));
    const [licenseFile, setLicenseFile] = useState(null);
    const [blueprintFile, setBlueprintFile] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [cameras, setCameras] = useState([]);
    const [sensors, setSensors] = useState([]);
    const [loadedCameraIds, setLoadedCameraIds] = useState([]);
    const [loadedCameraRows, setLoadedCameraRows] = useState(0);
    const [loadedSensorRows, setLoadedSensorRows] = useState(0);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);
    const [blueprintResult, setBlueprintResult] = useState(null);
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
            }
            else {
                const cameraRows = (cameraResult.data ?? []).map(toEditableCamera);
                setCameras(cameraRows.length > 0 ? cameraRows : createCameraPlaceholders(workspace.cameras_working));
                setLoadedCameraIds(cameraRows.map((camera) => camera.id).filter(Boolean));
                setLoadedCameraRows(cameraRows.length);
            }
            if (sensorResult.error) {
                setError(sensorResult.error.message);
            }
            else {
                const sensorRows = (sensorResult.data ?? []).map((s) => toEditableSensor(s, workspace.id));
                setSensors(sensorRows);
                setLoadedSensorRows(sensorRows.length);
            }
            setLoadingDetails(false);
        })();
    }, [workspace]);
    const update = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };
    const addCamera = () => setCameras((prev) => [...prev, { camera_name: '', camera_number: '', location: '', cloud_url: '' }]);
    const removeCamera = (index) => setCameras((prev) => prev.filter((_, i) => i !== index));
    const updateCamera = (index, key, value) => {
        setCameras((prev) => prev.map((camera, i) => (i === index ? { ...camera, [key]: value } : camera)));
    };
    const addSensor = () => setSensors((prev) => [...prev, { sensor_name: '', sensor_type: '', location: '', data_type: '', thingspeak_channel_id: '', thingspeak_api_key: '' }]);
    const removeSensor = (index) => setSensors((prev) => prev.filter((_, i) => i !== index));
    const updateSensor = (index, key, value) => {
        setSensors((prev) => prev.map((sensor, i) => (i === index ? { ...sensor, [key]: value } : sensor)));
    };
    const uploadFile = async (file, pathPrefix) => {
        if (!userId)
            return null;
        const path = `${userId}/${pathPrefix}-${Date.now()}-${file.name}`;
        const { error: uploadErr } = await supabase.storage.from('workspace-docs').upload(path, file, { upsert: true });
        if (uploadErr)
            throw new Error(`Could not upload ${file.name}: ${uploadErr.message}`);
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
        if (step === 1 && !validateStepOne())
            return;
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
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'The blueprint could not be processed.');
        }
        finally {
            setProcessingBlueprint(false);
        }
    };
    const handleSave = async () => {
        if (!workspace || !userId)
            return;
        if (!validateStepOne())
            return;
        setSaving(true);
        setError(null);
        const savedCameras = cameras.filter((camera) => camera.camera_name.trim());
        const savedSensors = sensors.filter((sensor) => sensor.sensor_name.trim());
        const numCc = parseInt(form.num_cc_cameras) || savedCameras.length;
        const camerasWorking = savedCameras.length || (loadedCameraRows === 0 ? workspace.cameras_working : 0);
        const sensorsWorking = savedSensors.length || (loadedSensorRows === 0 ? workspace.sensors_working : 0);
        let licenseFinalUrl = form.license_image_url || null;
        let blueprintFinalUrl = form.blueprint_image_url || null;
        let imageFinalUrl = form.image_url || null;
        try {
            if (licenseFile)
                licenseFinalUrl = await uploadFile(licenseFile, 'license');
            if (blueprintFile)
                blueprintFinalUrl = await uploadFile(blueprintFile, 'blueprint');
            if (imageFile)
                imageFinalUrl = await uploadFile(imageFile, 'image');
        }
        catch (err) {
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
            savedSensors.forEach((sensor) => saveLocalThingSpeakConfig(workspace.id, sensor.sensor_name, sensor.thingspeak_channel_id, sensor.thingspeak_api_key));
            const sensorRows = savedSensors.map((sensor) => ({
                workspace_id: workspace.id,
                sensor_name: sensor.sensor_name,
                sensor_type: sensor.sensor_type || null,
                location: sensor.location || null,
                data_type: sensor.data_type || null,
                thingspeak_channel_id: (sensor.thingspeak_channel_id || '').trim() || null,
                thingspeak_api_key: (sensor.thingspeak_api_key || '').trim() || null,
            }));
            const { error: insertSensorsErr } = await supabase.from('sensors').insert(sensorRows);
            if (insertSensorsErr) {
                if (!isMissingThingSpeakKeyError(insertSensorsErr.message)) {
                    setSaving(false);
                    setError(insertSensorsErr.message);
                    return;
                }
                const { error: fallbackInsertErr } = await supabase.from('sensors').insert(sensorRows.map(({ workspace_id, sensor_name, sensor_type, location, data_type }) => ({
                    workspace_id,
                    sensor_name,
                    sensor_type,
                    location,
                    data_type,
                })));
                if (fallbackInsertErr) {
                    setSaving(false);
                    setError(fallbackInsertErr.message);
                    return;
                }
            }
        }
        if (blueprintResult) {
            saveWorkspaceBlueprint(workspace.id, blueprintResult);
            const detectorCameras = savedCameras
                .filter((camera) => camera.location.trim() && camera.cloud_url.trim())
                .map((camera) => ({ camera_name: camera.camera_name, location: camera.location, cloud_url: camera.cloud_url }));
            if (detectorCameras.length > 0)
                await syncCameras(detectorCameras);
        }
        setSaving(false);
        onUpdated(data);
    };
    const stepLabels = ['Factory Details', 'Cameras', 'Sensors'];
    return (_jsxs(Modal, { open: Boolean(workspace), onClose: onClose, title: "Edit Workspace", subtitle: `Step ${step} of 3 - ${stepLabels[step - 1]}`, size: "lg", footer: _jsxs("div", { className: "flex items-center justify-between", children: [step > 1 ? (_jsxs("button", { type: "button", onClick: () => setStep((prev) => prev - 1), className: "flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100", children: [_jsx(ArrowLeft, { className: "h-4 w-4" }), " Back"] })) : (_jsx("button", { type: "button", onClick: onClose, className: "rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100", children: "Cancel" })), step < 3 ? (_jsxs("button", { type: "button", onClick: handleNext, disabled: loadingDetails, className: "flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 px-5 py-2 text-sm font-semibold text-white shadow-lg transition hover:scale-105 disabled:opacity-60", children: ["Next ", _jsx(ArrowRight, { className: "h-4 w-4" })] })) : (_jsx("button", { type: "button", onClick: handleSave, disabled: saving || loadingDetails, className: "flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-green-600 px-5 py-2 text-sm font-semibold text-white shadow-lg transition hover:scale-105 disabled:opacity-60", children: saving ? _jsxs(_Fragment, { children: [_jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " Saving..."] }) : _jsxs(_Fragment, { children: [_jsx(Save, { className: "h-4 w-4" }), " Save Changes"] }) }))] }), children: [_jsx("div", { className: "mb-6 flex items-center justify-center gap-2", children: [1, 2, 3].map((item) => (_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("div", { className: `flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${step >= item ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-400'}`, children: step > item ? _jsx(Check, { className: "h-4 w-4" }) : item }), item < 3 && _jsx("div", { className: `h-0.5 w-12 ${step > item ? 'bg-orange-600' : 'bg-slate-200'}` })] }, item))) }), error && _jsx("div", { className: "mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700", children: error }), loadingDetails && (_jsxs("div", { className: "mb-4 flex items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-700", children: [_jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " Loading workspace details..."] })), step === 1 && (_jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsx(Field, { label: "Factory Name *", children: _jsx("input", { required: true, value: form.factory_name, onChange: (e) => update('factory_name', e.target.value), className: inputClass }) }), _jsx(Field, { label: "Number of Employees *", children: _jsx("input", { type: "number", required: true, min: "0", value: form.num_employees, onChange: (e) => update('num_employees', e.target.value), className: inputClass }) })] }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsx(Field, { label: "Factory Area", children: _jsx("input", { value: form.factory_area, onChange: (e) => update('factory_area', e.target.value), className: inputClass }) }), _jsx(Field, { label: "Zone of Factory", children: _jsxs("select", { value: form.zone_of_factory, onChange: (e) => update('zone_of_factory', e.target.value), className: inputClass, children: [_jsx("option", { value: "", children: "Select zone" }), zones.map((zone) => _jsx("option", { value: zone, children: zone }, zone))] }) })] }), _jsx(Field, { label: "Nearby Infrastructure", children: _jsx("input", { value: form.nearby_infrastructure, onChange: (e) => update('nearby_infrastructure', e.target.value), className: inputClass }) }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsx(Field, { label: "Factory Address", children: _jsx("input", { value: form.factory_address, onChange: (e) => update('factory_address', e.target.value), className: inputClass }) }), _jsx(Field, { label: "Live Location", children: _jsx("input", { value: form.live_location, onChange: (e) => update('live_location', e.target.value), className: inputClass }) })] }), _jsx(Field, { label: "Number of CC Cameras", children: _jsx("input", { type: "number", min: "0", value: form.num_cc_cameras, onChange: (e) => update('num_cc_cameras', e.target.value), className: inputClass }) }), _jsx(Field, { label: "License Number", children: _jsx("input", { value: form.license_number, onChange: (e) => update('license_number', e.target.value), className: inputClass }) }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-3", children: [_jsx(FileUpload, { label: "License", file: licenseFile, url: form.license_image_url, onChange: setLicenseFile, onUrlChange: (value) => update('license_image_url', value) }), _jsx(FileUpload, { label: "Blueprint", file: blueprintFile, url: form.blueprint_image_url, onChange: setBlueprintFile, onUrlChange: (value) => update('blueprint_image_url', value) }), _jsx(FileUpload, { label: "Factory Image", file: imageFile, url: form.image_url, onChange: setImageFile, onUrlChange: (value) => update('image_url', value) })] }), _jsxs("div", { className: "rounded-xl border border-cyan-100 bg-cyan-50 p-4", children: [_jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "font-semibold text-cyan-950", children: "Detected rooms for cameras" }), _jsx("p", { className: "text-sm text-cyan-800", children: "Process an uploaded image or public blueprint URL to select rooms for every camera." })] }), _jsx("button", { type: "button", onClick: handleProcessBlueprint, disabled: (!blueprintFile && !form.blueprint_image_url.trim()) || processingBlueprint, className: "rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60", children: processingBlueprint ? 'Processing…' : 'Process blueprint' })] }), blueprintResult && _jsxs("p", { className: "mt-2 text-sm text-cyan-800", children: [Object.keys(blueprintResult.rooms).length, " rooms are ready to assign."] })] })] })), step === 2 && (_jsxs("div", { children: [_jsxs("div", { className: "mb-5 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-semibold text-slate-900", children: "Camera Configuration" }), _jsx("p", { className: "text-sm text-slate-500", children: "Edit cameras installed in your factory" })] }), _jsxs("button", { type: "button", onClick: addCamera, className: "flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add Camera"] })] }), _jsxs("div", { className: "mb-4 rounded-xl bg-cyan-50 p-3 text-center", children: [_jsx("span", { className: "text-sm text-cyan-700", children: "Camera Count: " }), _jsx("span", { className: "text-lg font-bold text-cyan-900", children: cameras.length || (loadedCameraRows === 0 ? workspace?.cameras_working ?? 0 : 0) })] }), !blueprintResult && _jsx("div", { className: "mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800", children: "Process the blueprint in Factory Details to choose from its detected rooms." }), cameras.length === 0 ? (_jsxs("div", { className: "rounded-xl border-2 border-dashed border-slate-200 p-8 text-center", children: [_jsx(Camera, { className: "mx-auto h-10 w-10 text-slate-300" }), _jsx("p", { className: "mt-3 text-sm text-slate-500", children: "No cameras added yet. Click \"Add Camera\" to start." })] })) : (_jsx("div", { className: "space-y-3", children: cameras.map((camera, index) => (_jsxs("div", { className: "rounded-xl border border-slate-200 p-4", children: [_jsxs("div", { className: "mb-3 flex items-center justify-between", children: [_jsxs("span", { className: "flex items-center gap-2 text-sm font-semibold text-slate-700", children: [_jsx(Camera, { className: "h-4 w-4 text-cyan-600" }), " Camera #", index + 1] }), _jsx("button", { type: "button", onClick: () => removeCamera(index), className: "text-slate-400 transition hover:text-red-600", children: _jsx(Trash2, { className: "h-4 w-4" }) })] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4", children: [_jsx("input", { value: camera.camera_name, onChange: (e) => updateCamera(index, 'camera_name', e.target.value), placeholder: "Camera name", className: inputClass }), _jsx("input", { value: camera.camera_number, onChange: (e) => updateCamera(index, 'camera_number', e.target.value), placeholder: "Camera #", className: inputClass }), blueprintResult && Object.keys(blueprintResult.rooms).length > 0 ? (_jsxs("select", { value: camera.location, onChange: (e) => updateCamera(index, 'location', e.target.value), className: inputClass, children: [_jsx("option", { value: "", children: "Assign detected room" }), Object.keys(blueprintResult.rooms).map((room) => _jsx("option", { value: room, children: room }, room))] })) : _jsx("input", { value: camera.location, onChange: (e) => updateCamera(index, 'location', e.target.value), placeholder: "Room location", className: inputClass }), _jsx("input", { type: "url", value: camera.cloud_url, onChange: (e) => updateCamera(index, 'cloud_url', e.target.value), placeholder: "Camera stream link (RTSP, HTTP, YouTube)", className: inputClass })] })] }, index))) }))] })), step === 3 && (_jsxs("div", { children: [_jsxs("div", { className: "mb-5 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-semibold text-slate-900", children: "Sensor Configuration" }), _jsx("p", { className: "text-sm text-slate-500", children: "Edit sensors monitoring your factory" })] }), _jsxs("button", { type: "button", onClick: addSensor, className: "flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100", children: [_jsx(Plus, { className: "h-4 w-4" }), " Add Sensor"] })] }), sensors.length === 0 ? (_jsxs("div", { className: "rounded-xl border-2 border-dashed border-slate-200 p-8 text-center", children: [_jsx(Cpu, { className: "mx-auto h-10 w-10 text-slate-300" }), _jsx("p", { className: "mt-3 text-sm text-slate-500", children: "No sensors added yet. Click \"Add Sensor\" to start." })] })) : (_jsx("div", { className: "space-y-3", children: sensors.map((sensor, index) => (_jsxs("div", { className: "rounded-xl border border-slate-200 p-4", children: [_jsxs("div", { className: "mb-3 flex items-center justify-between", children: [_jsxs("span", { className: "flex items-center gap-2 text-sm font-semibold text-slate-700", children: [_jsx(Cpu, { className: "h-4 w-4 text-violet-600" }), " Sensor #", index + 1] }), _jsx("button", { type: "button", onClick: () => removeSensor(index), className: "text-slate-400 transition hover:text-red-600", children: _jsx(Trash2, { className: "h-4 w-4" }) })] }), _jsxs("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4", children: [_jsx("input", { value: sensor.sensor_name, onChange: (e) => updateSensor(index, 'sensor_name', e.target.value), placeholder: "Sensor name", className: inputClass }), _jsxs("select", { value: sensor.sensor_type, onChange: (e) => updateSensor(index, 'sensor_type', e.target.value), className: inputClass, children: [_jsx("option", { value: "", children: "Select type" }), sensorTypes.map((type) => _jsx("option", { value: type, children: type }, type))] }), _jsx("input", { value: sensor.location, onChange: (e) => updateSensor(index, 'location', e.target.value), placeholder: "Location", className: inputClass }), _jsxs("select", { value: sensor.data_type, onChange: (e) => updateSensor(index, 'data_type', e.target.value), className: inputClass, children: [_jsx("option", { value: "", children: "Data type" }), dataTypes.map((type) => _jsx("option", { value: type, children: type }, type))] })] }), _jsx(ThingSpeakKeyInput, { channelId: sensor.thingspeak_channel_id || '', onChannelIdChange: (val) => updateSensor(index, 'thingspeak_channel_id', val), value: sensor.thingspeak_api_key || '', onChange: (val) => updateSensor(index, 'thingspeak_api_key', val), inputClass: inputClass })] }, index))) }))] }))] }));
}
function Field({ label, children }) {
    return (_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: label }), children] }));
}
function isMissingCloudUrlError(message) {
    return message.includes('cloud_url') && message.includes('schema cache');
}
function FileUpload({ label, file, url, onChange, onUrlChange, }) {
    const [mode, setMode] = useState(url ? 'url' : 'file');
    useEffect(() => {
        setMode(url ? 'url' : 'file');
    }, [url]);
    return (_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: label }), _jsxs("div", { className: "mb-2 flex rounded-lg border border-slate-300 p-1", children: [_jsx("button", { type: "button", onClick: () => setMode('file'), className: `flex-1 rounded-md px-2 py-2 text-xs font-medium ${mode === 'file' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`, children: "Upload File" }), _jsx("button", { type: "button", onClick: () => setMode('url'), className: `flex-1 rounded-md px-2 py-2 text-xs font-medium ${mode === 'url' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`, children: "Enter URL" })] }), mode === 'file' && (_jsxs("label", { className: "flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 p-4 transition hover:border-blue-500 hover:bg-blue-50", children: [_jsx(Upload, { className: "h-5 w-5 text-slate-400" }), _jsx("span", { className: "text-xs text-slate-500", children: file ? file.name : 'Click to upload' }), _jsx("input", { type: "file", className: "hidden", onChange: (event) => {
                            onChange(event.target.files?.[0] ?? null);
                            onUrlChange('');
                        } })] })), mode === 'url' && (_jsx("div", { className: "rounded-lg border-2 border-dashed border-slate-300 p-3", children: _jsx("input", { type: "url", value: url, onChange: (event) => {
                        onUrlChange(event.target.value);
                        onChange(null);
                    }, placeholder: "https://example.com/file", className: "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" }) }))] }));
}
function toEditForm(workspace) {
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
function toEditableCamera(camera) {
    return {
        id: camera.id,
        camera_name: camera.camera_name ?? '',
        camera_number: camera.camera_number ?? '',
        location: camera.location ?? '',
        cloud_url: camera.cloud_url ?? '',
    };
}
function createCameraPlaceholders(count) {
    return Array.from({ length: Math.max(0, count) }, (_, index) => ({
        camera_name: `Camera ${index + 1}`,
        camera_number: String(index + 1),
        location: '',
        cloud_url: '',
    }));
}
function toEditableSensor(sensor, workspaceId) {
    const local = loadLocalThingSpeakConfig(workspaceId, sensor.sensor_name);
    return {
        sensor_name: sensor.sensor_name ?? '',
        sensor_type: sensor.sensor_type ?? '',
        location: sensor.location ?? '',
        data_type: sensor.data_type ?? '',
        thingspeak_channel_id: sensor.thingspeak_channel_id ?? local?.thingspeak_channel_id ?? '',
        thingspeak_api_key: sensor.thingspeak_api_key ?? local?.thingspeak_api_key ?? '',
    };
}
