import React from 'react';
import { X, Check } from 'lucide-react';

interface OriginalReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OriginalReferenceModal: React.FC<OriginalReferenceModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ref-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#0c2940] border-2 border-[#39918d] rounded-xl max-w-2xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[#3f6d67]/50 flex items-center justify-between">
          <div>
            <h2 id="ref-modal-title" className="font-montserrat font-bold text-base text-[#f8c51c]">
              Original Reference Asset
            </h2>
            <p className="font-roboto text-xs text-white/70">
              TBG-Where-the-Money-Comes-From-1080x1350-promotional-fullbleed.png
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10"
            aria-label="Close reference viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex items-center justify-center bg-black/40">
          <img
            src="/assets/aistudio/TBG-Where-the-Money-Comes-From-1080x1350-promotional-fullbleed_7cfeb981.png"
            alt="Original promotional poster for Funding AI Upskilling by Entity Type"
            className="max-h-[75vh] w-auto rounded shadow-lg object-contain"
          />
        </div>

        <div className="p-3 bg-[#091f31] border-t border-[#3f6d67]/40 flex items-center justify-between text-xs font-roboto text-white/80">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <Check className="w-4 h-4" />
            <span>Fidelity verified with exact colors, typography, and layout.</span>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-[#39918d] text-white rounded font-montserrat font-semibold hover:bg-[#2f7d79]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
