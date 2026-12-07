import React from 'react';
import { Quote } from 'lucide-react';

interface Testimonial {
  id: string;
  quote: string;
  name: string;
  title: string;
  company: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    id: 'testimonial-1',
    quote:
      'Mapping multiple suppliers was a very big mess; Vervotech’s technology made it easy by streamlining the process and ensuring seamless integration.',
    name: 'Jack Lim',
    title: 'CSO',
    company: 'Within Earth',
  },
  {
    id: 'testimonial-2',
    quote:
      'After searching for many Mapping solutions, we found Vervotech, it’s the easiest to connect and we love Vervotech because of their professionalism.',
    name: 'Offer Helfmen',
    title: 'VP Operations',
    company: 'TravelWorld',
  },
  {
    id: 'testimonial-3',
    quote: 'We are a proud partner of Vervotech, the technology, the service and the response has been amazing.',
    name: 'Kadri Ciga',
    title: 'Chairman',
    company: 'Booking Agora',
  },
];

export const TestimonialCard: React.FC<{ testimonial: Testimonial }> = ({ testimonial }) => {
  const hasApprovedQuote = Boolean(testimonial.quote && testimonial.name && testimonial.title && testimonial.company);

  return (
    <figure className="testimonial-orbit-panel m-0 flex min-h-64 flex-col rounded-[2rem] border border-[#2D313E] bg-[linear-gradient(145deg,rgba(46,48,95,0.8),rgba(4,5,21,0.85))] p-7 shadow-[0_30px_90px_rgba(4,5,21,0.45)] backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:border-[#6366F1]/50">
      <Quote className="mb-5 h-7 w-7 text-[#D6D6FF]/80" aria-hidden="true" />
      {hasApprovedQuote ? (
        <>
          <blockquote className="m-0 flex-1 text-base leading-relaxed text-[#D6D6FF]">
            <p>“{testimonial.quote}”</p>
          </blockquote>
          <figcaption className="mt-6 border-t border-[#2D313E] pt-4">
            <p className="font-semibold text-white">{testimonial.name}</p>
            <p className="mt-1 text-sm text-[#D6D6FF]">{testimonial.title}, {testimonial.company}</p>
          </figcaption>
        </>
      ) : (
        <div className="flex flex-1 flex-col justify-center">
          <p className="font-medium text-white">Approved customer testimonial pending</p>
          <p className="mt-2 text-sm leading-relaxed text-[#7C8493]">
            Add an approved quote, customer name, role and company to publish this card.
          </p>
        </div>
      )}
    </figure>
  );
};

export const TestimonialSection: React.FC = () => (
  <section className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8" aria-labelledby="testimonials-heading">
    <div className="pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#6366F1]/15" />
    <div className="pointer-events-none absolute left-1/2 top-1/2 h-[25rem] w-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D6D6FF]/8" />
    <div className="mx-auto max-w-7xl">
      <div className="mx-auto mb-12 max-w-3xl space-y-4 text-center">
        <p className="text-xs font-medium tracking-wide text-[#D6D6FF]/80">CUSTOMER VOICES</p>
        <h2 id="testimonials-heading" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Trusted by Travel Businesses.
        </h2>
        <p className="text-sm leading-relaxed text-[#D6D6FF] sm:text-base">
          Discover how travel businesses work with Vervotech to connect accommodation content and improve their distribution workflows.
        </p>
      </div>
      <div className="relative grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:[perspective:1200px]">
        {TESTIMONIALS.map((testimonial) => <TestimonialCard key={testimonial.id} testimonial={testimonial} />)}
      </div>
    </div>
  </section>
);
