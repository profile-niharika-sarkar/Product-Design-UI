import React, { useState } from 'react';
import { SOLUTIONS } from '../data/vervotechData';
import { NavRoute } from '../types';
import { 
  Compass, 
  Layers, 
  Building2, 
  Cpu, 
  Network, 
  ArrowRight, 
  CheckCircle2, 
  ShieldAlert 
} from 'lucide-react';

interface SolutionsPageProps {
  initialAudience?: string;
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

const SOLUTION_ICONS: Record<string, React.ElementType> = {
  Compass,
  Layers,
  Building2,
  Cpu,
  Network,
};

export const SolutionsPage: React.FC<SolutionsPageProps> = ({ initialAudience, onOpenDemo, onNavigate }) => {
  const [selectedAudience, setSelectedAudience] = useState<string>(
    initialAudience || SOLUTIONS[0].id
  );

  const activeSolution = SOLUTIONS.find((s) => s.id === selectedAudience) || SOLUTIONS[0];
  const IconComponent = SOLUTION_ICONS[activeSolution.icon] || Compass;

  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16 text-left">
      {/* Page Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <Network className="w-3.5 h-3.5" />
          <span>Partner Solutions Architecture</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Purpose-Built for Every <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Travel Distribution Business Model.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Whether you run consumer booking search pages or wholesale B2B brokerage feeds, 
          Vervotech provides mapping infrastructure tailored to your exact operational requirements.
        </p>

        {/* Audience Selector Tabs */}
        <div className="pt-2 flex flex-wrap gap-2">
          {SOLUTIONS.map((sol) => (
            <button
              key={sol.id}
              onClick={() => setSelectedAudience(sol.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-medium transition-all ${
                selectedAudience === sol.id
                  ? 'bg-[#6366F1] text-white shadow-lg shadow-[#6366F1]/30 font-semibold'
                  : 'text-[#7C8493] hover:text-white glass-panel'
              }`}
            >
              {sol.title}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Audience Deep-Dive */}
      <div className="glass-panel p-8 sm:p-12 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 shadow-2xl space-y-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#6366F1]/20 text-[#D6D6FF]/80 flex items-center justify-center border border-[#6366F1]/40">
            <IconComponent className="w-7 h-7" />
          </div>
          <div>
            <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">
              {activeSolution.category}
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-white">
              {activeSolution.title}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Challenge */}
          <div className="p-6 rounded-2xl bg-[#040515] border border-rose-500/20 space-y-2">
            <div className="text-xs font-sans text-rose-400 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Operational Bottleneck</span>
            </div>
            <p className="text-sm text-[#D6D6FF] leading-relaxed">
              {activeSolution.challenge}
            </p>
          </div>

          {/* Solution */}
          <div className="p-6 rounded-2xl bg-[#2e305f]/60 border border-[#D6D6FF]/24 space-y-2">
            <div className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#D6D6FF]/80" />
              <span>Vervotech Architecture Solution</span>
            </div>
            <p className="text-sm text-[#D6D6FF] leading-relaxed">
              {activeSolution.solution}
            </p>
          </div>
        </div>

        {/* Benefits */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-sans text-[#7C8493] uppercase tracking-wider">
            Key Architectural Advantages:
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-[#D6D6FF]">
            {activeSolution.benefits.map((b, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-white/5 border border-[#2D313E] flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#D6D6FF]/80 shrink-0 mt-0.5" />
                <span>{b}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="pt-6 border-t border-[#2D313E] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[11px] font-sans text-[#D6D6FF]/80 uppercase">Ecosystem Benchmark</span>
            <div className="text-xl font-sans font-bold text-white">
              {activeSolution.stat} <span className="text-xs font-sans font-normal text-[#7C8493]">({activeSolution.statLabel})</span>
            </div>
          </div>

          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-[#6366F1]/30"
          >
            <span>SCHEDULE SOLUTION DEMO</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
