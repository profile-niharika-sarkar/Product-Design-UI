import React, { useState } from 'react';
import { NavRoute } from '../types';
import { 
  Building2, 
  ArrowRight, 
  CheckCircle2, 
  Layers, 
  Search, 
  ShieldCheck, 
  Database, 
  Cpu, 
  Compass,
  Zap,
  RefreshCw
} from 'lucide-react';

interface HotelMappingPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

export const HotelMappingPage: React.FC<HotelMappingPageProps> = ({ onOpenDemo, onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('Marina Bay Sands Singapore');
  const [testResult, setTestResult] = useState<any>({
    masterId: 'VT-SG-SIN-009124',
    name: 'Marina Bay Sands Singapore',
    address: '10 Bayfront Avenue, Singapore 018956',
    coordinates: '1.2834° N, 103.8607° E',
    matchConfidence: '99.98%',
    suppliersMatched: 14,
    status: 'Verified Master Identity',
  });

  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-20 text-left">
      {/* Hero Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <Building2 className="w-3.5 h-3.5" />
          <span>Vervotech Core Engine · Hotel Mapping</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          One Property. Multiple Sources. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            One Unified Master Identity.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Unify accommodation records across 600+ travel suppliers with 99.9% verified mapping accuracy. 
          Vervotech’s machine learning engine detects duplicate listings, harmonizes addresses, and eliminates catalog bloat in real time.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all shadow-lg shadow-[#6366F1]/30 flex items-center gap-2 cursor-pointer"
          >
            <span>BOOK A HOTEL MAPPING DEMO</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('room-mapping')}
            className="px-5 py-3.5 rounded-xl text-xs font-medium text-[#D6D6FF] hover:text-white glass-panel transition-colors"
          >
            Explore Room Mapping &rarr;
          </button>
        </div>
      </div>

      {/* Interactive Hotel Matcher Simulator */}
      <div className="glass-panel p-6 sm:p-10 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#2D313E]">
          <div>
            <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">Interactive Live Test</span>
            <h3 className="text-xl font-heading font-semibold text-white">
              Vervotech Find Match API Simulation
            </h3>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-sans bg-[#6376F1]/20 text-[#8D8FF8] border border-[#6376F1]/30">
            Average Latency: 38ms
          </span>
        </div>

        {/* Input Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C8493] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter hotel name or supplier string..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#040515] text-white text-sm border border-[#2D313E] focus:border-[#6366F1] focus:outline-none"
            />
          </div>
          <button
            onClick={() => {
              setTestResult({
                masterId: `VT-${Math.floor(100000 + Math.random() * 900000)}`,
                name: searchQuery,
                address: 'Standardized Global Address Verified',
                coordinates: 'Geo-Polygon Satellite Validated',
                matchConfidence: '99.96%',
                suppliersMatched: 12,
                status: 'Verified Master Identity',
              });
            }}
            className="px-5 py-3 rounded-xl text-xs font-heading font-semibold text-white bg-[#6366F1] hover:bg-[#6463d7] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Simulate API Match</span>
          </button>
        </div>

        {/* Result Card */}
        {testResult && (
          <div className="p-5 rounded-2xl bg-[#040515] border border-[#D6D6FF]/24 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-sans text-[#D6D6FF]/80 uppercase">Assigned Master ID</span>
                <div className="font-sans text-sm font-bold text-white">{testResult.masterId}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-sans text-[#7C8493]">Match Confidence:</span>
                <span className="text-xs font-sans font-bold text-[#8D8FF8] bg-[#2E355F]/40 px-2.5 py-1 rounded-md border border-[#6376F1]/30">
                  {testResult.matchConfidence}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white/5 space-y-1">
                <span className="text-[#7C8493] font-sans text-[10px] block">Property Canonical Name</span>
                <span className="text-white font-medium">{testResult.name}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 space-y-1">
                <span className="text-[#7C8493] font-sans text-[10px] block">Address Harmonization</span>
                <span className="text-[#D6D6FF]">{testResult.address}</span>
              </div>
              <div className="p-3 rounded-xl bg-white/5 space-y-1">
                <span className="text-[#7C8493] font-sans text-[10px] block">Connected Supplier Feeds</span>
                <span className="text-[#D6D6FF]/80 font-sans font-semibold">{testResult.suppliersMatched} Suppliers Consolidated</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Feature Deep Dive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-[#2D313E] space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#2e305f] text-[#D6D6FF]/80 flex items-center justify-center">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-white">Multi-Vector Machine Learning</h3>
          <p className="text-xs text-[#D6D6FF] leading-relaxed">
            Evaluates phonetic string tokens, geospatial bounding boxes, brand structures, and phone/postal numbers simultaneously.
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-[#2D313E] space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#2e305f] text-[#D6D6FF]/80 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-white">On-the-Fly Real-Time Mapping</h3>
          <p className="text-xs text-[#D6D6FF] leading-relaxed">
            Resolve unmapped properties on consumer search pages dynamically with sub-40ms response latency, preventing inventory gaps.
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-[#2D313E] space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#2e305f] text-[#8D8FF8] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-heading font-semibold text-white">Continuous Audit Governance</h3>
          <p className="text-xs text-[#D6D6FF] leading-relaxed">
            Automated anomaly detection constantly monitors supplier deltas and updates coordinates when properties rebrand or relocate.
          </p>
        </div>
      </div>
    </div>
  );
};
