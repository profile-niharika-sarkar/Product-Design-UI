import React, { useState, useEffect } from 'react';
import {
  FileText,
  Calculator,
  MapPin,
  ClipboardCheck,
  Printer,
  Volume2,
  VolumeX,
  Image as ImageIcon,
  CheckCircle,
} from 'lucide-react';

export type ActiveTab = 'poster' | 'calculator' | 'directory' | 'checklist';

interface HeaderNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenOriginalImage: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeTab,
  onTabChange,
  onOpenOriginalImage,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      const textToRead = `Funding AI Upskilling by Entity Type. The money is already on the table. The real question is which route fits your entity type — and how to stack it without touching your discretionary budget.
      Route 01: Corporate, W-2 Employers. $5,250 through IRC Section 127. Possible R&D credit if the Section 41 test is met. State routes include Ohio TechCred, Michigan Going PRO, Iowa 260F, and California ETP.
      Route 02: Solopreneurs, Single-Member LLCs. Section 162 deduction if training maintains current skills. Idaho LAUNCH for Adults offers up to $3,500 once. Owner draws limit many employer-style grant routes.
      Route 03: Public Sector, Municipalities and Agencies. No direct federal tax credits. Use modernization and tech budget lines instead. Align with state IT directives and the U.S. DOL AI Literacy Framework.
      What matters most: These routes can stack. A written Section 127 plan and a state credential grant often run together. Confirm the interaction with your tax advisor before you count on it.
      Human-Side Note: And fund the human side first. Trust is what makes any of this measurable.`;

      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <header className="no-print w-full border-b border-[#3f6d67]/50 bg-[#091f31]/95 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Logo / Brand badge */}
        <div className="flex items-center gap-3">
          <div className="bg-white px-3 py-1.5 rounded shadow-sm">
            <span className="font-montserrat font-bold text-xs uppercase tracking-[0.2em] text-[#c57b4b]">
              THE BRADBURY GROUP
            </span>
          </div>
          <span className="hidden sm:inline font-montserrat text-xs text-white/60 tracking-wider">
            | AI Upskilling Funding Guide
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-1" aria-label="Main navigation">
          <button
            onClick={() => onTabChange('poster')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              activeTab === 'poster'
                ? 'bg-[#f8c51c] text-[#0c2940] shadow-sm'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Infographic</span>
          </button>

          <button
            onClick={() => onTabChange('calculator')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              activeTab === 'calculator'
                ? 'bg-[#f8c51c] text-[#0c2940] shadow-sm'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Stack Modeler</span>
          </button>

          <button
            onClick={() => onTabChange('directory')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              activeTab === 'directory'
                ? 'bg-[#f8c51c] text-[#0c2940] shadow-sm'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>State Grants</span>
          </button>

          <button
            onClick={() => onTabChange('checklist')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-montserrat font-semibold transition-all cursor-pointer ${
              activeTab === 'checklist'
                ? 'bg-[#f8c51c] text-[#0c2940] shadow-sm'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Advisor Checklist</span>
          </button>
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Audio Reader */}
          <button
            onClick={handleToggleSpeech}
            className={`p-2 rounded text-xs font-montserrat flex items-center gap-1.5 transition-colors cursor-pointer ${
              isSpeaking
                ? 'bg-red-500/20 text-red-300 border border-red-500/40 animate-pulse'
                : 'bg-[#103450] text-[#39918d] hover:text-white hover:bg-[#16446b]'
            }`}
            title={isSpeaking ? 'Stop Audio Narration' : 'Listen to Infographic (Text to Speech)'}
            aria-label={isSpeaking ? 'Stop Audio Narration' : 'Listen to Infographic'}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden md:inline">{isSpeaking ? 'Stop Audio' : 'Listen'}</span>
          </button>

          {/* Original Reference Comparison */}
          <button
            onClick={onOpenOriginalImage}
            className="p-2 rounded bg-[#103450] text-white/80 hover:text-white hover:bg-[#16446b] text-xs font-montserrat flex items-center gap-1.5 transition-colors cursor-pointer"
            title="View Original Reference Image"
            aria-label="View Original Reference Image"
          >
            <ImageIcon className="w-4 h-4 text-[#c57b4b]" />
            <span className="hidden md:inline">Reference</span>
          </button>

          {/* Print button */}
          <button
            onClick={handlePrint}
            className="p-2 rounded bg-[#39918d] text-white hover:bg-[#2e7875] text-xs font-montserrat font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Print or Save as PDF"
            aria-label="Print or Save as PDF"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden md:inline">Print / PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
};
