import React, { useState } from 'react';
import { Calculator, DollarSign, ShieldCheck, CheckSquare, HelpCircle, FileText, Sparkles } from 'lucide-react';
import { EntityType } from '../types';

export const StackCalculator: React.FC = () => {
  const [entityType, setEntityType] = useState<EntityType>('corporate');
  const [employeeCount, setEmployeeCount] = useState<number>(10);
  const [trainingCostPerPerson, setTrainingCostPerPerson] = useState<number>(3500);

  // Corporate toggles
  const [useSec127, setUseSec127] = useState<boolean>(true);
  const [useStateGrant, setUseStateGrant] = useState<boolean>(true);
  const [useRnDCredit, setUseRnDCredit] = useState<boolean>(false);

  // Solo toggles
  const [useSec162, setUseSec162] = useState<boolean>(true);
  const [useSoloGrant, setUseSoloGrant] = useState<boolean>(true);
  const [taxBracketRate, setTaxBracketRate] = useState<number>(30); // 30% combined tax & self-employment savings

  // Public Sector toggles
  const [useModernizationLine, setUseModernizationLine] = useState<boolean>(true);
  const [useDOLFrameworkGrant, setUseDOLFrameworkGrant] = useState<boolean>(true);

  // Calculation Logic
  let totalGrossCost = 0;
  let nonDiscretionaryOffset = 0;
  let ficaPayrollSavings = 0;
  let netDiscretionaryBudgetNeeded = 0;

  if (entityType === 'corporate') {
    totalGrossCost = employeeCount * trainingCostPerPerson;
    
    // IRC 127 covers up to $5,250 per employee
    const sec127EligiblePerPerson = Math.min(trainingCostPerPerson, 5250);
    const sec127Total = useSec127 ? employeeCount * sec127EligiblePerPerson : 0;
    
    // State grant typically reimburses $1,500 - $2,000
    const stateGrantPerPerson = 2000;
    const stateGrantTotal = useStateGrant ? employeeCount * Math.min(stateGrantPerPerson, trainingCostPerPerson) : 0;
    
    // R&D Credit estimated 10% on qualifying technical upskilling
    const rndTotal = useRnDCredit ? totalGrossCost * 0.10 : 0;

    // FICA savings: 7.65% employer payroll tax avoided under IRC 127
    ficaPayrollSavings = useSec127 ? (sec127Total * 0.0765) : 0;

    // Stacked offset
    nonDiscretionaryOffset = Math.min(totalGrossCost, sec127Total + stateGrantTotal + rndTotal);
    netDiscretionaryBudgetNeeded = Math.max(0, totalGrossCost - nonDiscretionaryOffset);
  } else if (entityType === 'solopreneur') {
    totalGrossCost = trainingCostPerPerson;
    const grantAmount = useSoloGrant ? Math.min(3500, totalGrossCost) : 0;
    const outOfPocketBeforeTax = Math.max(0, totalGrossCost - grantAmount);
    // Section 162 deduction shields remaining amount at taxBracketRate (e.g. 30%)
    const taxDeductionValue = useSec162 ? outOfPocketBeforeTax * (taxBracketRate / 100) : 0;

    nonDiscretionaryOffset = grantAmount + taxDeductionValue;
    netDiscretionaryBudgetNeeded = Math.max(0, totalGrossCost - nonDiscretionaryOffset);
  } else {
    // Public Sector
    totalGrossCost = employeeCount * trainingCostPerPerson;
    const modernLineTotal = useModernizationLine ? employeeCount * Math.min(2500, trainingCostPerPerson) : 0;
    const dolGrantTotal = useDOLFrameworkGrant ? employeeCount * Math.min(1000, trainingCostPerPerson) : 0;

    nonDiscretionaryOffset = Math.min(totalGrossCost, modernLineTotal + dolGrantTotal);
    netDiscretionaryBudgetNeeded = Math.max(0, totalGrossCost - nonDiscretionaryOffset);
  }

  return (
    <div className="bg-[#ffffff] text-[#0c2940] rounded-xl p-6 sm:p-8 md:p-10 shadow-xl border-t-4 border-[#f8c51c] max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded bg-[#f8c51c]/20 text-[#0c2940]">
              <Calculator className="w-5 h-5 text-[#c57b4b]" />
            </span>
            <span className="font-montserrat text-xs uppercase font-bold tracking-wider text-[#c57b4b]">
              Interactive Funding Stack Modeler
            </span>
          </div>
          <h2 className="font-montserrat text-2xl sm:text-3xl font-bold text-[#0c2940] mt-1">
            Calculate Your AI Upskilling Stack
          </h2>
          <p className="font-roboto text-sm text-[#3f6d67] mt-1">
            Model how federal tax codes and state grants stack together to eliminate discretionary budget friction.
          </p>
        </div>

        {/* Entity Selector Tabs */}
        <div className="flex rounded-lg bg-[#0c2940]/5 p-1 self-start sm:self-center">
          <button
            onClick={() => setEntityType('corporate')}
            className={`px-3 py-1.5 rounded-md text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              entityType === 'corporate'
                ? 'bg-[#0c2940] text-white shadow-sm'
                : 'text-[#0c2940] hover:text-[#39918d]'
            }`}
          >
            Corporate (W-2)
          </button>
          <button
            onClick={() => setEntityType('solopreneur')}
            className={`px-3 py-1.5 rounded-md text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              entityType === 'solopreneur'
                ? 'bg-[#0c2940] text-white shadow-sm'
                : 'text-[#0c2940] hover:text-[#39918d]'
            }`}
          >
            Solopreneur
          </button>
          <button
            onClick={() => setEntityType('public_sector')}
            className={`px-3 py-1.5 rounded-md text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              entityType === 'public_sector'
                ? 'bg-[#0c2940] text-white shadow-sm'
                : 'text-[#0c2940] hover:text-[#39918d]'
            }`}
          >
            Public Sector
          </button>
        </div>
      </div>

      {/* Main Grid: Inputs vs Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* Left column: Parameters */}
        <div className="lg:col-span-7 space-y-6">
          {/* Sliders */}
          {entityType !== 'solopreneur' && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label
                  htmlFor="employee-slider"
                  className="font-montserrat text-xs uppercase tracking-wider font-bold text-[#0c2940]"
                >
                  Employees to Upskill
                </label>
                <span className="font-inter font-bold text-lg text-[#39918d] bg-[#f0f6f7] px-2.5 py-0.5 rounded">
                  {employeeCount} {employeeCount === 1 ? 'person' : 'people'}
                </span>
              </div>
              <input
                id="employee-slider"
                type="range"
                min="1"
                max="100"
                step="1"
                value={employeeCount}
                onChange={(e) => setEmployeeCount(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#39918d]"
              />
              <div className="flex justify-between text-[11px] font-roboto text-gray-500 mt-1">
                <span>1 employee</span>
                <span>25</span>
                <span>50</span>
                <span>100 employees</span>
              </div>
            </div>
          )}

          <div>
            <div className="flex justify-between items-center mb-2">
              <label
                htmlFor="cost-slider"
                className="font-montserrat text-xs uppercase tracking-wider font-bold text-[#0c2940]"
              >
                Estimated Training Cost per Trainee
              </label>
              <span className="font-inter font-bold text-lg text-[#0c2940] bg-[#f8c51c]/20 px-2.5 py-0.5 rounded">
                ${trainingCostPerPerson.toLocaleString()}
              </span>
            </div>
            <input
              id="cost-slider"
              type="range"
              min="500"
              max="6000"
              step="250"
              value={trainingCostPerPerson}
              onChange={(e) => setTrainingCostPerPerson(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#c57b4b]"
            />
            <div className="flex justify-between text-[11px] font-roboto text-gray-500 mt-1">
              <span>$500 (Short Credential)</span>
              <span>$3,000 (Bootcamp)</span>
              <span>$6,000 (Comprehensive)</span>
            </div>
          </div>

          {/* Route Checkboxes by Entity Type */}
          <div className="space-y-3 pt-2">
            <span className="font-montserrat text-xs uppercase tracking-wider font-bold text-[#3f6d67] block">
              Active Funding Routes to Stack:
            </span>

            {entityType === 'corporate' && (
              <>
                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#39918d] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useSec127}
                    onChange={(e) => setUseSec127(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#39918d] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      IRC Section 127 Educational Assistance Plan
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Up to $5,250 tax-free per employee + exempt from 7.65% employer FICA payroll tax.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#39918d] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useStateGrant}
                    onChange={(e) => setUseStateGrant(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#39918d] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      State Workforce Credential Grant (e.g. TechCred, Going PRO, ETP)
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Estimated $2,000 direct grant reimbursement per credentialed employee.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#39918d] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useRnDCredit}
                    onChange={(e) => setUseRnDCredit(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#39918d] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      IRS Section 41 R&D Tax Credit (Technical AI Workflow R&D)
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Estimated ~10% credit applied if upskilling engineering team for qualified experimental research.
                    </span>
                  </div>
                </label>
              </>
            )}

            {entityType === 'solopreneur' && (
              <>
                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#c57b4b] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useSoloGrant}
                    onChange={(e) => setUseSoloGrant(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#c57b4b] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      Direct Adult State Voucher (e.g. Idaho LAUNCH)
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Up to $3,500 grant towards approved career & technology courses without needing W-2 payroll.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#c57b4b] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useSec162}
                    onChange={(e) => setUseSec162(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#c57b4b] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      IRC Section 162 Ordinary & Necessary Business Deduction
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Deducts remaining cost on Schedule C to maintain/improve existing operational skills.
                    </span>
                  </div>
                </label>

                <div className="pt-2">
                  <label className="font-montserrat text-xs font-semibold text-[#0c2940] block mb-1">
                    Combined Marginal Income & Self-Employment Tax Rate: {taxBracketRate}%
                  </label>
                  <input
                    type="range"
                    min="15"
                    max="45"
                    step="5"
                    value={taxBracketRate}
                    onChange={(e) => setTaxBracketRate(Number(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded appearance-none cursor-pointer accent-[#c57b4b]"
                  />
                </div>
              </>
            )}

            {entityType === 'public_sector' && (
              <>
                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#39918d] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useModernizationLine}
                    onChange={(e) => setUseModernizationLine(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#39918d] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      IT Modernization Capital & Operations Line Items
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Appropriating up to $2,500 per seat bundled as implementation enablement.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-[#39918d] bg-gray-50/50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={useDOLFrameworkGrant}
                    onChange={(e) => setUseDOLFrameworkGrant(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-[#39918d] rounded"
                  />
                  <div>
                    <span className="font-montserrat text-xs font-bold text-[#0c2940] block">
                      U.S. DOL AI Literacy & Workforce Grant Allocation
                    </span>
                    <span className="font-roboto text-xs text-[#3f6d67]">
                      Matching grant funds aligned with federal AI governance and civil service frameworks.
                    </span>
                  </div>
                </label>
              </>
            )}
          </div>
        </div>

        {/* Right column: Results Display */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-[#0c2940] text-white p-6 sm:p-7 rounded-xl shadow-lg border border-[#39918d]/30">
          <div>
            <div className="flex items-center justify-between border-b border-[#3f6d67]/40 pb-3 mb-5">
              <span className="font-montserrat text-xs font-semibold uppercase tracking-wider text-[#39918d]">
                Stack Result
              </span>
              <span className="bg-[#f8c51c] text-[#0c2940] font-montserrat text-[11px] font-bold px-2 py-0.5 rounded">
                Non-Discretionary
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <span className="font-roboto text-xs text-white/70 block">
                  Total Gross Training Value
                </span>
                <span className="font-inter text-2xl font-bold text-white">
                  ${totalGrossCost.toLocaleString()}
                </span>
              </div>

              <div className="bg-[#103450] p-4 rounded-lg border-l-4 border-[#f8c51c]">
                <span className="font-montserrat text-xs font-bold uppercase tracking-wider text-[#f8c51c] block">
                  Non-Discretionary Funding Unlocked
                </span>
                <span className="font-inter text-3xl sm:text-4xl font-extrabold text-[#f8c51c] block my-1">
                  ${Math.round(nonDiscretionaryOffset).toLocaleString()}
                </span>
                <span className="font-roboto text-xs text-white/80">
                  {Math.round((nonDiscretionaryOffset / (totalGrossCost || 1)) * 100)}% of total investment covered
                </span>
              </div>

              {ficaPayrollSavings > 0 && (
                <div className="bg-[#103450]/80 p-3 rounded text-xs text-[#39918d] font-roboto flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#39918d]" />
                  <span>
                    <strong>+${Math.round(ficaPayrollSavings).toLocaleString()}</strong> in employer FICA payroll tax savings via Section 127.
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-[#3f6d67]/30 flex justify-between items-end">
                <div>
                  <span className="font-roboto text-xs text-white/70 block">
                    Discretionary Budget Required
                  </span>
                  <span
                    className={`font-inter text-xl sm:text-2xl font-bold ${
                      netDiscretionaryBudgetNeeded === 0
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    ${Math.round(netDiscretionaryBudgetNeeded).toLocaleString()}
                  </span>
                </div>

                {netDiscretionaryBudgetNeeded === 0 && (
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs px-2.5 py-1 rounded font-montserrat font-bold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> 100% Stacked!
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#3f6d67]/30">
            <p className="font-open-sans italic text-xs text-white/70 leading-relaxed">
              &ldquo;The money is already on the table. A written Section 127 plan and a state credential grant often run together.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
