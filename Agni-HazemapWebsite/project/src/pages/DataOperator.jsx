import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Users, Thermometer, Cpu, TrendingUp, AlertTriangle, CheckCircle2, Gauge, Camera, Wifi, WifiOff, RefreshCw, KeyRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { getFireAssessments, getFireDetections, getVisionCameras } from '@/lib/agniClient';
import { fetchThingSpeakLatest, formatRelativeTime, parseThingSpeakConfig, saveLocalThingSpeakConfig } from '@/lib/thingspeakClient';
import { isMissingThingSpeakKeyError } from '@/components/ThingSpeakKeyInput';

const situations = [
    'Normal Operation',
    'High Temperature Alert',
    'Gas Leak Detected',
    'Emergency Evacuation',
    'Equipment Malfunction',
    'Maintenance Mode',
    'Production Halt',
];

export default function DataOperator({ streamStatus = 'offline', streamHealth = null, streamEvents = [] }) {
    const { user: authUser, session } = useAuth();
    const user = useMemo(() => {
        if (!authUser)
            return null;
        const parentUserId = authUser.app_metadata?.role === 'data_operator'
            ? authUser.app_metadata.parent_user_id
            : null;
        return parentUserId ? { ...authUser, id: parentUserId } : authUser;
    }, [authUser]);

    const [workspaces, setWorkspaces] = useState([]);
    const [selectedWsId, setSelectedWsId] = useState('');
    const [sensors, setSensors] = useState([]);
    const [situation, setSituation] = useState(situations[0]);
    const [outsideTemp, setOutsideTemp] = useState('32');
    const [employeesWorking, setEmployeesWorkingValue] = useState('');
    const [employeeSaveStatus, setEmployeeSaveStatus] = useState('');

    // Live Gateway telemetry (no fabricated Math.random() values)
    const [liveAssessments, setLiveAssessments] = useState([]);
    const [liveDetections, setLiveDetections] = useState([]);
    const [liveCameras, setLiveCameras] = useState([]);
    const [gatewayReachable, setGatewayReachable] = useState(false);

    // Live ThingSpeak sensor feeds
    const [tsReadings, setTsReadings] = useState({}); // { [sensor.id]: { loading, data, error, configState } }
    const [tsRefreshing, setTsRefreshing] = useState(false);
    const [tsTick, setTsTick] = useState(0);
    const [editingSensorId, setEditingSensorId] = useState(null);
    const [draftChannelId, setDraftChannelId] = useState('');
    const [draftApiKey, setDraftApiKey] = useState('');
    const [savingSensorKey, setSavingSensorKey] = useState(false);
    const [sensorKeyStatus, setSensorKeyStatus] = useState('');

    useEffect(() => {
        (async () => {
            if (!user)
                return;
            const { data } = await supabase.from('workspaces').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
            const wsList = data ?? [];
            setWorkspaces(wsList);
            if (wsList.length > 0)
                setSelectedWsId(wsList[0].id);
        })();
    }, [user]);

    useEffect(() => {
        if (!selectedWsId)
            return;
        setEditingSensorId(null);
        setSensorKeyStatus('');
        (async () => {
            const { data } = await supabase.from('sensors').select('*').eq('workspace_id', selectedWsId);
            setSensors(data ?? []);
        })();
    }, [selectedWsId]);

    // Poll ThingSpeak live data for every configured sensor every 15s (free-tier rate limit)
    const pollThingSpeak = useCallback(async (sensorList, wsId) => {
        if (!wsId || sensorList.length === 0) {
            setTsReadings({});
            return;
        }
        setTsRefreshing(true);
        const updates = {};
        await Promise.all(sensorList.map(async (sensor) => {
            const cfg = parseThingSpeakConfig(sensor, wsId);
            if (cfg.state === 'unconfigured') {
                updates[sensor.id] = { configState: 'unconfigured', data: null, error: null };
                return;
            }
            if (cfg.state === 'needs_channel_id') {
                updates[sensor.id] = { configState: 'needs_channel_id', data: null, error: 'Add Channel ID to read live ThingSpeak feed.' };
                return;
            }
            if (cfg.state === 'invalid_channel') {
                updates[sensor.id] = { configState: 'invalid_channel', data: null, error: 'Channel ID must be numeric.' };
                return;
            }
            try {
                const data = await fetchThingSpeakLatest(cfg);
                updates[sensor.id] = { configState: 'ready', data, error: null };
            } catch (err) {
                updates[sensor.id] = {
                    configState: 'error',
                    data: null,
                    error: err instanceof Error ? err.message : 'Failed to fetch ThingSpeak feed.',
                };
            }
        }));
        setTsReadings(updates);
        setTsRefreshing(false);
    }, []);

    useEffect(() => {
        if (!selectedWsId || sensors.length === 0) return;
        pollThingSpeak(sensors, selectedWsId);
        const timer = window.setInterval(() => {
            pollThingSpeak(sensors, selectedWsId);
        }, 15000);
        return () => window.clearInterval(timer);
    }, [selectedWsId, sensors, tsTick, pollThingSpeak]);

    const openThingSpeakEditor = (sensor) => {
        const cfg = parseThingSpeakConfig(sensor, selectedWsId);
        setEditingSensorId(sensor.id);
        setDraftChannelId(cfg.channelId || '');
        setDraftApiKey(cfg.apiKey || '');
        setSensorKeyStatus('');
    };

    const saveSensorThingSpeak = async (sensor) => {
        setSavingSensorKey(true);
        setSensorKeyStatus('');
        const ch = draftChannelId.trim();
        const key = draftApiKey.trim();
        saveLocalThingSpeakConfig(selectedWsId, sensor.sensor_name, ch, key);
        const { error } = await supabase
            .from('sensors')
            .update({
                thingspeak_channel_id: ch || null,
                thingspeak_api_key: key || null,
            })
            .eq('id', sensor.id)
            .eq('workspace_id', selectedWsId);
        if (error && !isMissingThingSpeakKeyError(error.message)) {
            setSensorKeyStatus(error.message);
            setSavingSensorKey(false);
            return;
        }
        setSensors((prev) => prev.map((s) => (s.id === sensor.id ? { ...s, thingspeak_channel_id: ch || null, thingspeak_api_key: key || null } : s)));
        setSavingSensorKey(false);
        setEditingSensorId(null);
        setTsTick((t) => t + 1);
    };

    useEffect(() => {
        let cancelled = false;
        const token = session?.access_token ?? null;
        (async () => {
            try {
                const [aRes, dRes, cRes] = await Promise.all([
                    getFireAssessments({ limit: 20 }, token),
                    getFireDetections({ limit: 15 }, token),
                    getVisionCameras(token),
                ]);
                if (cancelled) return;
                setLiveAssessments(aRes?.assessments ?? []);
                setLiveDetections(dRes?.detections ?? []);
                setLiveCameras(cRes?.cameras ?? []);
                setGatewayReachable(true);
            } catch {
                if (!cancelled) setGatewayReachable(false);
            }
        })();
        return () => { cancelled = true; };
    }, [session?.access_token, streamEvents.length]);

    const selectedWs = workspaces.find((w) => w.id === selectedWsId);
    const maxEmployees = Math.max(0, Number(selectedWs?.num_employees) || 0);
    const setEmployeesWorking = useCallback((value) => {
        if (value === '') {
            setEmployeesWorkingValue('');
            return;
        }
        const parsedValue = Number(value);
        if (!Number.isFinite(parsedValue)) {
            setEmployeesWorkingValue('');
            return;
        }
        const boundedValue = Math.min(Math.max(Math.trunc(parsedValue), 0), maxEmployees);
        setEmployeesWorkingValue(String(boundedValue));
    }, [maxEmployees]);

    useEffect(() => {
        setEmployeesWorking(selectedWs?.employees_working_today?.toString() ?? '');
        setEmployeeSaveStatus('');
    }, [selectedWs?.id, selectedWs?.employees_working_today, setEmployeesWorking]);

    const saveEmployeesWorking = async () => {
        if (!selectedWs)
            return;
        const value = employeesWorking === ''
            ? null
            : Math.min(Math.max(parseInt(employeesWorking, 10) || 0, 0), maxEmployees);
        setEmployeeSaveStatus('Saving...');
        const { error } = await supabase
            .from('workspaces')
            .update({ employees_working_today: value })
            .eq('id', selectedWs.id)
            .eq('user_id', user?.id);
        if (error) {
            setEmployeeSaveStatus(error.message.includes('employees_working_today')
                ? 'Database update needed: add the employees_working_today column in Supabase.'
                : error.message);
            return;
        }
        setWorkspaces((prev) => prev.map((ws) => (ws.id === selectedWs.id ? { ...ws, employees_working_today: value } : ws)));
        setEmployeesWorking(value?.toString() ?? '');
        setEmployeeSaveStatus('Saved');
    };

    // Derive real fire risk status honestly (no random temperature fabrication)
    const latestRisk = liveAssessments[0] ?? null;
    const latestDet = liveDetections[0] ?? null;
    const activeCamerasCount = gatewayReachable && liveCameras.length > 0
        ? liveCameras.filter((c) => c.status === 'online' || c.status === 'connected').length
        : (selectedWs?.cameras_working ?? 0);
    const activeAlertsCount = liveDetections.filter((d) => d.fire_detected || d.smoke_detected || d.thermal_anomaly).length
        + liveAssessments.filter((a) => a.risk_level === 'HIGH').length;

    const parsedOutside = parseFloat(outsideTemp);
    const riskBadgeColor = {
        HIGH: 'bg-red-50 text-red-700 ring-red-200',
        MEDIUM: 'bg-amber-50 text-amber-700 ring-amber-200',
        LOW: 'bg-sky-50 text-sky-700 ring-sky-200',
        MINIMAL: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        UNKNOWN: 'bg-slate-100 text-slate-600 ring-slate-200',
    };

    const getSensorBadge = (sensor) => {
        const ts = tsReadings[sensor.id];
        if (ts?.data?.ok) {
            if (ts.data.fields.length > 0) {
                return { label: 'Live (ThingSpeak)', cls: 'bg-emerald-100 text-emerald-700', ok: true };
            }
            return { label: 'Connected (empty)', cls: 'bg-sky-50 text-sky-700', ok: true };
        }
        if (ts?.configState === 'needs_channel_id' || ts?.configState === 'invalid_channel') {
            return { label: 'Needs Channel ID', cls: 'bg-amber-100 text-amber-800', ok: false };
        }
        if (ts?.configState === 'error') {
            return { label: 'Feed error', cls: 'bg-red-100 text-red-700', ok: false };
        }
        if (!gatewayReachable) {
            return { label: 'No live feed', cls: 'bg-slate-100 text-slate-600', ok: false };
        }
        const match = liveAssessments.find((a) =>
            (sensor.sensor_name && a.sensor_id === sensor.sensor_name)
            || (sensor.location && a.location_id === sensor.location),
        );
        if (!match) {
            return { label: 'Configured', cls: 'bg-sky-50 text-sky-700', ok: true };
        }
        if (match.out_of_distribution_flag || String(match.input_quality).toUpperCase().includes('DEGRADED')) {
            return { label: match.input_quality || 'OOD / Degraded', cls: 'bg-amber-100 text-amber-800', ok: false };
        }
        return { label: `Live (${match.risk_level})`, cls: 'bg-emerald-100 text-emerald-700', ok: true };
    };

    const online = gatewayReachable || streamStatus === 'live' || streamStatus === 'polling';
    const situationColor = {
        'Normal Operation': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        'High Temperature Alert': 'bg-orange-50 text-orange-700 ring-orange-200',
        'Gas Leak Detected': 'bg-red-50 text-red-700 ring-red-200',
        'Emergency Evacuation': 'bg-red-50 text-red-700 ring-red-200',
        'Equipment Malfunction': 'bg-amber-50 text-amber-700 ring-amber-200',
        'Maintenance Mode': 'bg-blue-50 text-blue-700 ring-blue-200',
        'Production Halt': 'bg-slate-100 text-slate-700 ring-slate-300',
    };

    return (_jsxs("div", { className: "mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8", children: [
        _jsxs("div", { className: "mb-8 flex flex-wrap items-start justify-between gap-3", children: [
            _jsxs("div", { children: [
                _jsxs("h1", { className: "flex items-center gap-2 text-2xl font-bold text-slate-900", children: [_jsx(Activity, { className: "h-7 w-7 text-orange-600" }), " Data Operator Dashboard"] }),
                _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Real-time monitoring and sensor data overview" }),
            ] }),
            _jsxs("span", {
                className: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ${online ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`,
                children: [
                    online ? _jsx(Wifi, { className: "h-3.5 w-3.5" }) : _jsx(WifiOff, { className: "h-3.5 w-3.5" }),
                    online ? `Gateway ${streamHealth?.status || 'connected'}` : 'Gateway Offline',
                ],
            }),
        ] }),
        workspaces.length === 0 ? (_jsxs("div", { className: "rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-16 text-center", children: [
            _jsx(Activity, { className: "mx-auto h-12 w-12 text-slate-300" }),
            _jsx("h3", { className: "mt-4 text-lg font-semibold text-slate-700", children: "No workspaces available" }),
            _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Create a workspace first to use the Data Operator dashboard" }),
        ] })) : (_jsxs("div", { className: "space-y-6", children: [
            _jsxs("div", { className: "grid grid-cols-1 gap-6 lg:grid-cols-3", children: [
                _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [
                    _jsx("label", { className: "mb-2 block text-sm font-semibold text-slate-700", children: "Current Situation" }),
                    _jsx("select", { value: situation, onChange: (e) => setSituation(e.target.value), className: "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20", children: situations.map((s) => _jsx("option", { value: s, children: s }, s)) }),
                    _jsxs("div", { className: `mt-3 rounded-lg px-3 py-2 text-sm font-medium ring-1 ${situationColor[situation]}`, children: ["Status: ", situation] }),
                ] }),
                _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [
                    _jsx("label", { className: "mb-2 block text-sm font-semibold text-slate-700", children: "Select Workspace" }),
                    _jsx("select", { value: selectedWsId, onChange: (e) => setSelectedWsId(e.target.value), className: "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20", children: workspaces.map((w) => _jsx("option", { value: w.id, children: w.factory_name }, w.id)) }),
                    selectedWs && (_jsx("div", { className: "mt-3 text-sm text-slate-500", children: _jsxs("p", { children: [selectedWs.factory_area ?? 'Area not specified', " | Zone: ", selectedWs.zone_of_factory ?? 'N/A'] }) })),
                ] }),
                _jsxs("div", { className: "rounded-2xl bg-gradient-to-br from-orange-600 to-amber-500 p-6 text-white shadow-lg shadow-orange-900/10", children: [
                    _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Users, { className: "h-5 w-5" }), _jsx("span", { className: "text-sm font-medium text-blue-100", children: "Employees Working Today" })] }),
                    _jsx("input", { type: "number", min: "0", max: selectedWs?.num_employees ?? undefined, value: employeesWorking, onChange: (e) => { setEmployeesWorking(e.target.value); setEmployeeSaveStatus(''); }, placeholder: "Enter number", className: "mt-3 w-full rounded-lg border border-white/30 bg-white px-4 py-3 text-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-white/50" }),
                    _jsxs("div", { className: "mt-3 flex items-center justify-between gap-3", children: [_jsxs("p", { className: "text-xs text-blue-200", children: ["Total employees: ", selectedWs?.num_employees ?? 0] }), _jsx("button", { type: "button", onClick: saveEmployeesWorking, className: "rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/30", children: "Save" })] }),
                    employeeSaveStatus && (_jsx("p", { className: "mt-2 text-xs text-blue-100", children: employeeSaveStatus })),
                ] }),
            ] }),
            _jsxs("div", { className: "grid grid-cols-1 gap-6 lg:grid-cols-3", children: [
                _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [
                    _jsxs("div", { className: "flex items-center gap-2 text-slate-500", children: [_jsx(Thermometer, { className: "h-5 w-5 text-orange-500" }), _jsx("span", { className: "text-sm font-semibold", children: "Outside Temperature (Manual)" })] }),
                    _jsxs("div", { className: "mt-4 flex items-baseline gap-1", children: [
                        _jsx("input", { type: "number", value: outsideTemp, onChange: (e) => setOutsideTemp(e.target.value), className: "w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-2xl font-bold text-slate-900" }),
                        _jsx("span", { className: "text-lg text-slate-400", children: "\u00B0C" }),
                    ] }),
                ] }),
                _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [
                    _jsxs("div", { className: "flex items-center gap-2 text-slate-500", children: [_jsx(Thermometer, { className: "h-5 w-5 text-red-500" }), _jsx("span", { className: "text-sm font-semibold", children: "Live Fire Risk (PURVA)" })] }),
                    latestRisk
                        ? _jsxs("div", { className: "mt-4", children: [
                            _jsx("span", { className: `inline-flex rounded-full px-3 py-1 text-sm font-bold ring-1 ${riskBadgeColor[latestRisk.risk_level] || riskBadgeColor.UNKNOWN}`, children: latestRisk.risk_level }),
                            _jsxs("p", { className: "mt-1.5 text-xs text-slate-500", children: [latestRisk.location_id, " \u00B7 Advisory (", latestRisk.data_origin, ")"] }),
                        ] })
                        : _jsxs("div", { className: "mt-4", children: [
                            _jsx("p", { className: "text-2xl font-bold text-slate-400", children: "\u2014" }),
                            _jsx("p", { className: "mt-1 text-xs text-slate-500", children: gatewayReachable ? "No sensor assessments yet" : "Gateway offline (no fabricated reading)" }),
                        ] }),
                ] }),
                _jsxs("div", { className: "rounded-2xl bg-emerald-50 p-6 shadow-sm", children: [
                    _jsxs("div", { className: "flex items-center gap-2 text-slate-500", children: [_jsx(Gauge, { className: "h-5 w-5 text-slate-600" }), _jsx("span", { className: "text-sm font-semibold", children: "Latest Camera Check (NETRA)" })] }),
                    latestDet
                        ? _jsxs("div", { className: "mt-4", children: [
                            _jsx("p", { className: "text-lg font-bold text-slate-900", children: latestDet.safety_state.replaceAll('_', ' ') }),
                            _jsxs("p", { className: "mt-1 text-xs text-slate-500", children: [latestDet.camera_id, " \u00B7 Confirmed fire: ", String(latestDet.confirmed_fire)] }),
                        ] })
                        : _jsxs("div", { className: "mt-4", children: [
                            _jsx("p", { className: "text-lg font-bold text-slate-600", children: Number.isFinite(parsedOutside) ? `Ref: ${parsedOutside}\u00B0C` : 'Awaiting feed' }),
                            _jsx("p", { className: "mt-1 text-xs text-slate-500", children: "Advisory only \u2014 human review required" }),
                        ] }),
                ] }),
            ] }),
            _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [
                _jsxs("div", { className: "mb-5 flex flex-wrap items-center justify-between gap-3", children: [
                    _jsxs("div", { children: [
                        _jsxs("h3", { className: "flex items-center gap-2 font-semibold text-slate-900", children: [_jsx(Cpu, { className: "h-5 w-5 text-violet-600" }), " Sensors Overview"] }),
                        _jsxs("p", { className: "text-sm text-slate-500", children: ["Live ThingSpeak readings and configured sensors in ", selectedWs?.factory_name] }),
                    ] }),
                    _jsxs("div", { className: "flex items-center gap-2", children: [
                        sensors.length > 0 && _jsxs("button", {
                            type: "button",
                            onClick: () => setTsTick((t) => t + 1),
                            disabled: tsRefreshing,
                            className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60",
                            children: [_jsx(RefreshCw, { className: `h-3.5 w-3.5 ${tsRefreshing ? 'animate-spin' : ''}` }), " Refresh"],
                        }),
                        _jsxs("div", { className: "rounded-lg bg-violet-50 px-4 py-2", children: [
                            _jsx("span", { className: "text-sm text-violet-600", children: "Configured: " }),
                            _jsx("span", { className: "text-lg font-bold text-violet-900", children: sensors.length }),
                        ] }),
                    ] }),
                ] }),
                sensors.length === 0 ? (_jsxs("div", { className: "rounded-xl border-2 border-dashed border-slate-200 p-8 text-center", children: [
                    _jsx(Cpu, { className: "mx-auto h-10 w-10 text-slate-300" }),
                    _jsx("p", { className: "mt-3 text-sm text-slate-500", children: "No sensors configured for this workspace" }),
                ] })) : (_jsx("div", { className: "overflow-x-auto rounded-xl border border-slate-200", children: _jsxs("table", { className: "w-full text-sm", children: [
                    _jsx("thead", { className: "bg-slate-50", children: _jsxs("tr", { children: [
                        _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Sensor Name" }),
                        _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Type" }),
                        _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Location" }),
                        _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Live Reading" }),
                        _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Status" }),
                        _jsx("th", { className: "px-4 py-3 text-right font-semibold text-slate-600", children: "ThingSpeak" }),
                    ] }) }),
                    _jsx("tbody", { className: "divide-y divide-slate-100", children: sensors.flatMap((sensor) => {
                        const badge = getSensorBadge(sensor);
                        const ts = tsReadings[sensor.id];
                        const cfg = parseThingSpeakConfig(sensor, selectedWsId);
                        const isEditing = editingSensorId === sensor.id;
                        const row = _jsxs("tr", { className: "transition hover:bg-slate-50", children: [
                            _jsx("td", { className: "px-4 py-3 font-medium text-slate-900", children: sensor.sensor_name }),
                            _jsx("td", { className: "px-4 py-3 text-slate-600", children: sensor.sensor_type ?? 'N/A' }),
                            _jsx("td", { className: "px-4 py-3 text-slate-600", children: sensor.location ?? 'N/A' }),
                            _jsx("td", { className: "px-4 py-3", children:
                                ts?.data?.fields?.length > 0
                                    ? _jsxs("div", { className: "space-y-1", children: [
                                        _jsx("div", { className: "flex flex-wrap gap-1.5", children: ts.data.fields.map((f) => _jsxs("span", {
                                            className: "inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200",
                                            children: [_jsxs("span", { className: "font-normal text-emerald-700", children: [f.label, ":"] }), f.value],
                                        }, f.key)) }),
                                        _jsxs("p", { className: "text-[11px] text-slate-400", children: [
                                            ts.data.channelName, " · ", formatRelativeTime(ts.data.updatedAt) || 'just now',
                                        ] }),
                                    ] })
                                    : ts?.error
                                        ? _jsx("span", { className: "text-xs text-amber-700", children: ts.error })
                                        : _jsx("span", { className: "text-xs text-slate-400", children: cfg.state === 'unconfigured' ? 'No API key linked' : 'Awaiting feed…' }),
                            }),
                            _jsx("td", { className: "px-4 py-3", children: _jsxs("span", { className: `inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.cls}`, children: [badge.ok ? _jsx(CheckCircle2, { className: "h-3 w-3" }) : _jsx(AlertTriangle, { className: "h-3 w-3" }), " ", badge.label] }) }),
                            _jsx("td", { className: "px-4 py-3 text-right", children: _jsxs("button", {
                                type: "button",
                                onClick: () => (isEditing ? setEditingSensorId(null) : openThingSpeakEditor(sensor)),
                                className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50",
                                children: [_jsx(KeyRound, { className: "h-3 w-3" }), isEditing ? 'Close' : (cfg.state === 'unconfigured' ? 'Connect' : 'Edit key')],
                            }) }),
                        ] }, sensor.id);
                        if (!isEditing) return [row];
                        return [row, _jsx("tr", {
                            className: "bg-slate-50",
                            children: _jsxs("td", {
                                colSpan: 6,
                                className: "px-4 py-3",
                                children: [
                                    _jsxs("div", {
                                        className: "flex flex-col gap-2 sm:flex-row sm:items-end",
                                        children: [
                                            _jsxs("div", { className: "sm:w-44", children: [
                                                _jsx("label", { className: "mb-1 block text-[11px] font-medium text-slate-600", children: "Channel ID" }),
                                                _jsx("input", {
                                                    type: "text",
                                                    inputMode: "numeric",
                                                    value: draftChannelId,
                                                    onChange: (e) => setDraftChannelId(e.target.value),
                                                    placeholder: "e.g. 2456789",
                                                    className: "w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs",
                                                }),
                                            ] }),
                                            _jsxs("div", { className: "flex-1", children: [
                                                _jsx("label", { className: "mb-1 block text-[11px] font-medium text-slate-600", children: "ThingSpeak Read API Key (or full feeds.json URL)" }),
                                                _jsx("input", {
                                                    type: "password",
                                                    autoComplete: "off",
                                                    value: draftApiKey,
                                                    onChange: (e) => setDraftApiKey(e.target.value),
                                                    placeholder: "Read API Key",
                                                    className: "w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs",
                                                }),
                                            ] }),
                                            _jsx("button", {
                                                type: "button",
                                                disabled: savingSensorKey,
                                                onClick: () => saveSensorThingSpeak(sensor),
                                                className: "rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60",
                                                children: savingSensorKey ? 'Saving…' : 'Save & Fetch',
                                            }),
                                        ],
                                    }),
                                    sensorKeyStatus && _jsx("p", { className: "mt-1.5 text-xs text-red-600", children: sensorKeyStatus }),
                                ],
                            }),
                        }, `${sensor.id}-ts`)];
                    }) }),
                ] }) })),
            ] }),
            _jsxs("div", { className: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4", children: [
                _jsx(StatBox, { icon: _jsx(Camera, { className: "h-6 w-6" }), label: "Cameras Working", value: activeCamerasCount, color: "bg-cyan-50 text-cyan-700" }),
                _jsx(StatBox, { icon: _jsx(AlertTriangle, { className: "h-6 w-6" }), label: "Advisory Alerts", value: gatewayReachable ? activeAlertsCount : (selectedWs?.num_cases ?? 0), color: "bg-red-50 text-red-700" }),
                _jsx(StatBox, { icon: _jsx(TrendingUp, { className: "h-6 w-6" }), label: "Red Zones", value: selectedWs?.red_zones ?? 0, color: "bg-orange-50 text-orange-700" }),
                _jsx(StatBox, { icon: _jsx(CheckCircle2, { className: "h-6 w-6" }), label: "Green Zones", value: selectedWs?.green_zones ?? 0, color: "bg-emerald-50 text-emerald-700" }),
            ] }),
        ] })),
    ] }));
}

function StatBox({ icon, label, value, color }) {
    return (_jsxs("div", { className: "rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md", children: [_jsx("div", { className: `mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${color}`, children: icon }), _jsx("p", { className: "text-2xl font-bold text-slate-900", children: value }), _jsx("p", { className: "text-xs text-slate-500", children: label })] }));
}
