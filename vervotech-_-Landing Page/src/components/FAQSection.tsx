import React from 'react';
import { FAQS } from '../data/vervotechData';

interface FAQSectionProps {
  onOpenDemo: () => void;
}

export const FAQSection: React.FC<FAQSectionProps> = ({ onOpenDemo }) => (
  <section className="mx-auto max-w-4xl px-4 py-24 sm:px-6 lg:px-8" aria-labelledby="faq-heading">
    <div className="mb-12 space-y-4 text-center">
      <p className="text-xs font-medium tracking-wide text-[#D6D6FF]/80">FAQ</p>
      <h2 id="faq-heading" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        Frequently Asked Questions.
      </h2>
      <p className="text-sm leading-relaxed text-[#D6D6FF] sm:text-base">
        Learn how accommodation mapping connects supplier property and room content.
      </p>
    </div>

    <div className="space-y-3">
      {FAQS.map((faq) => (
        <details key={faq.question} className="group glass-panel overflow-hidden rounded-2xl">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-white marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D6D6FF]/80 sm:p-6">
            {faq.question}
            <span className="text-xl text-[#D6D6FF]/80 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
          <div className="border-t border-[#2D313E] px-5 pb-5 pt-4 text-sm leading-relaxed text-[#D6D6FF] sm:px-6 sm:pb-6">
            {faq.answer}
          </div>
        </details>
      ))}
    </div>

    <p className="mt-10 text-center text-sm text-[#7C8493]">
      Have a question about your workflow?{' '}
      <button onClick={onOpenDemo} className="font-medium text-[#D6D6FF]/80 underline hover:text-white">
        Speak with our team
      </button>
    </p>
  </section>
);
