import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Users, Thermometer, Cpu, TrendingUp, AlertTriangle, CheckCircle2, Gauge, Camera } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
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
    const { user: authUser } = useAuth();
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
        (async () => {
            const { data } = await supabase.from('sensors').select('*').eq('workspace_id', selectedWsId);
            setSensors(data ?? []);
        })();
    }, [selectedWsId]);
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
    const insideTemp = sensors.filter((s) => s.sensor_type === 'Temperature').length > 0
        ? (28 + Math.floor(Math.random() * 8))
        : 25;
    const tempDiff = insideTemp - parseInt(outsideTemp) || 0;
    const situationColor = {
        'Normal Operation': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        'High Temperature Alert': 'bg-orange-50 text-orange-700 ring-orange-200',
        'Gas Leak Detected': 'bg-red-50 text-red-700 ring-red-200',
        'Emergency Evacuation': 'bg-red-50 text-red-700 ring-red-200',
        'Equipment Malfunction': 'bg-amber-50 text-amber-700 ring-amber-200',
        'Maintenance Mode': 'bg-blue-50 text-blue-700 ring-blue-200',
        'Production Halt': 'bg-slate-100 text-slate-700 ring-slate-300',
    };
    return (_jsxs("div", { className: "mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8", children: [_jsxs("div", { className: "mb-8", children: [_jsxs("h1", { className: "flex items-center gap-2 text-2xl font-bold text-slate-900", children: [_jsx(Activity, { className: "h-7 w-7 text-orange-600" }), " Data Operator Dashboard"] }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Real-time monitoring and sensor data overview" })] }), workspaces.length === 0 ? (_jsxs("div", { className: "rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-16 text-center", children: [_jsx(Activity, { className: "mx-auto h-12 w-12 text-slate-300" }), _jsx("h3", { className: "mt-4 text-lg font-semibold text-slate-700", children: "No workspaces available" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Create a workspace first to use the Data Operator dashboard" })] })) : (_jsxs("div", { className: "space-y-6", children: [_jsxs("div", { className: "grid grid-cols-1 gap-6 lg:grid-cols-3", children: [_jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [_jsx("label", { className: "mb-2 block text-sm font-semibold text-slate-700", children: "Current Situation" }), _jsx("select", { value: situation, onChange: (e) => setSituation(e.target.value), className: "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20", children: situations.map((s) => _jsx("option", { value: s, children: s }, s)) }), _jsxs("div", { className: `mt-3 rounded-lg px-3 py-2 text-sm font-medium ring-1 ${situationColor[situation]}`, children: ["Status: ", situation] })] }), _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [_jsx("label", { className: "mb-2 block text-sm font-semibold text-slate-700", children: "Select Workspace" }), _jsx("select", { value: selectedWsId, onChange: (e) => setSelectedWsId(e.target.value), className: "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20", children: workspaces.map((w) => _jsx("option", { value: w.id, children: w.factory_name }, w.id)) }), selectedWs && (_jsx("div", { className: "mt-3 text-sm text-slate-500", children: _jsxs("p", { children: [selectedWs.factory_area ?? 'Area not specified', " | Zone: ", selectedWs.zone_of_factory ?? 'N/A'] }) }))] }), _jsxs("div", { className: "rounded-2xl bg-gradient-to-br from-orange-600 to-amber-500 p-6 text-white shadow-lg shadow-orange-900/10", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Users, { className: "h-5 w-5" }), _jsx("span", { className: "text-sm font-medium text-blue-100", children: "Employees Working Today" })] }), _jsx("input", { type: "number", min: "0", max: selectedWs?.num_employees ?? undefined, value: employeesWorking, onChange: (e) => {
                                            setEmployeesWorking(e.target.value);
                                            setEmployeeSaveStatus('');
                                        }, placeholder: "Enter number", className: "mt-3 w-full rounded-lg border border-white/30 bg-white px-4 py-3 text-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-white/50" }), _jsxs("div", { className: "mt-3 flex items-center justify-between gap-3", children: [_jsxs("p", { className: "text-xs text-blue-200", children: ["Total employees: ", selectedWs?.num_employees ?? 0] }), _jsx("button", { type: "button", onClick: saveEmployeesWorking, className: "rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/30", children: "Save" })] }), employeeSaveStatus && (_jsx("p", { className: "mt-2 text-xs text-blue-100", children: employeeSaveStatus }))] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-6 lg:grid-cols-3", children: [_jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [_jsxs("div", { className: "flex items-center gap-2 text-slate-500", children: [_jsx(Thermometer, { className: "h-5 w-5 text-orange-500" }), _jsx("span", { className: "text-sm font-semibold", children: "Outside Temperature" })] }), _jsxs("div", { className: "mt-4 flex items-baseline gap-1", children: [_jsx("input", { type: "number", value: outsideTemp, onChange: (e) => setOutsideTemp(e.target.value), className: "w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-2xl font-bold text-slate-900" }), _jsx("span", { className: "text-lg text-slate-400", children: "\u00B0C" })] })] }), _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [_jsxs("div", { className: "flex items-center gap-2 text-slate-500", children: [_jsx(Thermometer, { className: "h-5 w-5 text-red-500" }), _jsx("span", { className: "text-sm font-semibold", children: "Inside Temperature" })] }), _jsxs("p", { className: "mt-4 text-3xl font-bold text-slate-900", children: [insideTemp, "\u00B0C"] })] }), _jsxs("div", { className: `rounded-2xl p-6 shadow-sm ${tempDiff > 0 ? 'bg-orange-50' : 'bg-emerald-50'}`, children: [_jsxs("div", { className: "flex items-center gap-2 text-slate-500", children: [_jsx(Gauge, { className: "h-5 w-5 text-slate-600" }), _jsx("span", { className: "text-sm font-semibold", children: "Temperature Difference" })] }), _jsxs("p", { className: `mt-4 text-3xl font-bold ${tempDiff > 0 ? 'text-orange-700' : 'text-emerald-700'}`, children: [tempDiff > 0 ? '+' : '', tempDiff, "\u00B0C"] }), _jsx("p", { className: "mt-1 text-xs text-slate-500", children: tempDiff > 0 ? 'Inside is warmer' : 'Inside is cooler' })] })] }), _jsxs("div", { className: "rounded-2xl bg-white p-6 shadow-sm", children: [_jsxs("div", { className: "mb-5 flex items-center justify-between", children: [_jsxs("div", { children: [_jsxs("h3", { className: "flex items-center gap-2 font-semibold text-slate-900", children: [_jsx(Cpu, { className: "h-5 w-5 text-violet-600" }), " Sensors Working"] }), _jsxs("p", { className: "text-sm text-slate-500", children: ["Active sensors in ", selectedWs?.factory_name] })] }), _jsxs("div", { className: "rounded-lg bg-violet-50 px-4 py-2", children: [_jsx("span", { className: "text-sm text-violet-600", children: "Active: " }), _jsx("span", { className: "text-lg font-bold text-violet-900", children: sensors.length })] })] }), sensors.length === 0 ? (_jsxs("div", { className: "rounded-xl border-2 border-dashed border-slate-200 p-8 text-center", children: [_jsx(Cpu, { className: "mx-auto h-10 w-10 text-slate-300" }), _jsx("p", { className: "mt-3 text-sm text-slate-500", children: "No sensors configured for this workspace" })] })) : (_jsx("div", { className: "overflow-hidden rounded-xl border border-slate-200", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-slate-50", children: _jsxs("tr", { children: [_jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Sensor Name" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Type" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Location" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Data Type" }), _jsx("th", { className: "px-4 py-3 text-left font-semibold text-slate-600", children: "Status" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: sensors.map((sensor) => (_jsxs("tr", { className: "transition hover:bg-slate-50", children: [_jsx("td", { className: "px-4 py-3 font-medium text-slate-900", children: sensor.sensor_name }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: sensor.sensor_type ?? 'N/A' }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: sensor.location ?? 'N/A' }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: sensor.data_type ?? 'N/A' }), _jsx("td", { className: "px-4 py-3", children: _jsxs("span", { className: "inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700", children: [_jsx(CheckCircle2, { className: "h-3 w-3" }), " Working"] }) })] }, sensor.id))) })] }) }))] }), _jsxs("div", { className: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4", children: [_jsx(StatBox, { icon: _jsx(Camera, { className: "h-6 w-6" }), label: "Cameras Working", value: selectedWs?.cameras_working ?? 0, color: "bg-cyan-50 text-cyan-700" }), _jsx(StatBox, { icon: _jsx(AlertTriangle, { className: "h-6 w-6" }), label: "Cases Reported", value: selectedWs?.num_cases ?? 0, color: "bg-red-50 text-red-700" }), _jsx(StatBox, { icon: _jsx(TrendingUp, { className: "h-6 w-6" }), label: "Red Zones", value: selectedWs?.red_zones ?? 0, color: "bg-orange-50 text-orange-700" }), _jsx(StatBox, { icon: _jsx(CheckCircle2, { className: "h-6 w-6" }), label: "Green Zones", value: selectedWs?.green_zones ?? 0, color: "bg-emerald-50 text-emerald-700" })] })] }))] }));
}
function StatBox({ icon, label, value, color }) {
    return (_jsxs("div", { className: "rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md", children: [_jsx("div", { className: `mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${color}`, children: icon }), _jsx("p", { className: "text-2xl font-bold text-slate-900", children: value }), _jsx("p", { className: "text-xs text-slate-500", children: label })] }));
}
