import React from 'react';

interface PosterInfographicProps {
  onSelectRoute?: (routeId: string) => void;
}

export const PosterInfographic: React.FC<PosterInfographicProps> = ({ onSelectRoute }) => {
  return (
    <main
      aria-label="Funding AI Upskilling Infographic by Entity Type"
      className="w-full max-w-[1020px] mx-auto bg-[#0c2940] p-4 sm:p-6 md:p-10 shadow-2xl transition-all"
    >
      <div className="flex flex-col gap-4 sm:gap-5 md:gap-6">
        {/* =========================================================
            HEADER CARD
           ========================================================= */}
        <section className="bg-white rounded-md p-6 sm:p-8 md:p-12 shadow-sm">
          {/* Top Row: Kicker & Category */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4 sm:mb-6">
            <div>
              <p className="font-montserrat text-xs sm:text-sm font-bold uppercase tracking-[0.22em] text-[#c57b4b]">
                FUNDING AI UPSKILLING
              </p>
            </div>
            <div className="sm:text-right">
              <p className="font-montserrat text-xs sm:text-sm font-semibold uppercase tracking-[0.2em] text-[#0c2940]">
                BY ENTITY TYPE
              </p>
              <div
                className="mt-2 h-1.5 w-28 bg-[#f8c51c] sm:ml-auto rounded-full"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* H1 Main Title */}
          <h1 className="font-inter text-3xl sm:text-5xl md:text-6xl font-extrabold text-[#0c2940] tracking-tight leading-[1.08] mb-4 sm:mb-5">
            The money is already<br className="hidden sm:inline" /> on the table.
          </h1>

          {/* Lead Paragraph */}
          <p className="font-roboto text-[#3f6d67] text-base sm:text-lg md:text-xl font-normal leading-relaxed max-w-3xl">
            The real question is which route fits your entity type — and how to
            stack it without touching your discretionary budget.
          </p>
        </section>

        {/* =========================================================
            CARD 01: CORPORATE
           ========================================================= */}
        <section
          aria-labelledby="card-corporate-title"
          className="bg-[#ffffff] rounded-md p-6 sm:p-8 md:p-9 shadow-sm"
        >
          <div className="flex items-start gap-4 mb-5 sm:mb-6">
            {/* Number Badge */}
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 bg-[#0c2940] rounded flex items-center justify-center shrink-0 shadow-sm"
              aria-hidden="true"
            >
              <span className="font-montserrat font-bold text-lg sm:text-xl text-[#f8c51c]">
                01
              </span>
            </div>
            <div>
              <h2
                id="card-corporate-title"
                className="font-montserrat text-2xl sm:text-3xl font-bold text-[#0c2940] leading-none mb-1.5"
              >
                Corporate
              </h2>
              <h3 className="font-montserrat text-xs sm:text-sm font-medium tracking-[0.22em] uppercase text-[#39918d]">
                W-2 EMPLOYERS
              </h3>
            </div>
          </div>

          <ul className="space-y-3.5 sm:space-y-4 pl-1">
            <li
              onClick={() => onSelectRoute && onSelectRoute('sec-127')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                $5,250 through IRC Section 127
              </span>
            </li>

            <li
              onClick={() => onSelectRoute && onSelectRoute('sec-41')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                Possible R&D credit if the Section 41 test is met
              </span>
            </li>

            <li
              onClick={() => onSelectRoute && onSelectRoute('corporate-state-grants')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                State routes include Ohio TechCred, Michigan Going PRO, Iowa 260F, and California ETP
              </span>
            </li>
          </ul>
        </section>

        {/* =========================================================
            CARD 02: SOLOPRENEURS
           ========================================================= */}
        <section
          aria-labelledby="card-solo-title"
          className="bg-[#fbf8f3] rounded-md p-6 sm:p-8 md:p-9 shadow-sm"
        >
          <div className="flex items-start gap-4 mb-5 sm:mb-6">
            {/* Number Badge */}
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 bg-[#0c2940] rounded flex items-center justify-center shrink-0 shadow-sm"
              aria-hidden="true"
            >
              <span className="font-montserrat font-bold text-lg sm:text-xl text-[#f8c51c]">
                02
              </span>
            </div>
            <div>
              <h2
                id="card-solo-title"
                className="font-montserrat text-2xl sm:text-3xl font-bold text-[#0c2940] leading-none mb-1.5"
              >
                Solopreneurs
              </h2>
              <h3 className="font-montserrat text-xs sm:text-sm font-medium tracking-[0.22em] uppercase text-[#39918d]">
                SINGLE-MEMBER LLCS
              </h3>
            </div>
          </div>

          <ul className="space-y-3.5 sm:space-y-4 pl-1">
            <li
              onClick={() => onSelectRoute && onSelectRoute('sec-162')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                Section 162 deduction if training maintains current skills
              </span>
            </li>

            <li
              onClick={() => onSelectRoute && onSelectRoute('solo-state-grants')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                Idaho LAUNCH for Adults offers up to $3,500 once
              </span>
            </li>

            <li
              onClick={() => onSelectRoute && onSelectRoute('solo-state-grants')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                Owner draws limit many employer-style grant routes
              </span>
            </li>
          </ul>
        </section>

        {/* =========================================================
            CARD 03: PUBLIC SECTOR
           ========================================================= */}
        <section
          aria-labelledby="card-public-title"
          className="bg-[#f2f6f9] rounded-md p-6 sm:p-8 md:p-9 shadow-sm"
        >
          <div className="flex items-start gap-4 mb-5 sm:mb-6">
            {/* Number Badge */}
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 bg-[#0c2940] rounded flex items-center justify-center shrink-0 shadow-sm"
              aria-hidden="true"
            >
              <span className="font-montserrat font-bold text-lg sm:text-xl text-[#f8c51c]">
                03
              </span>
            </div>
            <div>
              <h2
                id="card-public-title"
                className="font-montserrat text-2xl sm:text-3xl font-bold text-[#0c2940] leading-none mb-1.5"
              >
                Public Sector
              </h2>
              <h3 className="font-montserrat text-xs sm:text-sm font-medium tracking-[0.22em] uppercase text-[#39918d]">
                MUNICIPALITIES & AGENCIES
              </h3>
            </div>
          </div>

          <ul className="space-y-3.5 sm:space-y-4 pl-1">
            <li
              onClick={() => onSelectRoute && onSelectRoute('public-modernization')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                No direct federal tax credits
              </span>
            </li>

            <li
              onClick={() => onSelectRoute && onSelectRoute('public-modernization')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                Use modernization and tech budget lines instead
              </span>
            </li>

            <li
              onClick={() => onSelectRoute && onSelectRoute('public-frameworks')}
              className="flex items-start gap-3 sm:gap-4 text-[#0c2940] font-roboto text-sm sm:text-base leading-relaxed cursor-pointer group"
            >
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#c57b4b] mt-2 shrink-0 group-hover:scale-125 transition-transform"
                aria-hidden="true"
              />
              <span className="group-hover:text-[#39918d] transition-colors">
                Align with state IT directives and the U.S. DOL AI Literacy Framework
              </span>
            </li>
          </ul>
        </section>

        {/* =========================================================
            BOTTOM SECTION: TWO CARDS SIDE-BY-SIDE
           ========================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 md:gap-6">
          {/* Left Card: Gold "These routes can stack" */}
          <section
            aria-labelledby="stack-card-title"
            className="md:col-span-7 bg-[#f8c51c] rounded-md p-6 sm:p-8 md:p-9 shadow-sm flex flex-col justify-between"
          >
            <div>
              <p className="font-montserrat text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-[#0c2940] mb-3">
                WHAT MATTERS MOST
              </p>
              <h2
                id="stack-card-title"
                className="font-montserrat text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#0c2940] leading-tight mb-4"
              >
                These routes can stack.
              </h2>
              <p className="font-roboto text-[#0c2940] text-sm sm:text-base leading-relaxed">
                A written Section 127 plan and a state credential grant often run
                together. Confirm the interaction with your tax advisor before you
                count on it.
              </p>
            </div>
          </section>

          {/* Right Card: Dark Slate "Human-Side Note" */}
          <section
            aria-labelledby="human-side-note-title"
            className="md:col-span-5 bg-[#0f2e46] border border-[#39918d]/30 rounded-md p-6 sm:p-8 md:p-9 shadow-sm flex flex-col justify-start"
          >
            <p
              id="human-side-note-title"
              className="font-montserrat text-xs sm:text-sm font-medium uppercase tracking-[0.2em] text-white/90 mb-4 sm:mb-6"
            >
              HUMAN-SIDE NOTE
            </p>

            <blockquote className="border-l-4 border-[#c57b4b] pl-4 sm:pl-5 py-0.5">
              <p className="font-open-sans italic text-white text-base sm:text-lg leading-relaxed">
                And fund the human side first. Trust is what makes any of this
                measurable.
              </p>
            </blockquote>
          </section>
        </div>

        {/* =========================================================
            FOOTER SECTION
           ========================================================= */}
        <footer className="pt-3 pb-2">
          <p className="font-open-sans italic text-white/90 text-xs sm:text-[13px] leading-relaxed max-w-2xl">
            Every program has its own eligibility rules, approved-provider lists,
            and application windows, and they change year to year. Confirm with
            your tax advisor and a local workforce contact.
          </p>
        </footer>
      </div>
    </main>
  );
};
