import React from 'react';
import { Calendar, ArrowRight, Download } from 'lucide-react';

interface SpeakingInquiriesCardProps {
  onOpenSpeakerPacket: () => void;
}

export default function SpeakingInquiriesCard({
  onOpenSpeakerPacket
}: SpeakingInquiriesCardProps) {
  const keynotePrograms = [
    {
      title: 'AI Fluency in Enterprise Workflows',
      desc: 'Moving teams beyond novelty prompts into grounded daily operational intelligence.',
      color: '#f8c51c',
      hoverClass: 'topic-card-gold',
    },
    {
      title: 'Responsible AI & Human Agency',
      desc: 'Balancing rapid technical integration with governance, safety, and employee trust.',
      color: '#39918d',
      hoverClass: 'topic-card-teal',
    },
    {
      title: 'The Future of Learning & Cognitive Mastery',
      desc: 'Reimagining organizational training, deep learning, and curiosity alongside AI.',
      color: '#c57b4b',
      hoverClass: 'topic-card-terracotta',
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#0c2940]/10 bg-[#ffffff] p-5 shadow-sm card-hover-pop sm:p-7 lg:p-8">
      {/* Top Part: Speaking Inquiries Information */}
      <div>
        <div className="mb-4">
          <span className="font-caption text-xs uppercase tracking-wider text-[#c57b4b] block mb-1">
            Keynotes · Panels · Workshops
          </span>
          <h2 className="font-h2 text-2xl sm:text-3xl font-semibold text-[#0c2940] tracking-tight">
            Speaking inquiries
          </h2>
        </div>

        <p className="font-body text-[#3f6d67] text-base leading-relaxed mb-5">
          Paige is available for keynotes, panels, and workshops on AI fluency, responsible AI implementation, and the future of learning.
        </p>

        {/* Keynote Program Focus Areas - Pop-up animated with border glow on hover */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {keynotePrograms.map((item) => (
            <div 
              key={item.title}
              className={`rounded-xl border border-[#0c2940]/10 bg-[#0c2940]/[0.03] p-3 topic-card ${item.hoverClass}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span 
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs" 
                  style={{ backgroundColor: item.color }} 
                  aria-hidden="true" 
                />
                <h3 className="font-h3 text-sm font-semibold leading-snug text-[#0c2940]">
                  {item.title}
                </h3>
              </div>
              <p className="pl-4 font-body text-xs leading-relaxed text-[#3f6d67]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Download Speaker Packet Action with animated pop-up and glow */}
        <div className="mb-6">
          <button
            type="button"
            onClick={onOpenSpeakerPacket}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-lg border border-[#0c2940] text-[#0c2940] hover:bg-[#0c2940] hover:text-[#ffffff] font-h3 text-sm font-medium cursor-pointer shadow-2xs focus-visible:ring-2 focus-visible:ring-[#0c2940] btn-hover-glow-outline"
          >
            <Download className="w-4 h-4 text-[#c57b4b]" />
            <span>Download Speaker Packet →</span>
          </button>
          <p className="font-caption text-xs text-[#3f6d67] mt-1.5 pl-1">
            Includes executive speaker bio, AV rider, and detailed session abstracts.
          </p>
        </div>
      </div>

      {/* Bottom Part: Book directly */}
      <div className="mt-5 border-t border-[#0c2940]/10 pt-4">
        <div className="flex items-start justify-between gap-4 mb-2.5">
          <div>
            <h3 className="font-h3 text-lg font-medium text-[#0c2940] tracking-tight">
              Book directly
            </h3>
            <p className="font-body text-sm text-[#3f6d67] mt-1 leading-normal">
              Prefer to skip the form? Book a discovery call directly on the calendar.
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#39918d]/10 text-[#39918d] flex items-center justify-center shrink-0 mt-0.5">
            <Calendar className="w-4 h-4" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <a
            href="https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ02gbI3oOoAkk6FnRZpu6RUQTiAo23ewsroiiCMwZD_Jcf8yRwqAFRAz11Xy9kDhIE10O74E_Yp"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#39918d] hover:bg-[#3f6d67] text-white font-h3 text-sm font-medium shadow-xs cursor-pointer focus-visible:ring-2 focus-visible:ring-[#39918d] btn-hover-glow-teal"
          >
            <span>Open Booking Calendar</span>
            <ArrowRight className="w-4 h-4 text-[#f8c51c]" />
          </a>

          <span className="font-caption text-xs text-[#3f6d67] sm:pl-2">
            Instant Google Meet link & timezone support
          </span>
        </div>
      </div>
    </div>
  );
}
