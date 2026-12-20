import { jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime';
import { useState } from 'react';
import { Building2, Briefcase, Mail, MapPin, User, UserCog, Pencil, Save, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import Modal from '@/components/Modal';

const industryTypes = [
    'Manufacturing', 'Construction', 'Chemical Processing', 'Food & Beverage',
    'Pharmaceuticals', 'Textiles', 'Automotive', 'Electronics', 'Mining', 'Other',
];
const detailGroups = [
    {
        title: 'Company',
        icon: Building2,
        fields: [
            ['Company name', 'company_name'],
            ['Official email', 'email'],
            ['Username', 'username'],
            ['Industry', 'industry_type'],
            ['Address', 'company_address'],
        ],
    },
    {
        title: 'Owner',
        icon: User,
        fields: [
            ['Owner name', 'owner_name'],
            ['Personal email', 'owner_personal_email'],
        ],
    },
    {
        title: 'Data operator',
        icon: UserCog,
        fields: [
            ['Operator name', 'data_operator_name'],
            ['Operator email', 'data_operator_email'],
        ],
    },
];

async function getFunctionErrorMessage(error) {
    if (typeof Response !== 'undefined' && error.context instanceof Response) {
        try {
            const body = await error.context.clone().json();
            if (typeof body?.error === 'string') {
                return body.error;
            }
        } catch {
            return error.message;
        }
    }
    return error.message;
}

export default function CompanyDetails() {
    const { company, user, refreshCompany } = useAuth();
    const [companyDetails, setCompanyDetails] = useState(company);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [saveNotice, setSaveNotice] = useState('');
    const [form, setForm] = useState({});

    if (user?.app_metadata?.role === 'data_operator') {
        return null;
    }

    const openEdit = () => {
        setForm({
            company_name: companyDetails?.company_name ?? '',
            email: companyDetails?.email ?? '',
            username: companyDetails?.username ?? '',
            company_address: companyDetails?.company_address ?? '',
            owner_name: companyDetails?.owner_name ?? '',
            industry_type: companyDetails?.industry_type ?? '',
            owner_personal_email: companyDetails?.owner_personal_email ?? '',
            data_operator_name: companyDetails?.data_operator_name ?? '',
            data_operator_email: companyDetails?.data_operator_email ?? '',
            data_operator_password: '',
        });
        setError('');
        setSaveNotice('');
        setEditing(true);
    };

    const handleCancel = () => {
        if (saving)
            return;
        setForm((current) => ({ ...current, data_operator_password: '' }));
        setError('');
        setEditing(false);
    };

    const handleSave = async (event) => {
        event.preventDefault();
        const formElement = event.currentTarget;
        if (!formElement.checkValidity()) {
            const invalidField = formElement.querySelector(':invalid');
            const invalidLabel = invalidField?.labels?.[0]?.textContent?.replace('*', '').trim();
            setError(invalidLabel
                ? `Please check the ${invalidLabel} field before saving.`
                : 'Please complete all required fields before saving.');
            formElement.reportValidity();
            return;
        }
        if (!user?.id) {
            setError('You must be signed in as the company owner to save these details.');
            return;
        }

        setSaving(true);
        setError('');
        try {
            const operatorEmail = form.data_operator_email.trim().toLowerCase();
            const operatorEmailChanged = operatorEmail !== companyDetails?.data_operator_email?.trim().toLowerCase();
            const operatorCredentialsChanged = operatorEmailChanged || Boolean(form.data_operator_password);
            const { data, error: saveError } = await supabase
                .from('companies')
                .update({
                    company_name: form.company_name.trim(),
                    username: form.username.trim(),
                    company_address: form.company_address.trim(),
                    owner_name: form.owner_name.trim(),
                    industry_type: form.industry_type,
                    owner_personal_email: form.owner_personal_email.trim(),
                    data_operator_name: form.data_operator_name.trim(),
                })
                .eq('user_id', user.id)
                .select()
                .maybeSingle();

            if (saveError) {
                setError(`Could not save company details: ${saveError.message}`);
                return;
            }
            if (!data) {
                setError('No company details were updated for this account.');
                return;
            }

            if (operatorCredentialsChanged) {
                const { error: operatorError } = await supabase.functions.invoke('create-data-operator', {
                    body: {
                        email: operatorEmail,
                        name: form.data_operator_name.trim(),
                        ...(form.data_operator_password ? { password: form.data_operator_password } : {}),
                    },
                });
                if (operatorError) {
                    setCompanyDetails(data);
                    await refreshCompany();
                    const message = await getFunctionErrorMessage(operatorError);
                    setError(`Company details were saved, but the data operator account could not be updated: ${message}`);
                    return;
                }
            }

            setCompanyDetails({
                ...data,
                data_operator_name: form.data_operator_name.trim(),
                data_operator_email: operatorEmail,
            });
            await refreshCompany();
            setSaveNotice('Company and data operator details saved.');
            setEditing(false);
        } catch (saveError) {
            const message = saveError instanceof Error ? saveError.message : String(saveError);
            setError(`Could not save changes: ${message}`);
        } finally {
            setSaving(false);
        }
    };

    const renderInput = (key, label, type = 'text', readOnly = false) => _jsxs("div", {
        children: [
            _jsxs("label", {
                htmlFor: `company-edit-${key}`,
                className: "mb-1.5 block text-sm font-medium text-slate-700",
                children: [label, !readOnly && ' *'],
            }),
            _jsx("input", {
                id: `company-edit-${key}`,
                type,
                required: !readOnly,
                readOnly,
                value: form[key] ?? '',
                onChange: (event) => setForm((current) => ({ ...current, [key]: event.target.value })),
                className: `w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${readOnly ? 'bg-slate-100 text-slate-500' : ''}`,
            }),
        ],
    }, key);

    return _jsxs("section", {
        className: "mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8",
        children: [
            _jsxs("div", {
                className: "mb-8 flex flex-wrap items-end justify-between gap-4",
                children: [
                    _jsxs("div", {
                        children: [
                            _jsxs("p", {
                                className: "mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-orange-600",
                                children: [_jsx(Briefcase, { className: "h-4 w-4" }), "Owner account"],
                            }),
                            _jsx("h1", { className: "text-3xl font-bold text-slate-900", children: "Company Details" }),
                            _jsx("p", {
                                className: "mt-2 text-slate-600",
                                children: "Registration details for your company and its data operator.",
                            }),
                        ],
                    }),
                    companyDetails && _jsxs("button", {
                        type: "button",
                        onClick: openEdit,
                        className: "inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700",
                        children: [_jsx(Pencil, { className: "h-4 w-4" }), "Edit details"],
                    }),
                ],
            }),
            saveNotice && _jsxs("div", {
                role: "status",
                className: "mb-6 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700",
                children: [_jsx(CheckCircle2, { className: "h-4 w-4 shrink-0" }), saveNotice],
            }),
            !companyDetails
                ? _jsx("div", {
                    className: "rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm",
                    children: "Company details are not available for this account.",
                })
                : _jsx("div", {
                    className: "grid gap-6 md:grid-cols-2",
                    children: detailGroups.map(({ title, icon: Icon, fields }) => _jsxs("section", {
                        className: "rounded-2xl bg-white p-6 shadow-sm",
                        children: [
                            _jsxs("h2", {
                                className: "mb-5 flex items-center gap-2 text-lg font-semibold text-slate-900",
                                children: [_jsx(Icon, { className: "h-5 w-5 text-orange-600" }), title],
                            }),
                            _jsx("dl", {
                                className: "space-y-4",
                                children: fields.map(([label, key]) => _jsxs("div", {
                                    children: [
                                        _jsx("dt", {
                                            className: "text-xs font-medium uppercase tracking-wide text-slate-500",
                                            children: label,
                                        }),
                                        _jsxs("dd", {
                                            className: "mt-1 flex items-start gap-2 break-words text-sm text-slate-900",
                                            children: [
                                                key === 'company_address'
                                                    ? _jsx(MapPin, { className: "mt-0.5 h-4 w-4 shrink-0 text-slate-400" })
                                                    : key.endsWith('email')
                                                        ? _jsx(Mail, { className: "mt-0.5 h-4 w-4 shrink-0 text-slate-400" })
                                                        : null,
                                                companyDetails[key] || 'Not provided',
                                            ],
                                        }),
                                    ],
                                }, key)),
                            }),
                        ],
                    }, title)),
                }),
            _jsx(Modal, {
                open: editing,
                onClose: handleCancel,
                title: "Edit Company Details",
                subtitle: "Update your company and contact information.",
                size: "lg",
                footer: _jsxs("div", {
                    className: "flex justify-end gap-3",
                    children: [
                        _jsx("button", {
                            type: "button",
                            onClick: handleCancel,
                            disabled: saving,
                            className: "rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60",
                            children: "Cancel",
                        }),
                        _jsxs("button", {
                            type: "submit",
                            form: "edit-company-form",
                            disabled: saving,
                            className: "inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:shadow-xl disabled:opacity-60",
                            children: [
                                saving ? _jsx(Loader2, { className: "h-4 w-4 animate-spin" }) : _jsx(Save, { className: "h-4 w-4" }),
                                saving ? "Saving..." : "Save",
                            ],
                        }),
                    ],
                }),
                children: _jsxs("form", {
                    id: "edit-company-form",
                    onSubmit: handleSave,
                    noValidate: true,
                    className: "space-y-5",
                    children: [
                        error && _jsxs("div", {
                            className: "flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700",
                            children: [_jsx(AlertCircle, { className: "mt-0.5 h-4 w-4 shrink-0" }), error],
                        }),
                        _jsx("div", {
                            className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
                            children: [
                                renderInput('company_name', 'Company name'),
                                renderInput('email', 'Company official email', 'email', true),
                                renderInput('username', 'Username'),
                                renderInput('company_address', 'Company address'),
                                renderInput('owner_name', 'Owner name'),
                                renderInput('owner_personal_email', 'Owner personal email', 'email', true),
                            ],
                        }),
                        _jsxs("div", {
                            children: [
                                _jsx("label", {
                                    htmlFor: "company-edit-industry",
                                    className: "mb-1.5 block text-sm font-medium text-slate-700",
                                    children: "Industry type *",
                                }),
                                _jsxs("select", {
                                    id: "company-edit-industry",
                                    required: true,
                                    value: form.industry_type ?? '',
                                    onChange: (event) => setForm((current) => ({ ...current, industry_type: event.target.value })),
                                    className: "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                                    children: [
                                        _jsx("option", { value: "", children: "Select industry" }),
                                        industryTypes.map((industry) => _jsx("option", { value: industry, children: industry }, industry)),
                                    ],
                                }),
                            ],
                        }),
                        _jsx("div", { className: "border-t border-slate-100 pt-4" }),
                        _jsx("h3", {
                            className: "text-xs font-semibold uppercase tracking-wider text-slate-400",
                            children: "Data Operator",
                        }),
                        _jsx("div", {
                            className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
                            children: [
                                renderInput('data_operator_name', 'Data operator name'),
                                renderInput('data_operator_email', 'Data operator email', 'email'),
                            ],
                        }),
                        _jsxs("div", {
                            children: [
                                _jsx("label", {
                                    htmlFor: "company-edit-data-operator-password",
                                    className: "mb-1.5 block text-sm font-medium text-slate-700",
                                    children: "Change data operator password",
                                }),
                                _jsx("input", {
                                    id: "company-edit-data-operator-password",
                                    type: "password",
                                    minLength: 6,
                                    value: form.data_operator_password ?? '',
                                    onChange: (event) => setForm((current) => ({ ...current, data_operator_password: event.target.value })),
                                    placeholder: "Leave blank to keep the current password",
                                    autoComplete: "new-password",
                                    className: "w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20",
                                }),
                                _jsx("p", {
                                    className: "mt-1 text-xs text-slate-500",
                                    children: "Enter at least 6 characters to change the operator's password.",
                                }),
                            ],
                        }),
                        _jsx("p", {
                            className: "text-xs text-slate-500",
                            children: "The company official and owner personal emails are read-only. Updating the operator email also updates their sign-in email.",
                        }),
                    ],
                }),
            }),
        ],
    });
}
