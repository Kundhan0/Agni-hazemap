import { useState } from 'react';
import {
  Mail, Lock, User, Building2, MapPin, Briefcase, UserCog, AlertCircle, Loader2,
} from 'lucide-react';
import Modal from '@/components/Modal';
import SuccessPopup from '@/components/SuccessPopup';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

type RegisterModalProps = {
  open: boolean;
  onClose: () => void;
  onBackToLogin: () => void;
};

const industryTypes = [
  'Manufacturing', 'Construction', 'Chemical Processing', 'Food & Beverage',
  'Pharmaceuticals', 'Textiles', 'Automotive', 'Electronics', 'Mining', 'Other',
];

export default function RegisterModal({ open, onClose, onBackToLogin }: RegisterModalProps) {
  const { signUp } = useAuth();
  const [form, setForm] = useState({
    email: '', username: '', password: '', companyName: '', companyAddress: '',
    ownerName: '', industryType: '', ownerPersonalEmail: '',
    dataOperatorName: '', dataOperatorEmail: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const update = (key: keyof typeof form, value: string) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: authError } = await signUp(form.email, form.password);
    if (authError) {
      setError(authError);
      setLoading(false);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (userId) {
      await supabase.from('companies').insert({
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
    }

    setLoading(false);
    setSuccess(true);
  };

  const handleSuccessDismiss = () => {
    setSuccess(false);
    setForm({
      email: '', username: '', password: '', companyName: '', companyAddress: '',
      ownerName: '', industryType: '', ownerPersonalEmail: '',
      dataOperatorName: '', dataOperatorEmail: '',
    });
    onClose();
    onBackToLogin();
  };

  const inputClass = 'w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

  return (
    <>
      <Modal
        open={open && !success}
        onClose={onClose}
        title="Register Your Company"
        subtitle="Create an Agni- Hazemap account to monitor your factories"
        size="lg"
        footer={
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-sm font-medium text-slate-500 transition hover:text-slate-700"
            >
              Back to Login
            </button>
            <button
              type="submit"
              form="register-form"
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:shadow-xl disabled:opacity-60"
            >
              {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Registering...</> : 'Register'}
            </button>
          </div>
        }
      >
        <form id="register-form" onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Company Official Email *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="official@company.com" className={inputClass} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Username *</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="text" required value={form.username} onChange={(e) => update('username', e.target.value)} placeholder="johndoe" className={inputClass} />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Create Password *</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="password" required minLength={6} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Min 6 characters" className={inputClass} />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Company Details</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Company Name *</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="text" required value={form.companyName} onChange={(e) => update('companyName', e.target.value)} placeholder="Acme Industries" className={inputClass} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Industry Type *</label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select required value={form.industryType} onChange={(e) => update('industryType', e.target.value)} className={inputClass}>
                  <option value="">Select industry</option>
                  {industryTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Company Address *</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="text" required value={form.companyAddress} onChange={(e) => update('companyAddress', e.target.value)} placeholder="123 Industrial Park, City" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Owner Name *</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="text" required value={form.ownerName} onChange={(e) => update('ownerName', e.target.value)} placeholder="John Doe" className={inputClass} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Owner Personal Email *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="email" required value={form.ownerPersonalEmail} onChange={(e) => update('ownerPersonalEmail', e.target.value)} placeholder="john@gmail.com" className={inputClass} />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Data Operator</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Data Operator Name *</label>
              <div className="relative">
                <UserCog className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="text" required value={form.dataOperatorName} onChange={(e) => update('dataOperatorName', e.target.value)} placeholder="Operator name" className={inputClass} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Data Operator Email *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="email" required value={form.dataOperatorEmail} onChange={(e) => update('dataOperatorEmail', e.target.value)} placeholder="operator@company.com" className={inputClass} />
              </div>
            </div>
          </div>
        </form>
      </Modal>

      <SuccessPopup
        open={success}
        message="Your company has been registered successfully. You can now sign in to your account."
        onDismiss={handleSuccessDismiss}
      />
    </>
  );
}
