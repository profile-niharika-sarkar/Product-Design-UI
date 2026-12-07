import React, { useState } from 'react';
import { NavRoute } from '../types';
import { 
  DollarSign, 
  ArrowRight, 
  CheckCircle2, 
  HelpCircle, 
  Sliders, 
  Zap, 
  Building2, 
  ShieldCheck 
} from 'lucide-react';

interface PricingPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onOpenDemo, onNavigate }) => {
  const [estimatedProperties, setEstimatedProperties] = useState<number>(100000);

  const calculateTier = (props: number) => {
    if (props <= 50000) return 'Growth Tier';
    if (props <= 250000) return 'Scale Tier';
    return 'Global Enterprise Tier';
  };

  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16 text-left">
      {/* Page Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <DollarSign className="w-3.5 h-3.5" />
          <span>Transparent Enterprise Pricing</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Flexible Pricing Tailored to <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Your Catalog &amp; Query Volume.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          We offer usage-based volume pricing designed for growing travel startups and global travel enterprises alike. 
          Pay only for active mapped inventory and query throughput.
        </p>
      </div>

      {/* Interactive Volume Estimator */}
      <div className="glass-panel p-6 sm:p-10 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#2D313E]">
          <div>
            <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">Volume Estimator</span>
            <h3 className="text-xl font-heading font-semibold text-white">
              Estimate Your Recommended Platform Tier
            </h3>
          </div>
          <span className="px-4 py-1.5 rounded-full text-xs font-sans font-semibold bg-[#6366F1]/30 text-[#D6D6FF]/80 border border-[#6366F1]/40">
            Recommended: {calculateTier(estimatedProperties)}
          </span>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-sans">
            <span className="text-[#7C8493]">Total Hotel Catalog Size:</span>
            <span className="text-xl font-bold text-white font-sans">
              {estimatedProperties.toLocaleString()} Properties
            </span>
          </div>

          <input
            type="range"
            min="10000"
            max="1500000"
            step="10000"
            value={estimatedProperties}
            onChange={(e) => setEstimatedProperties(Number(e.target.value))}
            className="w-full h-2 bg-[#2e305f] rounded-lg appearance-none cursor-pointer accent-[#D6D6FF]/80"
          />

          <div className="flex justify-between text-[10px] font-sans text-[#7C8493]">
            <span>10k Properties</span>
            <span>250k Properties</span>
            <span>750k Properties</span>
            <span>1.5M+ (Global Tier)</span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#2D313E]">
          <div className="text-xs text-[#D6D6FF]">
            Includes both <strong>Hotel Mapping</strong> and optional <strong>Room Mapping</strong> with dedicated technical onboarding.
          </div>
          <button
            onClick={onOpenDemo}
            className="px-6 py-3 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all whitespace-nowrap shadow-md shadow-[#6366F1]/25 cursor-pointer"
          >
            REQUEST CUSTOM VOLUME QUOTE
          </button>
        </div>
      </div>

      {/* 3 Tier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Tier 1: Growth */}
        <div className="glass-panel p-8 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/80 space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="text-xs font-sans text-[#7C8493] uppercase tracking-wider block">Startup &amp; Boutique OTAs</span>
            <h3 className="text-2xl font-heading font-semibold text-white">Growth Plan</h3>
            <p className="text-xs text-[#D6D6FF] leading-relaxed">
              Designed for regional online travel agencies and emerging wholesalers connecting 3 to 10 supplier feeds.
            </p>
            <div className="pt-2 text-xs font-sans text-[#D6D6FF]/80">Up to 50,000 Mapped Hotels</div>

            <div className="space-y-2 pt-2 text-xs text-[#D6D6FF] border-t border-[#2D313E]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Core Hotel Mapping Engine</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>RESTful Mapping API</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Daily Delta Synchronization</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Standard Support SLA</span>
              </div>
            </div>
          </div>

          <button
            onClick={onOpenDemo}
            className="w-full py-3 rounded-xl font-heading font-semibold text-xs text-white bg-white/10 hover:bg-white/15 transition-colors"
          >
            Contact for Growth Pricing
          </button>
        </div>

        {/* Tier 2: Scale (Highlighted) */}
        <div className="glass-panel p-8 rounded-3xl border border-[#D6D6FF]/32 bg-[#0f112c] space-y-6 flex flex-col justify-between relative shadow-2xl shadow-[#6366F1]/20">
          <div className="absolute top-0 right-8 -translate-y-1/2 px-3 py-1 rounded-full text-[10px] font-sans uppercase font-bold bg-[#D6D6FF]/80 text-[#040515]">
            Most Popular
          </div>

          <div className="space-y-4">
            <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider block">Bedbanks &amp; Mid-Market OTAs</span>
            <h3 className="text-2xl font-heading font-semibold text-white">Scale Plan</h3>
            <p className="text-xs text-[#D6D6FF] leading-relaxed">
              For high-growth travel distributors connecting up to 35 supplier feeds and needing granular room mapping.
            </p>
            <div className="pt-2 text-xs font-sans text-[#D6D6FF]/80">Up to 250,000 Mapped Hotels</div>

            <div className="space-y-2 pt-2 text-xs text-[#D6D6FF] border-t border-[#2D313E]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Hotel Mapping &amp; Room Mapping</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Find Match API with &lt;40ms latency</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Extranet &amp; Brand Mapping</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Priority 99.9% Mapping SLA</span>
              </div>
            </div>
          </div>

          <button
            onClick={onOpenDemo}
            className="w-full py-3 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-colors shadow-lg shadow-[#6366F1]/30"
          >
            Request Scale Proposal
          </button>
        </div>

        {/* Tier 3: Enterprise */}
        <div className="glass-panel p-8 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/80 space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="text-xs font-sans text-[#7C8493] uppercase tracking-wider block">Global Distribution Networks</span>
            <h3 className="text-2xl font-heading font-semibold text-white">Enterprise Plan</h3>
            <p className="text-xs text-[#D6D6FF] leading-relaxed">
              Unlimited catalog scale, high-throughput On-the-Fly APIs, Profit Maximizer, and Zeal Connect automation.
            </p>
            <div className="pt-2 text-xs font-sans text-[#D6D6FF]/80">1,000,000+ Mapped Hotels (Unlimited)</div>

            <div className="space-y-2 pt-2 text-xs text-[#D6D6FF] border-t border-[#2D313E]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Full Platform Suite Included</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Profit Maximizer Commercial Analytics</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Custom Feeds &amp; On-the-Fly Mapping</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D6D6FF]/80" />
                <span>Dedicated Solutions Architect &amp; 24/7 SLA</span>
              </div>
            </div>
          </div>

          <button
            onClick={onOpenDemo}
            className="w-full py-3 rounded-xl font-heading font-semibold text-xs text-white bg-white/10 hover:bg-white/15 transition-colors"
          >
            Speak with Enterprise Sales
          </button>
        </div>
      </div>
    </div>
  );
};
