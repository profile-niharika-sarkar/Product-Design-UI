import React from 'react';
import { NavRoute } from '../types';
import { 
  LineChart, 
  ArrowRight, 
  CheckCircle2, 
  TrendingUp, 
  Layers, 
  Building2, 
  DollarSign, 
  PieChart, 
  Search 
} from 'lucide-react';

interface ProfitMaximizerPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

export const ProfitMaximizerPage: React.FC<ProfitMaximizerPageProps> = ({ onOpenDemo, onNavigate }) => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-20 text-left">
      {/* Hero Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#8D8FF8]/10 text-[#8D8FF8] border border-[#8D8FF8]/30">
          <LineChart className="w-3.5 h-3.5" />
          <span>Vervotech Commercial Intelligence · Profit Maximizer</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Smarter Accommodation Decisions. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Maximize Margins on Mapped Content.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Explore commercial opportunities through accommodation content intelligence. 
          Vervotech Profit Maximizer provides visibility into supplier overlap, helps identify pricing discrepancies for identical rooms across connected feeds, and optimizes procurement margins.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all shadow-lg shadow-[#6366F1]/30 flex items-center gap-2 cursor-pointer"
          >
            <span>BOOK A PROFIT MAXIMIZER DEMO</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('hotel-mapping')}
            className="px-5 py-3.5 rounded-xl text-xs font-medium text-[#D6D6FF] hover:text-white glass-panel transition-colors"
          >
            Back to Hotel Mapping &rarr;
          </button>
        </div>
      </div>

      {/* Commercial Capabilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-[#2D313E] space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#2e305f] text-[#8D8FF8] flex items-center justify-center">
            <PieChart className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-white">Supplier Overlap Density</h3>
          <p className="text-xs text-[#D6D6FF] leading-relaxed">
            Gain transparent analytics on which suppliers duplicate each other in target destinations, helping you negotiate better commercial terms.
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-[#2D313E] space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#2e305f] text-[#D6D6FF]/80 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-white">Rate Discrepancy Audits</h3>
          <p className="text-xs text-[#D6D6FF] leading-relaxed">
            Compare mapped supplier net rates on the exact same room type and board basis, routing booking traffic to the most profitable supplier contract.
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-[#2D313E] space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#2e305f] text-[#D6D6FF]/80 flex items-center justify-center">
            <Search className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-white">Inventory Gap Discovery</h3>
          <p className="text-xs text-[#D6D6FF] leading-relaxed">
            Uncover uncontracted properties in key destination clusters where your current suppliers lack coverage, unlocking fresh inventory opportunities.
          </p>
        </div>
      </div>
    </div>
  );
};
