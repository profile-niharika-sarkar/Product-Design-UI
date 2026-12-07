import React, { useState } from 'react';
import { Send, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface FormData {
  name: string;
  email: string;
  organization: string;
  interest: string;
  message: string;
}

export default function ContactForm() {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    organization: '',
    interest: '',
    message: '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const interestOptions = [
    { value: '', label: 'Select one' },
    { value: 'training', label: 'Executive & Team AI Training' },
    { value: 'consulting', label: 'AI Strategy & Advisory Consulting' },
    { value: 'keynote', label: 'Keynote Speaker & Panels' },
    { value: 'workshop', label: 'Hands-on AI Implementation Workshop' },
    { value: 'other', label: 'Other Inquiries' },
  ];

  const validate = () => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Please provide your full name.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Please provide your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!formData.interest) {
      newErrors.interest = 'Please select an area of interest.';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Please share a brief message about your project or event.';
    } else if (formData.message.trim().length < 10) {
      newErrors.message = 'Please provide at least 10 characters so we can best respond.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    // Simulate real network submission
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
    }, 600);
  };

  const handleReset = () => {
    setFormData({
      name: '',
      email: '',
      organization: '',
      interest: '',
      message: '',
    });
    setErrors({});
    setIsSubmitted(false);
  };

  if (isSubmitted) {
    return (
      <div 
        className="h-full bg-[#ffffff] border border-[#3f6d67]/20 rounded-2xl p-6 sm:p-8 lg:p-9 shadow-sm flex flex-col justify-between"
        aria-live="polite"
      >
        <div>
          <div className="w-12 h-12 rounded-full bg-[#39918d]/10 flex items-center justify-center text-[#39918d] mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="font-h2 text-2xl sm:text-3xl font-semibold text-[#0c2940] mb-2">
            Message received
          </h2>
          <p className="font-body text-[#3f6d67] text-sm sm:text-base leading-relaxed mb-5">
            Thank you, <span className="font-medium text-[#0c2940]">{formData.name}</span>. Your inquiry regarding <span className="font-medium text-[#0c2940]">{interestOptions.find(o => o.value === formData.interest)?.label || 'your project'}</span> has been delivered directly to Paige's inbox.
          </p>

          <div className="w-full bg-[#0c2940]/5 rounded-xl p-4 mb-4 border border-[#0c2940]/10">
            <div className="text-xs font-h3 uppercase tracking-wider text-[#3f6d67] mb-2 font-medium">
              Submission Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm font-body">
              <div>
                <span className="text-[#3f6d67]">Email:</span>{' '}
                <span className="text-[#0c2940] font-medium">{formData.email}</span>
              </div>
              {formData.organization && (
                <div>
                  <span className="text-[#3f6d67]">Organization:</span>{' '}
                  <span className="text-[#0c2940] font-medium">{formData.organization}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#0c2940]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="font-caption text-xs text-[#3f6d67]">
            Paige typically responds to inquiries within 24–48 business hours.
          </p>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#39918d] text-[#0c2940] hover:bg-[#39918d]/10 font-h3 text-xs sm:text-sm font-medium transition-colors cursor-pointer btn-hover-glow-teal"
          >
            <RefreshCw className="w-4 h-4 text-[#39918d]" />
            Send another message
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-[#ffffff] border border-[#0c2940]/10 rounded-2xl p-6 sm:p-8 lg:p-9 shadow-sm flex flex-col justify-between card-hover-pop">
      <div>
        <div className="mb-4">
          <span className="font-caption text-xs uppercase tracking-wider text-[#39918d] block mb-1">
            Direct Inquiry
          </span>
          <h2 className="font-h2 text-2xl sm:text-3xl font-semibold text-[#0c2940] tracking-tight">
            Send a message
          </h2>
          <p className="font-caption text-[#3f6d67] text-xs sm:text-sm mt-1">
            Share your project details below and we will tailor our response to your needs.
          </p>
        </div>

        <form id="contact-form" onSubmit={handleSubmit} noValidate className="space-y-3.5">
          {/* Row 1: Name and Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Name Field */}
            <div>
              <label 
                htmlFor="sender-name" 
                className="block font-h3 text-xs sm:text-sm font-medium text-[#0c2940] mb-1"
              >
                Name <span className="text-[#c57b4b] font-normal" aria-hidden="true">*</span>
              </label>
              <input
                id="sender-name"
                type="text"
                required
                aria-required="true"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-error' : undefined}
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (errors.name) setErrors({ ...errors, name: undefined });
                }}
                placeholder="Your Name"
                className={`w-full px-3.5 py-2.5 rounded-lg border ${
                  errors.name ? 'border-[#c57b4b] bg-[#c57b4b]/5' : 'border-[#0c2940]/20 hover:border-[#39918d]'
                } bg-white text-[#0c2940] placeholder:text-[#3f6d67]/50 font-body text-sm transition-colors focus:border-[#39918d] focus:ring-2 focus:ring-[#39918d]/20 focus:outline-none`}
              />
              {errors.name && (
                <p id="name-error" className="mt-1 text-xs text-[#c57b4b] font-body flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.name}
                </p>
              )}
            </div>

            {/* Email Field */}
            <div>
              <label 
                htmlFor="sender-email" 
                className="block font-h3 text-xs sm:text-sm font-medium text-[#0c2940] mb-1"
              >
                Email <span className="text-[#c57b4b] font-normal" aria-hidden="true">*</span>
              </label>
              <input
                id="sender-email"
                type="email"
                required
                aria-required="true"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (errors.email) setErrors({ ...errors, email: undefined });
                }}
                placeholder="name@company.com"
                className={`w-full px-3.5 py-2.5 rounded-lg border ${
                  errors.email ? 'border-[#c57b4b] bg-[#c57b4b]/5' : 'border-[#0c2940]/20 hover:border-[#39918d]'
                } bg-white text-[#0c2940] placeholder:text-[#3f6d67]/50 font-body text-sm transition-colors focus:border-[#39918d] focus:ring-2 focus:ring-[#39918d]/20 focus:outline-none`}
              />
              {errors.email && (
                <p id="email-error" className="mt-1 text-xs text-[#c57b4b] font-body flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          {/* Row 2: Organization and Interest */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Organization Field */}
            <div>
              <label 
                htmlFor="sender-organization" 
                className="block font-h3 text-xs sm:text-sm font-medium text-[#0c2940] mb-1"
              >
                Organization
              </label>
              <input
                id="sender-organization"
                type="text"
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                placeholder="Company or Institution"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#0c2940]/20 hover:border-[#39918d] bg-white text-[#0c2940] placeholder:text-[#3f6d67]/50 font-body text-sm transition-colors focus:border-[#39918d] focus:ring-2 focus:ring-[#39918d]/20 focus:outline-none"
              />
            </div>

            {/* Interest Dropdown */}
            <div>
              <label 
                htmlFor="sender-interest" 
                className="block font-h3 text-xs sm:text-sm font-medium text-[#0c2940] mb-1"
              >
                I'm interested in <span className="text-[#c57b4b] font-normal" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <select
                  id="sender-interest"
                  required
                  aria-required="true"
                  aria-invalid={!!errors.interest}
                  aria-describedby={errors.interest ? 'interest-error' : undefined}
                  value={formData.interest}
                  onChange={(e) => {
                    setFormData({ ...formData, interest: e.target.value });
                    if (errors.interest) setErrors({ ...errors, interest: undefined });
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-lg border ${
                    errors.interest ? 'border-[#c57b4b] bg-[#c57b4b]/5' : 'border-[#0c2940]/20 hover:border-[#39918d]'
                  } bg-white text-[#0c2940] font-body text-sm transition-colors focus:border-[#39918d] focus:ring-2 focus:ring-[#39918d]/20 focus:outline-none appearance-none cursor-pointer pr-10`}
                >
                  {interestOptions.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.value === ''}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#3f6d67]">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                  </svg>
                </div>
              </div>
              {errors.interest && (
                <p id="interest-error" className="mt-1 text-xs text-[#c57b4b] font-body flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.interest}
                </p>
              )}
            </div>
          </div>

          {/* Message Field */}
          <div>
            <label 
              htmlFor="sender-message" 
              className="block font-h3 text-xs sm:text-sm font-medium text-[#0c2940] mb-1"
            >
              Message <span className="text-[#c57b4b] font-normal" aria-hidden="true">*</span>
            </label>
            <textarea
              id="sender-message"
              rows={3}
              required
              aria-required="true"
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? 'message-error' : undefined}
              value={formData.message}
              onChange={(e) => {
                setFormData({ ...formData, message: e.target.value });
                if (errors.message) setErrors({ ...errors, message: undefined });
              }}
              placeholder="Tell us about your event, audience, timeline, or consultation goals..."
              className={`w-full px-3.5 py-2.5 rounded-lg border ${
                errors.message ? 'border-[#c57b4b] bg-[#c57b4b]/5' : 'border-[#0c2940]/20 hover:border-[#39918d]'
              } bg-white text-[#0c2940] placeholder:text-[#3f6d67]/50 font-body text-sm transition-colors focus:border-[#39918d] focus:ring-2 focus:ring-[#39918d]/20 focus:outline-none resize-none`}
            />
            {errors.message ? (
              <p id="message-error" className="mt-1 text-xs text-[#c57b4b] font-body flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.message}
              </p>
            ) : (
              <p className="mt-1 text-xs font-caption text-[#3f6d67]">
                Please include preferred dates if planning an in-person event.
              </p>
            )}
          </div>
        </form>
      </div>

      {/* Bottom Submit Action */}
      <div className="pt-4 border-t border-[#0c2940]/10 mt-4 flex items-center justify-between">
        <button
          form="contact-form"
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto min-w-[170px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-[#0c2940] hover:bg-[#3f6d67] text-[#ffffff] font-h3 text-sm font-medium shadow-sm cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-[#39918d] btn-hover-glow-navy"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4 text-[#f8c51c]" />
              <span>Send Message</span>
            </>
          )}
        </button>

        <span className="font-caption text-xs text-[#3f6d67] hidden sm:inline">
          Guaranteed confidential reply
        </span>
      </div>
    </div>
  );
}
