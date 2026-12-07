import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { LeadFormData } from '../types';

interface DemoFormProps {
  onSuccess?: () => void;
  compact?: boolean;
}

const INITIAL_FORM: LeadFormData = {
  fullName: '',
  businessEmail: '',
  companyName: '',
  businessType: 'Online Travel Agency (OTA)',
  country: '',
  message: '',
};

export const DemoForm: React.FC<DemoFormProps> = ({ onSuccess, compact = false }) => {
  const [formData, setFormData] = useState<LeadFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFormData, string>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof LeadFormData, string>> = {};

    if (!formData.fullName.trim()) newErrors.fullName = 'Please enter your full name.';
    if (!formData.businessEmail.trim()) {
      newErrors.businessEmail = 'Business email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.businessEmail)) {
      newErrors.businessEmail = 'Please enter a valid email address.';
    }
    if (!formData.companyName.trim()) newErrors.companyName = 'Company name is required.';
    if (!formData.country.trim()) newErrors.country = 'Country is required.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    const webhookUrl = import.meta.env.VITE_CRM_WEBHOOK_URL;
    if (!webhookUrl) {
      setStatus('error');
      setStatusMessage('Demo requests are not connected yet. Please contact contact@vervotech.com.');
      return;
    }

    setStatus('submitting');
    setStatusMessage('');

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          submittedAt: new Date().toISOString(),
          source: 'Vervotech website',
        }),
      });

      if (!response.ok) {
        throw new Error(`Demo request endpoint returned HTTP ${response.status}.`);
      }

      setStatus('success');
      setStatusMessage('Thank you. Your demo request was submitted successfully.');
      onSuccess?.();
    } catch (error) {
      console.error('Demo request submission error:', error);
      setStatus('error');
      setStatusMessage('We could not submit your request. Please try again or email contact@vervotech.com.');
    }
  };

  if (status === 'success') {
    return (
      <div className="glass-panel mx-auto max-w-lg space-y-4 rounded-2xl p-8 text-center" role="status">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#6366F1]/20 text-[#D6D6FF]/80">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-semibold text-white">Demo request submitted</h3>
        <p className="text-sm leading-relaxed text-[#D6D6FF]">{statusMessage}</p>
        <button
          onClick={() => {
            setStatus('idle');
            setFormData(INITIAL_FORM);
          }}
          className="pt-2 text-xs text-[#D6D6FF]/80 underline transition-colors hover:text-white"
        >
          Submit another request
        </button>
      </div>
    );
  }

  const fieldClass = (field: keyof LeadFormData) =>
    `w-full rounded-xl border bg-[#040515]/80 px-3.5 py-2.5 text-sm text-white transition-colors focus:border-[#6366F1] focus:outline-none ${
      errors[field] ? 'border-rose-500' : 'border-[#2D313E]'
    }`;

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-xl space-y-4 text-left" noValidate>
      {status === 'error' && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="demo-name" className="mb-1.5 block text-xs font-medium text-[#D6D6FF]">Full Name *</label>
          <input id="demo-name" type="text" autoComplete="name" required value={formData.fullName} onChange={(event) => setFormData({ ...formData, fullName: event.target.value })} placeholder="Your Name" className={fieldClass('fullName')} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'demo-name-error' : undefined} />
          {errors.fullName && <p id="demo-name-error" className="mt-1 text-[11px] text-rose-400">{errors.fullName}</p>}
        </div>
        <div>
          <label htmlFor="demo-email" className="mb-1.5 block text-xs font-medium text-[#D6D6FF]">Business Email *</label>
          <input id="demo-email" type="email" autoComplete="email" required value={formData.businessEmail} onChange={(event) => setFormData({ ...formData, businessEmail: event.target.value })} placeholder="yourname@company.com" className={fieldClass('businessEmail')} aria-invalid={Boolean(errors.businessEmail)} aria-describedby={errors.businessEmail ? 'demo-email-error' : undefined} />
          {errors.businessEmail && <p id="demo-email-error" className="mt-1 text-[11px] text-rose-400">{errors.businessEmail}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="demo-company" className="mb-1.5 block text-xs font-medium text-[#D6D6FF]">Company Name *</label>
          <input id="demo-company" type="text" autoComplete="organization" required value={formData.companyName} onChange={(event) => setFormData({ ...formData, companyName: event.target.value })} placeholder="Company name" className={fieldClass('companyName')} aria-invalid={Boolean(errors.companyName)} aria-describedby={errors.companyName ? 'demo-company-error' : undefined} />
          {errors.companyName && <p id="demo-company-error" className="mt-1 text-[11px] text-rose-400">{errors.companyName}</p>}
        </div>
        <div>
          <label htmlFor="demo-country" className="mb-1.5 block text-xs font-medium text-[#D6D6FF]">Country *</label>
          <input id="demo-country" type="text" autoComplete="country-name" required value={formData.country} onChange={(event) => setFormData({ ...formData, country: event.target.value })} placeholder="Country or region" className={fieldClass('country')} aria-invalid={Boolean(errors.country)} aria-describedby={errors.country ? 'demo-country-error' : undefined} />
          {errors.country && <p id="demo-country-error" className="mt-1 text-[11px] text-rose-400">{errors.country}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="demo-business-type" className="mb-1.5 block text-xs font-medium text-[#D6D6FF]">Business Type</label>
        <select id="demo-business-type" value={formData.businessType} onChange={(event) => setFormData({ ...formData, businessType: event.target.value })} className={fieldClass('businessType')}>
          <option>Online Travel Agency (OTA)</option>
          <option>Bedbank</option>
          <option>Hotel Wholesaler</option>
          <option>Travel Aggregator</option>
          <option>Travel Technology Provider</option>
          <option>Other</option>
        </select>
      </div>

      {!compact && (
        <div>
          <label htmlFor="demo-message" className="mb-1.5 block text-xs font-medium text-[#D6D6FF]">Message (optional)</label>
          <textarea id="demo-message" rows={3} value={formData.message} onChange={(event) => setFormData({ ...formData, message: event.target.value })} placeholder="Tell us about your accommodation mapping requirements." className={`${fieldClass('message')} resize-none`} />
        </div>
      )}

      <button type="submit" disabled={status === 'submitting'} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#6366F1] px-6 py-3.5 text-sm font-medium text-white shadow-lg shadow-[#6366F1]/25 transition-all hover:bg-[#6463d7] active:scale-[0.99] disabled:cursor-wait disabled:opacity-60">
        {status === 'submitting' ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting...</> : <>REQUEST A DEMO<ArrowRight className="h-4 w-4" /></>}
      </button>
    </form>
  );
};
