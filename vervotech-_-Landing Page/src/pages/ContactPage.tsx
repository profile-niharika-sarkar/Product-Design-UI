import React from 'react';
import { DemoForm } from '../components/DemoForm';
import { Mail, Phone, MapPin, Globe, ShieldCheck, Clock, MessageSquare } from 'lucide-react';

export const ContactPage: React.FC = () => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16 text-left">
      {/* Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Get in Touch</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Connect with Our Accommodation <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Intelligence Specialists.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Whether you want a personalized product demonstration, an audit of duplicate listings across your suppliers, 
          or sandbox API credentials, our solutions engineering team is here to assist.
        </p>
      </div>

      {/* Grid: Contact Information & Embedded Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Office Locations & Details */}
        <div className="lg:col-span-5 space-y-8">
          <div className="glass-panel p-8 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 space-y-6">
            <h3 className="text-xl font-heading font-semibold text-white">Direct Communications</h3>

            <div className="space-y-4 text-xs text-[#D6D6FF]">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#D6D6FF]/80 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#7C8493] block text-[11px] font-sans uppercase">Sales &amp; Partnerships</span>
                  <a href="mailto:sales@vervotech.com" className="text-white hover:text-[#D6D6FF]/80 transition-colors">
                    sales@vervotech.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Globe className="w-4 h-4 text-[#D6D6FF]/80 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#7C8493] block text-[11px] font-sans uppercase">Engineering &amp; Support</span>
                  <a href="mailto:support@vervotech.com" className="text-white hover:text-[#D6D6FF]/80 transition-colors">
                    support@vervotech.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#8D8FF8] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#7C8493] block text-[11px] font-sans uppercase">Response SLA</span>
                  <span className="text-white">Under 24 hours (Monday to Friday, Global Coverage)</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#2D313E] space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#6366F1] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#7C8493] block text-[11px] font-sans uppercase">R&amp;D Headquarters</span>
                  <p className="text-white">
                    Vervotech Technologies Pvt. Ltd.<br />
                    Pune, Maharashtra, India
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#6366F1] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#7C8493] block text-[11px] font-sans uppercase">Commercial EMEA Office</span>
                  <p className="text-white">
                    London, United Kingdom
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#040515] border border-[#2D313E] text-xs text-[#7C8493] flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#D6D6FF]/80 shrink-0" />
            <span>All supplier discussions protected under standard enterprise NDA.</span>
          </div>
        </div>

        {/* Right: Lead Generation Form */}
        <div className="lg:col-span-7 glass-panel p-8 sm:p-10 rounded-3xl border border-[#2D313E] bg-[#0a0c22]/95 shadow-2xl space-y-6">
          <div className="space-y-1">
            <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">Book a Walkthrough</span>
            <h2 className="text-2xl font-heading font-semibold text-white">
              Request a Technical Demo
            </h2>
            <p className="text-xs text-[#D6D6FF]">
              Please provide your corporate details to schedule a live mapping walk-through.
            </p>
          </div>

          <DemoForm />
        </div>
      </div>
    </div>
  );
};
