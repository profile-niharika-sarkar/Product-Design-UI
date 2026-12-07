import React from 'react';
import { NavRoute } from '../types';
import { 
  Building2, 
  ArrowRight, 
  CheckCircle2, 
  Database, 
  Cpu, 
  ShieldCheck, 
  Globe, 
  Zap, 
  FileText 
} from 'lucide-react';

interface SuppliersPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

const GLOBAL_SUPPLIERS = [
  { name: 'Hotelbeds', category: 'Global Bedbank', coverage: '300,000+ Hotels', format: 'REST / XML / Daily Sync' },
  { name: 'Expedia Partner Solutions', category: 'OTA Network', coverage: '500,000+ Properties', format: 'Rapid API / Delta Feeds' },
  { name: 'WebBeds', category: 'Global Wholesaler', coverage: '400,000+ Hotels', format: 'sFTP Batch / JSON Stream' },
  { name: 'Sabre Hospitality', category: 'Global GDS', coverage: '150,000+ Chain Properties', format: 'OTA 2014 XML' },
  { name: 'Agoda Strategic Feed', category: 'Asian & Global Supply', coverage: '450,000+ Properties', format: 'Direct Push / GraphQL' },
  { name: 'Amadeus Hospitality', category: 'Global GDS', coverage: '200,000+ Chain Properties', format: 'GDS Stream' },
  { name: 'Priceline Partner Network', category: 'OTA Inventory', coverage: '350,000+ Hotels', format: 'REST API' },
  { name: 'Restel Hotels', category: 'European Wholesaler', coverage: '120,000+ Properties', format: 'XML Feed' },
  { name: 'RateHawk (Emerging Travel)', category: 'B2B Hotel Wholesaler', coverage: '250,000+ Hotels', format: 'Daily Catalog Sync' },
  { name: 'DerbySoft Connectivity', category: 'Switch & Direct Chains', coverage: '180,000+ Hotels', format: 'Real-time Switch' },
  { name: 'Travelport', category: 'Global GDS', coverage: '160,000+ Properties', format: 'Universal API' },
  { name: 'DidaTravel', category: 'APAC Wholesaler', coverage: '220,000+ Properties', format: 'Fast Pull API' },
];

export const SuppliersPage: React.FC<SuppliersPageProps> = ({ onOpenDemo, onNavigate }) => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16 text-left">
      {/* Page Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <Globe className="w-3.5 h-3.5" />
          <span>Vervotech Supplier Partner Network</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          600+ Accommodation Feeds. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Pre-Integrated and Continuously Mapped.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Connect your existing supplier feeds in hours instead of months. Vervotech supports all major global bedbanks, 
          wholesalers, GDS providers, and direct extranet feeds out of the box with zero custom development.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all shadow-lg shadow-[#6366F1]/30 flex items-center gap-2 cursor-pointer"
          >
            <span>CHECK YOUR SUPPLIERS</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('hotel-mapping')}
            className="px-5 py-3.5 rounded-xl text-xs font-medium text-[#D6D6FF] hover:text-white glass-panel transition-colors"
          >
            Explore Hotel Mapping Engine &rarr;
          </button>
        </div>
      </div>

      {/* Supplier Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#2D313E]">
          <h2 className="text-xl font-heading font-semibold text-white">
            Supported Supplier Feeds &amp; Protocols
          </h2>
          <span className="text-xs font-sans text-[#D6D6FF]/80">600+ Total Ingest Connectors</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {GLOBAL_SUPPLIERS.map((sup, idx) => (
            <div
              key={idx}
              className="glass-panel p-5 rounded-2xl border border-[#2D313E] bg-[#0b0e26]/80 hover:border-[#D6D6FF]/32 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-heading font-semibold text-sm text-white">{sup.name}</span>
                <span className="text-[10px] font-sans text-[#8D8FF8] bg-[#2E355F]/40 px-2 py-0.5 rounded border border-[#6376F1]/20">
                  Pre-Mapped
                </span>
              </div>
              <div className="text-xs text-[#7C8493]">{sup.category}</div>
              <div className="pt-2 border-t border-[#2D313E] flex items-center justify-between text-[11px] font-sans text-[#D6D6FF]">
                <span>{sup.coverage}</span>
                <span className="text-[#D6D6FF]/80">{sup.format}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Supplier Onboarding Box */}
      <div className="p-8 sm:p-10 rounded-3xl glass-panel border border-[#2D313E] bg-gradient-to-r from-[#0f112c] via-[#2e305f] to-[#0f112c] flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="text-2xl font-heading font-semibold text-white">
            Have a proprietary or regional supplier feed?
          </h3>
          <p className="text-xs sm:text-sm text-[#D6D6FF] max-w-xl">
            We onboard custom supplier formats and direct chain extranet feeds with guaranteed turnaround times. 
            Test your feeds in our developer sandbox.
          </p>
        </div>

        <button
          onClick={onOpenDemo}
          className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all whitespace-nowrap shadow-lg shadow-[#6366F1]/30"
        >
          REQUEST SUPPLIER AUDIT
        </button>
      </div>
    </div>
  );
};
