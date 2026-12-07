import React, { useState } from 'react';
import { ClipboardCheck, Check, AlertCircle, Download, Share2 } from 'lucide-react';

interface ChecklistItem {
  id: string;
  category: 'Corporate' | 'Solopreneurs' | 'Public Sector' | 'Universal';
  title: string;
  description: string;
  questionForAdvisor: string;
  isCompleted: boolean;
}

const INITIAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    category: 'Universal',
    title: 'Consult Tax Advisor & Workforce Liaison',
    description: 'Ensure planned upskilling dates and entity classifications align with current tax year regulations.',
    questionForAdvisor: 'Does our current corporate/LLC entity structure permit non-taxable educational reimbursements under current IRS guidance?',
    isCompleted: false,
  },
  {
    id: 'chk-2',
    category: 'Corporate',
    title: 'Adopt Formal Written IRC Section 127 Plan Document',
    description: 'The IRS strictly mandates a separate written document outlining eligibility, non-discrimination tests, and reimbursement caps.',
    questionForAdvisor: 'Do we have an existing Section 127 plan document on file, or can we execute an updated addendum covering AI & technical credentials?',
    isCompleted: false,
  },
  {
    id: 'chk-3',
    category: 'Corporate',
    title: 'Verify State Workforce Grant Application Timing',
    description: 'Most state programs (e.g. Ohio TechCred, Michigan Going PRO) require grant approval BEFORE training courses commence.',
    questionForAdvisor: 'What is the upcoming submission window for our state training grant, and is our training partner on the approved vendor list?',
    isCompleted: false,
  },
  {
    id: 'chk-4',
    category: 'Corporate',
    title: 'Payroll Setup for W-2 Box 1 Exclusion & FICA Exemption',
    description: 'Qualified payments under $5,250 must not be included in W-2 Box 1 wages and are free of employer FICA taxes.',
    questionForAdvisor: 'Has our payroll processor configured the education reimbursement pay code to properly exempt FICA and federal withholding?',
    isCompleted: false,
  },
  {
    id: 'chk-5',
    category: 'Solopreneurs',
    title: 'Section 162 Skill Maintenance vs. New Trade Test',
    description: 'Deductibility on Schedule C requires that training maintains or improves existing skills, rather than qualifying for a new trade.',
    questionForAdvisor: 'How should we document course syllabi and business connection to substantiate Schedule C deduction under Treasury Reg § 1.162-5?',
    isCompleted: false,
  },
  {
    id: 'chk-6',
    category: 'Public Sector',
    title: 'Align with U.S. DOL AI Literacy & IT Directives',
    description: 'Ensure civil service upskilling is paired with municipal IT modernization line items and public governance frameworks.',
    questionForAdvisor: 'Can these training seats be billed under existing software procurement or enterprise modernization implementation line items?',
    isCompleted: false,
  },
];

export const AdvisorChecklist: React.FC = () => {
  const [items, setItems] = useState<ChecklistItem[]>(INITIAL_CHECKLIST);
  const [filter, setFilter] = useState<string>('All');

  const toggleItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isCompleted: !item.isCompleted } : item
      )
    );
  };

  const completedCount = items.filter((i) => i.isCompleted).length;
  const progressPercent = Math.round((completedCount / items.length) * 100);

  const filteredItems = filter === 'All' ? items : items.filter((i) => i.category === filter || i.category === 'Universal');

  return (
    <div className="bg-white text-[#0c2940] rounded-xl p-6 sm:p-8 md:p-10 shadow-xl border-t-4 border-[#c57b4b] max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded bg-[#c57b4b]/20 text-[#c57b4b]">
              <ClipboardCheck className="w-5 h-5 text-[#c57b4b]" />
            </span>
            <span className="font-montserrat text-xs uppercase font-bold tracking-wider text-[#c57b4b]">
              Due Diligence
            </span>
          </div>
          <h2 className="font-montserrat text-2xl sm:text-3xl font-bold text-[#0c2940] mt-1">
            Tax Advisor & CPA Pre-Flight Checklist
          </h2>
          <p className="font-roboto text-sm text-[#3f6d67] mt-1">
            Specific questions and documentation requirements to confirm before initiating your upskilling program.
          </p>
        </div>

        {/* Progress Gauge */}
        <div className="bg-[#fbf8f3] border border-[#c57b4b]/30 rounded-lg p-3 sm:text-right shrink-0">
          <span className="font-montserrat text-xs font-bold text-[#c57b4b] uppercase block">
            Progress: {completedCount} of {items.length} Ready
          </span>
          <div className="w-36 h-2 bg-gray-200 rounded-full mt-1.5 overflow-hidden">
            <div
              className="h-full bg-[#c57b4b] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 my-5">
        {['All', 'Corporate', 'Solopreneurs', 'Public Sector'].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1 rounded text-xs font-montserrat font-medium cursor-pointer transition-colors ${
              filter === cat
                ? 'bg-[#0c2940] text-white font-bold'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Checklist items */}
      <div className="space-y-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            onClick={() => toggleItem(item.id)}
            className={`p-4 sm:p-5 rounded-xl border transition-all cursor-pointer ${
              item.isCompleted
                ? 'bg-emerald-50/50 border-emerald-300/60 shadow-sm'
                : 'bg-[#ffffff] border-gray-200 hover:border-[#39918d]/60'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-6 h-6 rounded flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                  item.isCompleted
                    ? 'bg-emerald-600 text-white'
                    : 'border-2 border-gray-300 text-transparent hover:border-[#39918d]'
                }`}
              >
                <Check className="w-4 h-4" />
              </div>

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={`font-montserrat text-[11px] font-bold px-2 py-0.5 rounded ${
                      item.category === 'Corporate'
                        ? 'bg-[#0c2940] text-white'
                        : item.category === 'Solopreneurs'
                        ? 'bg-[#f8c51c] text-[#0c2940]'
                        : item.category === 'Public Sector'
                        ? 'bg-[#39918d] text-white'
                        : 'bg-gray-200 text-[#0c2940]'
                    }`}
                  >
                    {item.category}
                  </span>
                  <h3
                    className={`font-montserrat text-base font-bold ${
                      item.isCompleted
                        ? 'text-emerald-900 line-through opacity-75'
                        : 'text-[#0c2940]'
                    }`}
                  >
                    {item.title}
                  </h3>
                </div>

                <p className="font-roboto text-xs sm:text-sm text-[#3f6d67] leading-relaxed mb-2.5">
                  {item.description}
                </p>

                {/* Specific Question Box for Tax Advisor */}
                <div className="bg-[#fbf8f3] border-l-2 border-[#c57b4b] p-3 rounded-r text-xs">
                  <span className="font-montserrat font-bold text-[#c57b4b] uppercase block text-[11px] mb-0.5">
                    Ask Your Tax Advisor / CPA:
                  </span>
                  <p className="font-open-sans italic text-[#0c2940]">
                    &ldquo;{item.questionForAdvisor}&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
