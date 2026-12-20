import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Mail, Lock, User, Building2, MapPin, Briefcase, UserCog, AlertCircle, Loader2, } from 'lucide-react';
import Modal from '@/components/Modal';
import SuccessPopup from '@/components/SuccessPopup';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
const industryTypes = [
    'Manufacturing', 'Construction', 'Chemical Processing', 'Food & Beverage',
    'Pharmaceuticals', 'Textiles', 'Automotive', 'Electronics', 'Mining', 'Other',
];
export default function RegisterModal({ open, onClose, onBackToLogin }) {
    const { signUp } = useAuth();
    const [form, setForm] = useState({
        email: '', username: '', password: '', companyName: '', companyAddress: '',
        ownerName: '', industryType: '', ownerPersonalEmail: '',
        dataOperatorName: '', dataOperatorEmail: '', dataOperatorPassword: '',
    });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const update = (key, value) => setForm((p) => ({ ...p, [key]: value }));
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        const { data: currentSessionData } = await supabase.auth.getSession();
        let userId = currentSessionData.session?.user?.id;
        if (currentSessionData.session) {
            const signedInUser = currentSessionData.session.user;
            if (
                signedInUser.app_metadata?.role === 'data_operator'
                || signedInUser.email?.toLowerCase() !== form.email.toLowerCase()
            ) {
                setError('Sign out and register using the official company email.');
                setLoading(false);
                return;
            }
        } else {
            const { error: authError } = await signUp(form.email, form.password);
            if (authError) {
                setError(authError);
                setLoading(false);
                return;
            }
            const { data: sessionData } = await supabase.auth.getSession();
            userId = sessionData.session?.user?.id;
        }
        if (!userId) {
            setError('Keep this form open, confirm the official company email, then return and submit again to finish creating the data operator account.');
            setLoading(false);
            return;
        }
        const { data: existingCompany, error: companyLookupError } = await supabase
            .from('companies')
            .select('user_id')
            .eq('user_id', userId)
            .maybeSingle();
        if (companyLookupError) {
            setError(`Could not check the company registration: ${companyLookupError.message}`);
            setLoading(false);
            return;
        }
        if (!existingCompany) {
            const { error: companyError } = await supabase.from('companies').insert({
                user_id: userId,
                email: form.email,
                username: form.username,
                company_name: form.companyName,
                company_address: form.companyAddress,
                owner_name: form.ownerName,
                industry_type: form.industryType,
                owner_personal_email: form.ownerPersonalEmail,
                data_operator_name: form.dataOperatorName,
                data_operator_email: form.dataOperatorEmail,
            });
            if (companyError) {
                setError(`Could not save company details: ${companyError.message}`);
                setLoading(false);
                return;
            }
        } else {
            const { error: companyError } = await supabase
                .from('companies')
                .update({
                    data_operator_name: form.dataOperatorName,
                    data_operator_email: form.dataOperatorEmail,
                })
                .eq('user_id', userId);
            if (companyError) {
                setError(`Could not update the data operator details: ${companyError.message}`);
                setLoading(false);
                return;
            }
        }
        const { error: operatorError } = await supabase.functions.invoke('create-data-operator', {
            body: {
                email: form.dataOperatorEmail,
                name: form.dataOperatorName,
                password: form.dataOperatorPassword,
            },
        });
        if (operatorError) {
            setError(`Company details were saved, but the data operator account could not be created: ${operatorError.message}`);
            setLoading(false);
            return;
        }
        setLoading(false);
        setSuccess(true);
    };
    const handleSuccessDismiss = () => {
        setSuccess(false);
        setForm({
            email: '', username: '', password: '', companyName: '', companyAddress: '',
            ownerName: '', industryType: '', ownerPersonalEmail: '',
            dataOperatorName: '', dataOperatorEmail: '', dataOperatorPassword: '',
        });
        onClose();
        onBackToLogin();
    };
    const inputClass = 'w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
    return (_jsxs(_Fragment, { children: [_jsx(Modal, { open: open && !success, onClose: onClose, title: "Register Your Company", subtitle: "Create an Agni Hazemap account to monitor your factories", size: "lg", footer: _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("button", { type: "button", onClick: onBackToLogin, className: "text-sm font-medium text-slate-500 transition hover:text-slate-700", children: "Back to Login" }), _jsx("button", { type: "submit", form: "register-form", disabled: loading, className: "flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:shadow-xl disabled:opacity-60", children: loading ? _jsxs(_Fragment, { children: [_jsx(Loader2, { className: "h-4 w-4 animate-spin" }), " Registering..."] }) : 'Register' })] }), children: _jsxs("form", { id: "register-form", onSubmit: handleSubmit, className: "space-y-4", children: [error && (_jsxs("div", { className: "flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700", children: [_jsx(AlertCircle, { className: "mt-0.5 h-4 w-4 shrink-0" }), _jsx("span", { children: error })] })), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Company Official Email *" }), _jsxs("div", { className: "relative", children: [_jsx(Mail, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "email", required: true, value: form.email, onChange: (e) => update('email', e.target.value), placeholder: "official@company.com", className: inputClass })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Username *" }), _jsxs("div", { className: "relative", children: [_jsx(User, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "text", required: true, value: form.username, onChange: (e) => update('username', e.target.value), placeholder: "johndoe", className: inputClass })] })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Create Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "password", required: true, minLength: 6, value: form.password, onChange: (e) => update('password', e.target.value), placeholder: "Min 6 characters", className: inputClass })] })] }), _jsx("div", { className: "border-t border-slate-100 pt-4", children: _jsx("h3", { className: "mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400", children: "Company Details" }) }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Company Name *" }), _jsxs("div", { className: "relative", children: [_jsx(Building2, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "text", required: true, value: form.companyName, onChange: (e) => update('companyName', e.target.value), placeholder: "Acme Industries", className: inputClass })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Industry Type *" }), _jsxs("div", { className: "relative", children: [_jsx(Briefcase, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsxs("select", { required: true, value: form.industryType, onChange: (e) => update('industryType', e.target.value), className: inputClass, children: [_jsx("option", { value: "", children: "Select industry" }), industryTypes.map((t) => _jsx("option", { value: t, children: t }, t))] })] })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Company Address *" }), _jsxs("div", { className: "relative", children: [_jsx(MapPin, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "text", required: true, value: form.companyAddress, onChange: (e) => update('companyAddress', e.target.value), placeholder: "123 Industrial Park, City", className: inputClass })] })] }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Owner Name *" }), _jsxs("div", { className: "relative", children: [_jsx(User, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "text", required: true, value: form.ownerName, onChange: (e) => update('ownerName', e.target.value), placeholder: "John Doe", className: inputClass })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Owner Personal Email *" }), _jsxs("div", { className: "relative", children: [_jsx(Mail, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "email", required: true, value: form.ownerPersonalEmail, onChange: (e) => update('ownerPersonalEmail', e.target.value), placeholder: "john@gmail.com", className: inputClass })] })] })] }), _jsx("div", { className: "border-t border-slate-100 pt-4", children: _jsx("h3", { className: "mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400", children: "Data Operator" }) }), _jsxs("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-2", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Data Operator Name *" }), _jsxs("div", { className: "relative", children: [_jsx(UserCog, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "text", required: true, value: form.dataOperatorName, onChange: (e) => update('dataOperatorName', e.target.value), placeholder: "Operator name", className: inputClass })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Data Operator Email *" }), _jsxs("div", { className: "relative", children: [_jsx(Mail, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "email", required: true, value: form.dataOperatorEmail, onChange: (e) => update('dataOperatorEmail', e.target.value), placeholder: "operator@company.com", className: inputClass })] })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1.5 block text-sm font-medium text-slate-700", children: "Data Operator Password *" }), _jsxs("div", { className: "relative", children: [_jsx(Lock, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), _jsx("input", { type: "password", required: true, minLength: 6, value: form.dataOperatorPassword, onChange: (e) => update('dataOperatorPassword', e.target.value), placeholder: "Min 6 characters", className: inputClass })] })] })] })] }) }), _jsx(SuccessPopup, { open: success, message: "Your company and data operator accounts are ready. The operator can sign in with their email and password.", onDismiss: handleSuccessDismiss })] }));
}
