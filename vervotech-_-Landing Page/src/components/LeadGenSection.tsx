import React from 'react';
import { CheckCircle } from 'lucide-react';
import { DemoForm } from './DemoForm';
import { SceneVisual } from './SceneVisual';

interface LeadGenSectionProps {
  onSuccess?: () => void;
}

export const LeadGenSection: React.FC<LeadGenSectionProps> = ({ onSuccess }) => (
  <section id="demo-section" className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8" aria-labelledby="demo-heading">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[540px] opacity-60">
      <SceneVisual scene="portal" className="h-full w-full" label="Luminous violet portal to connect a travel ecosystem" />
    </div>

    <div className="glass-panel relative overflow-hidden rounded-3xl bg-[#0a0c22]/90 p-6 shadow-2xl backdrop-blur-xl sm:p-10 lg:p-14">
      <div className="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-[#6366F1] via-[#D6D6FF]/80 to-[#6366F1]" />
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 text-left lg:col-span-5">
          <p className="inline-flex rounded-full border border-[#6366F1]/30 bg-[#6366F1]/10 px-3 py-1 text-xs text-[#D6D6FF]/80">
            CONVERSION PORTAL
          </p>
          <h2 id="demo-heading" className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
            Connect Your Travel Ecosystem.
          </h2>
          <p className="text-sm leading-relaxed text-[#D6D6FF] sm:text-base">
            Tell us about your business and the accommodation content workflows you want to connect.
          </p>
          <ul className="space-y-3 text-sm text-[#D6D6FF]">
            <li className="flex items-start gap-2.5">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D6D6FF]/80" />
              <span>Share your hotel and room mapping requirements.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D6D6FF]/80" />
              <span>Discuss supplier content and distribution workflows.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D6D6FF]/80" />
              <span>Explore the capabilities relevant to your business.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[#2D313E] bg-[#040515]/90 p-5 sm:p-8 lg:col-span-7">
          <DemoForm onSuccess={onSuccess} />
        </div>
      </div>
    </div>
  </section>
);
