'use client';

import React from 'react';
import proofPointsBackground from 'Public/BG.png';

const metrics = [
  {
    value: '$13.83 ROI',
    description: 'Beating the worldwide benchmark of $10.30',
    color: '#3f6d67',
  },
  {
    value: '3 weeks to 8 hours',
    description: 'On a detailed Excel project',
    color: '#39918d',
  },
  {
    value: '98% time reduction',
    description: '$0 in new tools',
    color: '#c57b4b',
  },
];

export const ProofPoints: React.FC = () => (
  <section
    id="proof-points"
    aria-label="AI impact metrics"
    className="w-full bg-[#00101F] bg-cover bg-center px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-8 sm:pb-12"
    style={{
      backgroundImage: `linear-gradient(rgba(0, 16, 31, 0.35), rgba(0, 16, 31, 0.35)), url(${proofPointsBackground})`,
    }}
  >
    <div className="mx-auto grid w-full max-w-[1420px] gap-5 md:grid-cols-3">
      {metrics.map((metric) => (
        <article
          key={metric.value}
          className="flex min-h-48 flex-col justify-center rounded-3xl border border-white/15 px-6 py-7 shadow-xl transition-all duration-300 hover:border-white/30 hover:brightness-105 sm:px-8 lg:px-10"
          style={{ backgroundColor: metric.color }}
        >
          <h2 className="m-0 text-2xl font-bold leading-tight text-white sm:text-3xl">
            {metric.value}
          </h2>
          <p className="home-body mb-0 mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
            {metric.description}
          </p>
        </article>
      ))}
    </div>
  </section>
);
