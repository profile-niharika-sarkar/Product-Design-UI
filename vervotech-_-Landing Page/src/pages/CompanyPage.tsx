import React from 'react';
import { NavRoute } from '../types';
import { 
  Building2, 
  ArrowRight, 
  ShieldCheck, 
  Globe, 
  Award, 
  Users, 
  Target, 
  Zap, 
  CheckCircle2 
} from 'lucide-react';

interface CompanyPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

const VALUES = [
  {
    title: 'Customer-First Accuracy',
    desc: 'We treat mapping accuracy as non-negotiable. 99.9% is not a marketing phrase; it is our verified contractual SLA standard.',
  },
  {
    title: 'Continuous Innovation',
    desc: 'Travel content is constantly evolving. Our engineering team continuously refines NLP models to handle new supplier taxonomies.',
  },
  {
    title: 'Enterprise Integrity',
    desc: 'We operate with absolute transparency, strict data confidentiality, and secure infrastructure trusted by global travel leaders.',
  },
  {
    title: 'Ecosystem Connectivity',
    desc: 'We believe travel distribution works best when systems are connected smoothly, reducing operational friction across the globe.',
  },
];

export const CompanyPage: React.FC<CompanyPageProps> = ({ onOpenDemo, onNavigate }) => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-20 text-left">
      {/* Page Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <Building2 className="w-3.5 h-3.5" />
          <span>About Vervotech Technologies</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Powering the Infrastructure <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            of Global Travel Distribution.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Founded by travel technology veterans, Vervotech was built to solve the single largest operational inefficiency in accommodation distribution: 
          disparate, unstandardized hotel and room data across suppliers.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={onOpenDemo}
            className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all shadow-lg shadow-[#6366F1]/30 flex items-center gap-2 cursor-pointer"
          >
            <span>CONNECT WITH OUR TEAM</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('hotel-mapping')}
            className="px-5 py-3.5 rounded-xl text-xs font-medium text-[#D6D6FF] hover:text-white glass-panel transition-colors"
          >
            Explore Platform &rarr;
          </button>
        </div>
      </div>

      {/* Mission & Vision Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass-panel p-8 sm:p-10 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6366F1]/20 text-[#D6D6FF]/80 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-heading font-semibold text-white">Our Mission</h2>
          <p className="text-sm text-[#D6D6FF] leading-relaxed">
            To provide travel businesses with intelligent, autonomous accommodation content infrastructure that completely eliminates manual catalog mapping, prevents duplicate hotel listings, and optimizes commercial distribution at scale.
          </p>
        </div>

        <div className="glass-panel p-8 sm:p-10 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/90 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6366F1]/20 text-[#D6D6FF]/80 flex items-center justify-center">
            <Globe className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-heading font-semibold text-white">Our Global Reach</h2>
          <p className="text-sm text-[#D6D6FF] leading-relaxed">
            Operating from headquarters in Pune, India with commercial offices in London and Singapore, Vervotech powers accommodation mapping for online travel agencies, bedbanks, and travel aggregators in more than 190 countries worldwide.
          </p>
        </div>
      </div>

      {/* Core Values */}
      <div className="space-y-8">
        <div className="space-y-2">
          <span className="text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">How We Work</span>
          <h2 className="text-3xl font-heading font-semibold text-white">Our Guiding Values</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {VALUES.map((val, idx) => (
            <div
              key={idx}
              className="glass-panel p-6 rounded-2xl border border-[#2D313E] bg-[#0a0c22]/80 space-y-3"
            >
              <div className="text-xs font-sans text-[#D6D6FF]/80">0{idx + 1}.</div>
              <h3 className="text-base font-heading font-semibold text-white">{val.title}</h3>
              <p className="text-xs text-[#7C8493] leading-relaxed">{val.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Global Locations Strip */}
      <div className="p-8 rounded-3xl glass-panel border border-[#2D313E] bg-[#040515] space-y-6">
        <h3 className="text-xl font-heading font-semibold text-white">Global Presence</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#D6D6FF]">
          <div className="space-y-1">
            <div className="font-semibold text-white text-sm">Pune Headquarters</div>
            <div className="text-[#7C8493]">Engineering, R&amp;D &amp; Core ML Ops</div>
            <div className="font-sans text-[#7C8493]">Pune, Maharashtra, India</div>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-white text-sm">London Office</div>
            <div className="text-[#7C8493]">European Enterprise Partnerships</div>
            <div className="font-sans text-[#7C8493]">London, United Kingdom</div>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-white text-sm">Singapore Hub</div>
            <div className="text-[#7C8493]">APAC Commercial &amp; Partner Success</div>
            <div className="font-sans text-[#7C8493]">Singapore</div>
          </div>
        </div>
      </div>
    </div>
  );
};
