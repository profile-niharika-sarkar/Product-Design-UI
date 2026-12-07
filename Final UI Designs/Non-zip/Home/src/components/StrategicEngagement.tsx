'use client';

import React, { useState } from 'react';
import { Building2, ChevronDown, User, Users } from 'lucide-react';

const engagements = [
  {
    id: 'Build-Your-Own-AI-Fluency',
    title: 'Build Your Own AI Fluency',
    description:
      'A structured program for individual professionals — practical skills, real frameworks, built for sustainable professional leverage.',
    color: '#0c2940',
    Icon: User,
  },
  {
    id: 'for-leaders',
    title: 'A Strategic Partner for Executives',
    description:
      'A private, one-on-one engagement for leaders who need to build an AI strategy they can execute with confidence.',
    color: '#0c2940',
    Icon: Users,
  },
  {
    id: 'for-organizations',
    title: 'Bring AI Fluency to Your Team',
    description:
      'Training, learning architecture, and community workshops built for organizations who want to roll out AI at scale.',
    color: '#0c2940',
    Icon: Building2,
  },
];

export const StrategicEngagement: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section
      id="tailored-engagement"
      className="
        w-full
        home-section
        bg-white
        px-4
        sm:px-6
        lg:px-8
      "
    >
      <div className="w-full max-w-[1420px] mx-auto">

        {/* Section Heading */}
        <div className="home-section-head">
          <h2 className="t-h2 text-[#0c2940]">
            Already Know What You Need? Explore Directly.
          </h2>
        </div>

        <div className="flex flex-col gap-4">
          {engagements.map(({ id, title, description, color, Icon }) => {
            const isExpanded = expandedId === id;
            const titleId = `${id}-title`;
            const contentId = `${id}-description`;

            return (
              <article
                key={id}
                id={id}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setExpandedId(id);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === 'mouse') setExpandedId(null);
                }}
                className="overflow-hidden rounded-2xl border shadow-sm transition-shadow duration-300 hover:shadow-xl"
                style={{ backgroundColor: color, borderColor: color }}
              >
                <button
                  type="button"
                  id={titleId}
                  aria-expanded={isExpanded}
                  aria-controls={contentId}
                  onClick={() => setExpandedId(isExpanded ? null : id)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:px-7 sm:py-5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="flex-1 font-montserrat text-lg font-bold tracking-tight sm:text-xl">
                    {title}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div
                  id={contentId}
                  role="region"
                  aria-labelledby={titleId}
                  aria-hidden={!isExpanded}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                    isExpanded
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="mb-0 px-5 pb-5 pl-[4.75rem] font-roboto text-sm leading-relaxed text-white/95 sm:px-7 sm:pb-6 sm:pl-[5.75rem] sm:text-base">
                      {description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
