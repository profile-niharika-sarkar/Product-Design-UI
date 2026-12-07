import React from 'react';
import { NavRoute } from '../types';
import { 
  Layers, 
  ArrowRight, 
  CheckCircle2, 
  ShieldAlert, 
  Sparkles, 
  Split, 
  Coffee, 
  Eye, 
  Bed, 
  FileText 
} from 'lucide-react';

interface RoomMappingPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

export const RoomMappingPage: React.FC<RoomMappingPageProps> = ({ onOpenDemo, onNavigate }) => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-20 text-left">
      {/* Hero Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <Layers className="w-3.5 h-3.5" />
          <span>Vervotech Core Engine · Room Mapping</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Room Content. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Intelligently Connected Across Sources.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Connect and structure room-level accommodation information across sources. 
          Vervotech deconstructs messy supplier room descriptions into standardized categories, bedding configurations, views, and meal plans.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all shadow-lg shadow-[#6366F1]/30 flex items-center gap-2 cursor-pointer"
          >
            <span>BOOK A ROOM MAPPING DEMO</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('profit-maximizer')}
            className="px-5 py-3.5 rounded-xl text-xs font-medium text-[#D6D6FF] hover:text-white glass-panel transition-colors"
          >
            Explore Profit Maximizer &rarr;
          </button>
        </div>
      </div>

      {/* Exploded Taxonomy Visualization */}
      <div className="glass-panel p-6 sm:p-10 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 shadow-2xl space-y-8">
        <div className="space-y-1">
          <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">Granular Attribute Decomposition</span>
          <h3 className="text-xl sm:text-2xl font-heading font-semibold text-white">
            Deconstructing Unstructured Supplier Room Strings
          </h3>
          <p className="text-xs sm:text-sm text-[#D6D6FF]">
            Suppliers describe rooms using non-standard strings. Vervotech standardizes them into 5 distinct dimensions:
          </p>
        </div>

        {/* 5 Dimensions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-2xl bg-[#040515] border border-[#2D313E] space-y-2">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1]/20 text-[#D6D6FF]/80 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-white">Room Category</div>
            <p className="text-[11px] text-[#7C8493]">Standard, Deluxe, Executive, Suite, Villa, Penthouse</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#040515] border border-[#2D313E] space-y-2">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1]/20 text-[#D6D6FF]/80 flex items-center justify-center">
              <Bed className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-white">Bed Configuration</div>
            <p className="text-[11px] text-[#7C8493]">1 King, 2 Twin, Queen, Double, Rollaway, Sofa Bed</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#040515] border border-[#2D313E] space-y-2">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1]/20 text-[#8D8FF8] flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-white">View Taxonomy</div>
            <p className="text-[11px] text-[#7C8493]">Sea View, City View, Garden View, Mountain View, Pool View</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#040515] border border-[#2D313E] space-y-2">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1]/20 text-amber-400 flex items-center justify-center">
              <Coffee className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-white">Board &amp; Meal Plan</div>
            <p className="text-[11px] text-[#7C8493]">Room Only (RO), Bed &amp; Breakfast (BB), Half Board (HB), All Inclusive (AI)</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#040515] border border-[#2D313E] space-y-2">
            <div className="w-8 h-8 rounded-lg bg-[#6366F1]/20 text-sky-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-white">Cancellation Policy</div>
            <p className="text-[11px] text-[#7C8493]">Non-refundable, Free Cancellation with deadline timestamp</p>
          </div>
        </div>

        {/* Real Example */}
        <div className="p-5 rounded-2xl bg-[#2e305f]/40 border border-[#6366F1]/30 space-y-3">
          <div className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">
            Live Transformation Sample
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
            <div className="p-3 rounded-xl bg-[#040515] border border-[#2D313E] space-y-1">
              <span className="text-[#7C8493] uppercase text-[10px] block">Incoming Supplier String</span>
              <span className="text-rose-300 font-medium">&quot;DLX_KNG_OCN_BB_NONREF&quot;</span>
            </div>
            <div className="p-3 rounded-xl bg-[#040515] border border-[#D6D6FF]/32 space-y-1">
              <span className="text-[#8D8FF8] uppercase text-[10px] block">Vervotech Standardized Master Attributes</span>
              <span className="text-white font-medium">Deluxe Room · 1 King Bed · Ocean View · Breakfast Included · Non-Refundable</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
