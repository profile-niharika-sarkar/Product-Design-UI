import React from 'react';

interface WidescreenInfographicProps {
  onSelectRoute?: (routeId: string) => void;
}

export const WidescreenInfographic: React.FC<WidescreenInfographicProps> = ({ onSelectRoute }) => {
  return (
    <article
      aria-label="Funding AI Upskilling by Entity Type - 1920x1080 Widescreen Edition"
      className="w-full max-w-[1920px] mx-auto bg-[#0c2940] p-4 sm:p-6 md:p-8 lg:p-10 xl:p-12 shadow-2xl transition-all xl:aspect-[16/9] xl:max-h-[1080px] flex flex-col justify-between"
    >
      {/* =========================================================
          1. TOP HEADER SECTION (White Card)
         ========================================================= */}
      <header className="bg-white rounded-md p-5 sm:p-6 md:p-8 lg:px-10 lg:py-7 shadow-md shrink-0">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 sm:gap-4 mb-2 sm:mb-3">
          <div>
            <p className="font-montserrat text-xs sm:text-sm font-bold uppercase tracking-[0.22em] text-[#c57b4b] mb-1">
              FUNDING AI UPSKILLING
            </p>
            <h1 className="font-inter text-2xl sm:text-3xl md:text-4xl lg:text-[42px] xl:text-[46px] font-extrabold text-[#0c2940] tracking-tight leading-[1.08]">
              The money is already on the table.
            </h1>
          </div>

          <div className="md:text-right shrink-0 pt-1">
            <p className="font-montserrat text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#0c2940]">
              BY ENTITY TYPE
            </p>
            <div
              className="mt-1.5 h-1.5 w-24 sm:w-28 md:w-32 bg-[#f8c51c] md:ml-auto rounded-full"
              aria-hidden="true"
            />
          </div>
        </div>

        <p className="font-roboto text-[#3f6d67] text-sm sm:text-base md:text-lg lg:text-[19px] font-normal leading-snug max-w-4xl">
          The real question is which route fits your entity type — and how to
          stack it without touching your discretionary budget.
        </p>
      </header>

      {/* =========================================================
          2. THREE ENTITY CARDS (3-COLUMN HORIZONTAL GRID)
         ========================================================= */}
      <section
        aria-label="Entity Routes"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 md:gap-6 my-4 sm:my-5 flex-1"
      >
        {/* CARD 01: CORPORATE */}
        <div
          className="bg-[#ffffff] rounded-md p-5 sm:p-6 md:p-6 lg:p-7 shadow-md flex flex-col justify-between hover:shadow-lg transition-shadow group"
        >
          <div>
            <div className="flex items-start gap-3.5 mb-4 sm:mb-5">
              <div
                className="w-10 h-10 sm:w-11 sm:h-11 bg-[#0c2940] rounded flex items-center justify-center shrink-0 shadow-sm"
                aria-hidden="true"
              >
                <span className="font-montserrat font-bold text-base sm:text-lg text-[#f8c51c]">
                  01
                </span>
              </div>
              <div>
                <h2 className="font-montserrat text-xl sm:text-2xl font-bold text-[#0c2940] leading-none mb-1">
                  Corporate
                </h2>
                <h3 className="font-montserrat text-xs sm:text-[13px] font-medium tracking-[0.2em] uppercase text-[#39918d]">
                  W-2 EMPLOYERS
                </h3>
              </div>
            </div>

            <ul className="space-y-3 sm:space-y-3.5 pl-0.5">
              <li
                onClick={() => onSelectRoute && onSelectRoute('sec-127')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  $5,250 through IRC Section 127
                </span>
              </li>

              <li
                onClick={() => onSelectRoute && onSelectRoute('sec-41')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  Possible R&D credit if the Section 41 test is met
                </span>
              </li>

              <li
                onClick={() => onSelectRoute && onSelectRoute('corporate-state-grants')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  State routes include Ohio TechCred, Michigan Going PRO, Iowa 260F, and California ETP
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* CARD 02: SOLOPRENEURS */}
        <div
          className="bg-[#fbf8f3] rounded-md p-5 sm:p-6 md:p-6 lg:p-7 shadow-md flex flex-col justify-between hover:shadow-lg transition-shadow group"
        >
          <div>
            <div className="flex items-start gap-3.5 mb-4 sm:mb-5">
              <div
                className="w-10 h-10 sm:w-11 sm:h-11 bg-[#0c2940] rounded flex items-center justify-center shrink-0 shadow-sm"
                aria-hidden="true"
              >
                <span className="font-montserrat font-bold text-base sm:text-lg text-[#f8c51c]">
                  02
                </span>
              </div>
              <div>
                <h2 className="font-montserrat text-xl sm:text-2xl font-bold text-[#0c2940] leading-none mb-1">
                  Solopreneurs
                </h2>
                <h3 className="font-montserrat text-xs sm:text-[13px] font-medium tracking-[0.2em] uppercase text-[#39918d]">
                  SINGLE-MEMBER LLCS
                </h3>
              </div>
            </div>

            <ul className="space-y-3 sm:space-y-3.5 pl-0.5">
              <li
                onClick={() => onSelectRoute && onSelectRoute('sec-162')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  Section 162 deduction if training maintains current skills
                </span>
              </li>

              <li
                onClick={() => onSelectRoute && onSelectRoute('solo-state-grants')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  Idaho LAUNCH for Adults offers up to $3,500 once
                </span>
              </li>

              <li
                onClick={() => onSelectRoute && onSelectRoute('solo-state-grants')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  Owner draws limit many employer-style grant routes
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* CARD 03: PUBLIC SECTOR */}
        <div
          className="bg-[#f2f6f9] rounded-md p-5 sm:p-6 md:p-6 lg:p-7 shadow-md flex flex-col justify-between hover:shadow-lg transition-shadow group"
        >
          <div>
            <div className="flex items-start gap-3.5 mb-4 sm:mb-5">
              <div
                className="w-10 h-10 sm:w-11 sm:h-11 bg-[#0c2940] rounded flex items-center justify-center shrink-0 shadow-sm"
                aria-hidden="true"
              >
                <span className="font-montserrat font-bold text-base sm:text-lg text-[#f8c51c]">
                  03
                </span>
              </div>
              <div>
                <h2 className="font-montserrat text-xl sm:text-2xl font-bold text-[#0c2940] leading-none mb-1">
                  Public Sector
                </h2>
                <h3 className="font-montserrat text-xs sm:text-[13px] font-medium tracking-[0.2em] uppercase text-[#39918d]">
                  MUNICIPALITIES & AGENCIES
                </h3>
              </div>
            </div>

            <ul className="space-y-3 sm:space-y-3.5 pl-0.5">
              <li
                onClick={() => onSelectRoute && onSelectRoute('public-modernization')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  No direct federal tax credits
                </span>
              </li>

              <li
                onClick={() => onSelectRoute && onSelectRoute('public-modernization')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  Use modernization and tech budget lines instead
                </span>
              </li>

              <li
                onClick={() => onSelectRoute && onSelectRoute('public-frameworks')}
                className="flex items-start gap-3 text-[#0c2940] font-roboto text-xs sm:text-sm md:text-[14px] lg:text-[15px] leading-relaxed cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="group-hover:text-[#39918d] transition-colors">
                  Align with state IT directives and the U.S. DOL AI Literacy Framework
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* =========================================================
          3. LOWER SECTION: TWO SPLIT CARDS (Gold + Dark Navy)
         ========================================================= */}
      <section
        aria-label="Key Takeaways"
        className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 md:gap-6 mb-3 sm:mb-4 shrink-0"
      >
        {/* Left Card: Gold "These routes can stack" */}
        <div className="md:col-span-7 bg-[#f8c51c] rounded-md p-5 sm:p-6 md:p-7 shadow-md flex flex-col justify-center">
          <p className="font-montserrat text-xs sm:text-[13px] font-bold uppercase tracking-[0.2em] text-[#0c2940] mb-1.5">
            WHAT MATTERS MOST
          </p>
          <h2 className="font-montserrat text-xl sm:text-2xl md:text-3xl font-extrabold text-[#0c2940] leading-tight mb-2 sm:mb-3">
            These routes can stack.
          </h2>
          <p className="font-roboto text-[#0c2940] text-xs sm:text-sm md:text-[15px] leading-relaxed max-w-2xl">
            A written Section 127 plan and a state credential grant often run
            together. Confirm the interaction with your tax advisor before you
            count on it.
          </p>
        </div>

        {/* Right Card: Dark Slate "Human-Side Note" */}
        <div className="md:col-span-5 bg-[#0f2e46] border border-[#39918d]/30 rounded-md p-5 sm:p-6 md:p-7 shadow-md flex flex-col justify-center">
          <p className="font-montserrat text-xs sm:text-[13px] font-medium uppercase tracking-[0.2em] text-white/90 mb-2 sm:mb-3">
            HUMAN-SIDE NOTE
          </p>

          <blockquote className="border-l-4 border-[#c57b4b] pl-3.5 sm:pl-4 py-0.5">
            <p className="font-open-sans italic text-white text-sm sm:text-base md:text-[17px] leading-relaxed">
              And fund the human side first. Trust is what makes any of this
              measurable.
            </p>
          </blockquote>
        </div>
      </section>

      {/* =========================================================
          4. FOOTER BAR
         ========================================================= */}
      <footer className="pt-2 shrink-0">
        <p className="font-open-sans italic text-white/90 text-xs sm:text-[13px] leading-relaxed max-w-3xl">
          Every program has its own eligibility rules, approved-provider lists,
          and application windows, and they change year to year. Confirm with
          your tax advisor and a local workforce contact.
        </p>
      </footer>
    </article>
  );
};
