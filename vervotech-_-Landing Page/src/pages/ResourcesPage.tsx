import React from 'react';
import { CASE_STUDIES, FAQS } from '../data/vervotechData';
import { NavRoute } from '../types';
import { 
  BookOpen, 
  ArrowRight, 
  TrendingUp, 
  FileText, 
  Terminal, 
  HelpCircle,
  ExternalLink
} from 'lucide-react';

interface ResourcesPageProps {
  onOpenDemo: () => void;
  onNavigate: (route: NavRoute) => void;
}

const ARTICLES = [
  {
    title: 'How AI-Driven Accommodation Mapping Prevents Traveler Checkout Drop-Off',
    date: 'March 2026',
    readTime: '6 min read',
    category: 'Conversion Optimization',
    desc: 'An architectural deep-dive into how duplicate property listings confuse consumers and how canonical master IDs lift booking completion rates.',
  },
  {
    title: 'The Hidden Cost of Room-Level Booking Mismatches in B2B Wholesale Distribution',
    date: 'February 2026',
    readTime: '8 min read',
    category: 'B2B Wholesale',
    desc: 'Why conflicting room descriptions between bedbanks and OTAs lead to expensive post-booking dispute claims and how NLP taxonomy solves it.',
  },
  {
    title: 'Benchmarking Mapping Latency: Scaling Find Match API to 50M Daily Queries',
    date: 'January 2026',
    readTime: '10 min read',
    category: 'Engineering & Infrastructure',
    desc: 'Engineering principles behind achieving sub-40ms response latency on real-time travel search query spikes.',
  },
];

export const ResourcesPage: React.FC<ResourcesPageProps> = ({ onOpenDemo, onNavigate }) => {
  return (
    <div className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-20 text-left">
      {/* Page Header */}
      <div className="max-w-4xl space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans bg-[#D6D6FF]/8 text-[#D6D6FF]/80 border border-[#D6D6FF]/24">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Vervotech Knowledge &amp; Research</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white tracking-tight">
          Accommodation Intelligence <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#D6D6FF]/80 to-[#D6D6FF]/80">
            Insights &amp; Engineering Guides.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-[#D6D6FF] leading-relaxed max-w-3xl">
          Explore case studies, technical whitepapers, integration documentation, and architectural guides 
          from the engineers behind Vervotech’s accommodation content platform.
        </p>
      </div>

      {/* Case Studies Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#2D313E]">
          <h2 className="text-2xl font-heading font-semibold text-white">
            Customer Case Studies
          </h2>
          <span className="text-xs font-sans text-[#D6D6FF]/80">Verified Travel Leaders</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {CASE_STUDIES.map((cs) => (
            <div
              key={cs.id}
              className="glass-panel p-7 rounded-3xl border border-[#2D313E] bg-[#0b0e26]/85 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <span className="text-[11px] font-sans text-[#D6D6FF]/80 uppercase tracking-wider block">
                  {cs.clientType}
                </span>
                <h3 className="text-lg font-heading font-semibold text-white">
                  {cs.headline}
                </h3>
                <p className="text-xs text-[#D6D6FF] leading-relaxed">
                  {cs.summary}
                </p>

                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#040515] border border-[#2D313E] text-center mt-3">
                  {cs.metrics.map((m, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="font-sans text-base font-bold text-white">{m.value}</div>
                      <div className="text-[9px] text-[#7C8493] leading-tight">{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#2D313E] text-xs text-[#D6D6FF] italic border-l-2 border-[#6366F1] pl-3">
                &ldquo;{cs.quote}&rdquo;
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Articles & Insights */}
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#2D313E]">
          <h2 className="text-2xl font-heading font-semibold text-white">
            Technical Insights &amp; Whitepapers
          </h2>
          <span className="text-xs font-sans text-[#D6D6FF]/80">Published Research</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ARTICLES.map((art, idx) => (
            <div
              key={idx}
              className="glass-panel p-6 rounded-2xl border border-[#2D313E] bg-[#0b0e26]/80 hover:border-[#D6D6FF]/32 transition-all flex flex-col justify-between group space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#7C8493]">
                  <span className="text-[#D6D6FF]/80 font-sans">{art.category}</span>
                  <span>{art.readTime}</span>
                </div>
                <h3 className="text-base font-heading font-semibold text-white group-hover:text-[#D6D6FF]/80 transition-colors">
                  {art.title}
                </h3>
                <p className="text-xs text-[#D6D6FF] leading-relaxed">
                  {art.desc}
                </p>
              </div>

              <div className="pt-4 border-t border-[#2D313E] flex items-center justify-between text-xs">
                <span className="text-[#7C8493] font-sans text-[11px]">{art.date}</span>
                <span className="text-[#D6D6FF]/80 font-medium group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                  Read Article &rarr;
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Developer API Documentation Banner */}
      <div className="p-8 sm:p-10 rounded-3xl glass-panel border border-[#2D313E] bg-[#0f112c] flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-sans text-[#D6D6FF]/80 uppercase tracking-wider">
            <Terminal className="w-4 h-4" />
            <span>Developer Sandbox &amp; Documentation</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-heading font-semibold text-white">
            Ready to integrate Vervotech RESTful APIs?
          </h3>
          <p className="text-xs sm:text-sm text-[#D6D6FF] max-w-xl">
            Access OpenAPI specs, SDKs for Node.js, Python, and Java, sample response payloads, and sandbox API keys.
          </p>
        </div>

        <button
          onClick={onOpenDemo}
          className="px-6 py-3.5 rounded-xl font-heading font-semibold text-xs text-white bg-[#6366F1] hover:bg-[#6463d7] transition-all whitespace-nowrap shadow-lg shadow-[#6366F1]/30"
        >
          REQUEST DEVELOPER API ACCESS
        </button>
      </div>
    </div>
  );
};
