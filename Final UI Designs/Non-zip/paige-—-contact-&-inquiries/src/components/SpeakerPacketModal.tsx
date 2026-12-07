import React, { useEffect } from 'react';
import { Download, X, Award, Mic, FileText, Check, Sparkles, BookOpen } from 'lucide-react';

interface SpeakerPacketModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SpeakerPacketModal({
  isOpen,
  onClose
}: SpeakerPacketModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const keynotes = [
    {
      title: 'AI Fluency: Beyond the Hype to Daily Operational Impact',
      tagline: 'Equipping leaders and knowledge workers with realistic, grounded AI competencies.',
      format: '45–60 min Keynote + 15 min Q&A'
    },
    {
      title: 'Responsible AI Implementation: From Principles to Production',
      tagline: 'Navigating safety, human agency, organizational trust, and compliance without paralyzing innovation.',
      format: '60 min Keynote or 2-Hour Interactive Executive Session'
    },
    {
      title: 'The Future of Learning in an Algorithmic World',
      tagline: 'How AI changes inquiry, mastery, cognitive apprenticeship, and workforce readiness.',
      format: '45–60 min Keynote'
    }
  ];

  const handleDownload = () => {
    const packetContent = `PAIGE — KEYNOTE SPEAKER & ADVISOR PACKET (2026-2027)
============================================================
Contact: Direct inquiry via web portal | Response time: 24-48 hrs

BIOGRAPHY
---------
Paige is an internationally recognized voice on AI fluency, responsible organizational implementation, and the future of learning. She has advised Fortune 500 boards, education institutions, and global tech summits on cultivating practical machine intelligence literacy while safeguarding human-centric ethics.

CORE SIGNATURE KEYNOTES
-----------------------
1. AI Fluency: Beyond the Hype to Daily Operational Impact
   - Moving from superficial curiosity to measurable workflow integration
   - The five foundational mental models for generative system collaboration
   - Real-world case studies across operations, strategy, and talent

2. Responsible AI Implementation: From Principles to Production
   - Moving past generic ethics statements to tangible guardrails
   - Designing governance frameworks that support agility rather than paralysis
   - Safeguarding institutional memory and intellectual capital

3. The Future of Learning in an Algorithmic World
   - Redefining mastery, critical discernment, and cognitive apprenticeship
   - How institutions and corporate academies can evolve curricula for the AI era

EVENT FORMATS
-------------
- Mainstage Conference Keynotes (30–60 min)
- Executive Roundtables & Board Briefings (90 min)
- Hands-on Leadership Workshops (Half-day or full-day)

TECHNICAL & A/V REQUIREMENTS
----------------------------
- Wireless lavalier microphone (Shure or Sennheiser preferred)
- HDMI connection at lectern (1080p / 4K compatible) with audio pass-through
- Confidence monitor timer facing stage
- Stage lighting suitable for high-resolution attendee recording

AVAILABILITY & INQUIRIES
------------------------
For availability, booking holds, and travel logistics, please submit through the official inquiry form.
`;

    const blob = new Blob([packetContent], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Paige_Speaker_Packet_2026.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c2940]/75 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="speaker-packet-title"
    >
      <div 
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-[#0c2940]/10 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#0c2940]/10 bg-[#0c2940] text-white">
          <div className="flex items-center gap-2.5">
            <Mic className="w-5 h-5 text-[#f8c51c]" />
            <h2 id="speaker-packet-title" className="font-h2 text-lg font-semibold tracking-tight text-white">
              Paige — Official Speaker Packet & Keynotes
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close speaker packet modal"
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Top banner with bio overview */}
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center bg-[#0c2940]/5 p-5 rounded-xl border border-[#0c2940]/10">
            <div className="w-16 h-16 rounded-2xl bg-[#0c2940] text-[#f8c51c] flex items-center justify-center shrink-0 shadow-sm">
              <BookOpen className="w-8 h-8" />
            </div>
            <div>
              <span className="font-caption text-xs text-[#3f6d67] uppercase tracking-wider block mb-1">
                Speaker Profile
              </span>
              <h3 className="font-h2 text-xl font-bold text-[#0c2940] mb-1.5">
                Paige — Keynotes, Panels & Workshops
              </h3>
              <p className="font-body text-[#3f6d67] text-sm leading-relaxed">
                Paige is a sought-after speaker on AI fluency, responsible AI implementation, and the evolution of human learning. She breaks complex technical trends down into practical organizational capabilities that inspire audiences and drive immediate strategic clarity.
              </p>
            </div>
          </div>

          {/* Signature Keynote Presentations */}
          <div>
            <h4 className="font-h2 text-base font-semibold text-[#0c2940] mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#c57b4b]" aria-hidden="true" />
              Signature Keynote Programs
            </h4>
            <div className="space-y-3">
              {keynotes.map((keynote, idx) => (
                <div 
                  key={idx} 
                  className="p-4 rounded-xl border border-[#0c2940]/10 hover:border-[#39918d]/40 transition-colors bg-white shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1.5">
                    <h5 className="font-h3 text-sm font-semibold text-[#0c2940]">
                      {keynote.title}
                    </h5>
                    <span className="text-xs font-caption text-[#3f6d67] shrink-0">
                      {keynote.format}
                    </span>
                  </div>
                  <p className="font-body text-xs text-[#3f6d67] leading-normal">
                    {keynote.tagline}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Logistics & Rider */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-body">
            <div className="p-4 rounded-xl bg-[#3f6d67]/5 border border-[#3f6d67]/15">
              <h5 className="font-h3 font-semibold text-[#0c2940] mb-2 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#39918d]" />
                What Audiences Experience
              </h5>
              <ul className="space-y-1.5 text-[#3f6d67]">
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#39918d] shrink-0 mt-0.5" />
                  <span>Jargon-free mental frameworks grounded in actual enterprise reality</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#39918d] shrink-0 mt-0.5" />
                  <span>Actionable implementation rubrics attendees can apply the very next day</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#39918d] shrink-0 mt-0.5" />
                  <span>Candid executive Q&A and post-keynote workshop debriefs</span>
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-[#c57b4b]/5 border border-[#c57b4b]/15">
              <h5 className="font-h3 font-semibold text-[#0c2940] mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#c57b4b]" />
                Engagement Logistics
              </h5>
              <ul className="space-y-1.5 text-[#3f6d67]">
                <li><strong>Locations:</strong> In-person globally & studio-grade virtual</li>
                <li><strong>Languages:</strong> English</li>
                <li><strong>A/V Setup:</strong> Wireless lavalier + HDMI video output</li>
                <li><strong>Customization:</strong> Pre-event briefing call included</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-[#0c2940]/5 border-t border-[#0c2940]/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-caption text-xs text-[#3f6d67]">
            Complete packet contains stage rider, abstracts, and bio variations.
          </p>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownload}
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#0c2940] hover:bg-[#3f6d67] text-white font-h3 text-sm font-medium shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer btn-hover-glow-navy"
            >
              <Download className="w-4 h-4 text-[#f8c51c]" />
              Download Packet (.TXT)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-[#0c2940]/20 text-[#0c2940] hover:bg-white font-h3 text-sm font-medium transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
