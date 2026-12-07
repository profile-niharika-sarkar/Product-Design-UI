import React, { useState } from 'react';
import { MapPin, Search, Calendar, Award, Building, ExternalLink } from 'lucide-react';
import { STATE_GRANTS } from '../data/fundingData';

export const StateGrantDirectory: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState<string | null>(null);

  const filteredGrants = STATE_GRANTS.filter(
    (g) =>
      g.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.programName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.notes.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-[#ffffff] text-[#0c2940] rounded-xl p-6 sm:p-8 md:p-10 shadow-xl border-t-4 border-[#39918d] max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded bg-[#39918d]/20 text-[#0c2940]">
              <MapPin className="w-5 h-5 text-[#39918d]" />
            </span>
            <span className="font-montserrat text-xs uppercase font-bold tracking-wider text-[#39918d]">
              State-by-State Workforce Directory
            </span>
          </div>
          <h2 className="font-montserrat text-2xl sm:text-3xl font-bold text-[#0c2940] mt-1">
            Featured State Credential Grants
          </h2>
          <p className="font-roboto text-sm text-[#3f6d67] mt-1">
            Detailed breakdown of programs cited in the infographic (Ohio TechCred, Michigan Going PRO, California ETP, Iowa 260F, and Idaho LAUNCH).
          </p>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search state or program..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs font-roboto border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#39918d] focus:border-transparent"
          />
        </div>
      </div>

      {/* Grant Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
        {filteredGrants.map((grant) => {
          const isSelected = selectedState === grant.state;
          return (
            <article
              key={grant.state}
              onClick={() => setSelectedState(isSelected ? null : grant.state)}
              className={`rounded-xl border p-5 transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#39918d] bg-[#f0f7f7] shadow-md ring-2 ring-[#39918d]/30'
                  : 'border-gray-200 bg-white hover:border-[#39918d]/60 hover:shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="bg-[#0c2940] text-[#f8c51c] font-montserrat font-bold text-xs px-2.5 py-1 rounded">
                    {grant.state}
                  </span>
                  <h3 className="font-montserrat text-lg font-bold text-[#0c2940]">
                    {grant.programName}
                  </h3>
                </div>
              </div>

              {/* Coverage Highlight */}
              <div className="bg-[#fbf8f3] border-l-2 border-[#c57b4b] p-2.5 rounded-r my-3">
                <span className="font-montserrat text-[11px] font-bold uppercase tracking-wider text-[#c57b4b] block">
                  Reimbursement Cap
                </span>
                <span className="font-inter font-bold text-sm text-[#0c2940]">
                  {grant.coverage}
                </span>
              </div>

              <div className="space-y-2 text-xs font-roboto text-[#3f6d67] mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#39918d] shrink-0" />
                  <span>
                    <strong>Cycle:</strong> {grant.frequency}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-3.5 h-3.5 text-[#39918d] shrink-0" />
                  <span>
                    <strong>Eligibility:</strong> {grant.eligibleEntities}
                  </span>
                </div>
              </div>

              <p className="font-roboto text-xs text-[#0c2940]/90 leading-relaxed border-t border-gray-100 pt-2.5">
                {grant.notes}
              </p>

              {grant.websiteHint && (
                <div className="mt-3 pt-2 flex items-center justify-between text-[11px] font-montserrat text-[#39918d] font-semibold">
                  <span>Portal: {grant.websiteHint}</span>
                  <span className="underline flex items-center gap-1">
                    Details <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Advice Callout */}
      <div className="mt-8 bg-[#0c2940] text-white p-5 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="font-open-sans italic text-xs text-white/80">
          Not in Ohio, Michigan, California, Iowa, or Idaho? Nearly every state maintains equivalent WIOA and Incumbent Worker Training (IWT) grants.
        </p>
        <span className="shrink-0 bg-[#f8c51c] text-[#0c2940] font-montserrat text-xs font-bold px-3 py-1.5 rounded">
          Contact State Workforce Board
        </span>
      </div>
    </div>
  );
};
