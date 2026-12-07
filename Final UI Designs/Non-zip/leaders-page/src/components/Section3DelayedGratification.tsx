'use client';

import React from 'react';
import { ChevronDown, Sprout } from 'lucide-react';

export const Section3DelayedGratification: React.FC = () => {
  const [openStage, setOpenStage] = React.useState<number | null>(0);

  const stages = [
    {
      stage: 'STAGE 1',
      title: 'Choose to Start',
      caption: "You don't need to feel ready. You just need to begin.",
    },
    {
      stage: 'STAGE 2',
      title: 'Emotions Surface',
      caption: "Doubt shows up early. That's normal, and we plan for it.",
    },
    {
      stage: 'STAGE 3',
      title: 'The Aha Moment',
      caption: 'Your first real win, on your own real work.',
    },
    {
      stage: 'STAGE 4',
      title: 'The Messy Middle',
      caption: 'Progress feels uneven here. This is where coaching matters most.',
    },
    {
      stage: 'STAGE 5',
      title: 'Momentum Builds',
      caption: 'Small wins add up to time and value you can measure.',
    },
  ];

  return (
    <section className="mx-auto flex min-h-screen w-full max-w-[1920px] flex-col justify-center gap-6 overflow-hidden bg-[#0c2940] px-3 py-8 text-white sm:px-6 lg:h-screen lg:min-h-[760px] lg:max-h-[1080px] lg:gap-5 lg:px-10 xl:px-16">
        <header>
          <div
            style={{ fontFamily: 'var(--font-montserrat), sans-serif' }}
            className="mb-2 text-xs font-bold uppercase tracking-widest text-[#f8c51c]"
          >
            DELAYED GRATIFICATION
          </div>
          <h2
            style={{ fontFamily: 'var(--font-montserrat), sans-serif' }}
            className="mb-2 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl xl:text-[44px]"
          >
            Go slow first. Go fast later.
          </h2>
          <p
            style={{ fontFamily: 'var(--font-montserrat), sans-serif' }}
            className="text-sm leading-relaxed text-slate-300 sm:text-base"
          >
            AI adoption follows a growth pattern. We built the journey around it.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:gap-6">
          <div className="flex min-w-0 flex-col gap-2">
            {stages.map((item, index) => {
              const isOpen = openStage === index;
              const panelId = `delayed-gratification-stage-${index + 1}`;

              return (
                <div
                  key={item.stage}
                  className={`overflow-hidden rounded-xl border bg-[#102f47]/90 transition-colors duration-200 ${
                    isOpen
                      ? 'border-[#39918d]/60'
                      : 'border-[#39918d]/30 hover:border-[#39918d]/60'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenStage(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <span className="min-w-0">
                      <span
                        style={{ fontFamily: 'var(--font-montserrat), sans-serif' }}
                        className="mb-0.5 block text-[10px] font-bold uppercase tracking-wider text-[#f8c51c]"
                      >
                        {item.stage}
                      </span>
                      <span
                        style={{ fontFamily: 'var(--font-montserrat), sans-serif' }}
                        className="block text-base font-bold leading-snug text-white sm:text-lg"
                      >
                        {item.title}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Sprout className="h-4 w-4 text-[#39918d]" aria-hidden="true" />
                      <ChevronDown
                        className={`h-4 w-4 text-slate-300 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                  {isOpen && (
                    <div id={panelId} className="px-4 pb-3">
                      <p
                        style={{ fontFamily: 'var(--font-opensans), sans-serif' }}
                        className="text-xs leading-relaxed text-slate-300 sm:text-sm"
                      >
                        {item.caption}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="relative min-h-[280px] w-full self-stretch overflow-hidden rounded-xl border border-[#39918d]/30 bg-[#0c2940] md:min-h-0">
            <img
              src="/images/delayed_gratification_1920x1080.png"
              alt=""
              className="absolute inset-0 block h-full w-full object-contain object-center"
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        </div>

        <blockquote className="border-l-2 border-[#39918d] pl-4">
          <p
            style={{ fontFamily: 'var(--font-opensans), sans-serif' }}
            className="text-xs italic leading-relaxed text-white/90 sm:text-sm"
          >
            “We’ve been conditioned for instant gratification. AI requires something different. It requires you to think deeper, iterate, and be comfortable with not knowing immediately. But for leaders brave enough to go slow first and go fast later, the dividends are extraordinary.”
          </p>
          <footer
            style={{ fontFamily: 'var(--font-montserrat), sans-serif' }}
            className="mt-2 text-xs font-semibold text-white/80"
          >
            Paige Bradbury, CEO &amp; Principal Learning Architect
          </footer>
        </blockquote>
    </section>
  );
};
