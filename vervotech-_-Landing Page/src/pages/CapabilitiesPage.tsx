import React from 'react';
import { CAPABILITIES } from '../data/vervotechData';
import { NavRoute } from '../types';
import { 
  Building2, 
  Layers, 
  LineChart, 
  Database, 
  Cpu, 
  History, 
  Zap, 
  CheckCircle2, 
  Sliders, 
  ShieldCheck,
  Search,
  Filter,
  ArrowRight
} from 'lucide-react';

interface CapabilitiesPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

const CAPABILITY_ICONS: Record<string, React.ElementType> = {
  'hotel-mapping': Building2,
  'room-mapping': Layers,
  'profit-maximizer': LineChart,
  'extranet-mapping': Database,
  'brand-mapping': Sliders,
  'sync-history': History,
  'mapping-api': Zap,
  'find-match-api': Search,
  'preferred-supplier': Filter,
  'on-the-fly-mapping': Zap,
  'zeal-connect': ShieldCheck,
};

export const CapabilitiesPage: React.FC<CapabilitiesPageProps> = ({ onOpenDemo, onNavigate }) => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16 text-left">
      {/* Page Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <Cpu className="w-3.5 h-3.5" />
          <span>Vervotech Platform Capabilities</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Complete Accommodation <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Intelligence Architecture.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Explore all verified capabilities across our accommodation mapping suite, from real-time Find Match APIs 
          and Brand Hierarchy mapping to post-booking Zeal Connect reconfirmation automation.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all shadow-lg shadow-[#6366F1]/30 flex items-center gap-2 cursor-pointer"
          >
            <span>SCHEDULE CAPABILITY DEMO</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Full Capabilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {CAPABILITIES.map((cap) => {
          const IconComponent = CAPABILITY_ICONS[cap.id] || Cpu;

          return (
            <div
              key={cap.id}
              className="glass-panel p-6 sm:p-7 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/85 hover:border-[#D6D6FF]/32 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-[#2e305f] text-[#D6D6FF]/80 flex items-center justify-center group-hover:scale-105 group-hover:bg-[#6366F1]/25 transition-all">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-sans text-[#7C8493]">
                    {cap.category}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-heading font-semibold text-white group-hover:text-[#D6D6FF]/80 transition-colors">
                    {cap.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#D6D6FF] leading-relaxed mt-2">
                    {cap.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-6 border-t border-[#2D313E] flex items-center justify-between text-xs">
                <span className="font-sans text-xs text-[#D6D6FF]/80 font-semibold">
                  {cap.highlight}
                </span>
                <span className="text-[11px] font-sans text-[#8D8FF8]">
                  {cap.verifiedStatus}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
