import React, { useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, Layers, BookOpen, Copy, Check } from 'lucide-react';
import { FUNDING_ROUTES } from '../data/fundingData';

interface RouteDetailModalProps {
  routeId: string | null;
  onClose: () => void;
  onSelectAnotherRoute: (id: string) => void;
}

export const RouteDetailModal: React.FC<RouteDetailModalProps> = ({
  routeId,
  onClose,
  onSelectAnotherRoute,
}) => {
  const [copied, setCopied] = React.useState(false);
  const route = FUNDING_ROUTES.find((r) => r.id === routeId);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!route) return null;

  const handleCopySummary = () => {
    const text = `${route.title} (${route.statute})\nCap: ${route.capAmount || 'N/A'}\n\nKey Requirements:\n${route.keyRequirements.map((r) => `• ${r}`).join('\n')}\n\nImportant Watch-outs:\n${route.watchOuts.map((w) => `⚠ ${w}`).join('\n')}\n\nStackable With:\n${route.stackableWith.map((s) => `+ ${s}`).join('\n')}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div
        className="bg-white text-[#0c2940] w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl border-2 border-[#39918d]/40 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0c2940] text-white p-5 sm:p-6 flex items-start justify-between gap-4 sticky top-0 z-10 border-b border-[#39918d]/30">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#f8c51c] text-[#0c2940] font-montserrat font-bold text-xs px-2 py-0.5 rounded uppercase tracking-wider">
                {route.entityType.replace('_', ' ')}
              </span>
              <span className="text-[#39918d] text-xs font-mono font-medium">
                {route.statute}
              </span>
            </div>
            <h2
              id="modal-title"
              className="font-montserrat text-xl sm:text-2xl font-bold text-white leading-tight"
            >
              {route.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Cap Amount Banner */}
          {route.capAmount && (
            <div className="bg-[#fbf8f3] border-l-4 border-[#c57b4b] p-4 rounded-r-lg">
              <span className="font-montserrat text-xs uppercase font-bold text-[#c57b4b] tracking-wider block">
                Statutory Allowance / Cap
              </span>
              <span className="font-inter font-bold text-xl sm:text-2xl text-[#0c2940]">
                {route.capAmount}
              </span>
            </div>
          )}

          {/* Full Description */}
          <div>
            <h3 className="font-montserrat text-xs uppercase tracking-wider text-[#3f6d67] font-bold mb-2 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#39918d]" />
              Regulatory Mechanism
            </h3>
            <p className="font-roboto text-sm sm:text-base text-[#0c2940]/90 leading-relaxed">
              {route.fullDesc}
            </p>
          </div>

          {/* Key Requirements */}
          <div>
            <h3 className="font-montserrat text-xs uppercase tracking-wider text-[#3f6d67] font-bold mb-3 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-[#39918d]" />
              Qualification & Compliance Checklist
            </h3>
            <ul className="space-y-2.5">
              {route.keyRequirements.map((req, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm font-roboto text-[#0c2940]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#39918d] mt-2 shrink-0" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Important Watch-Outs */}
          <div className="bg-[#fff9f4] border border-[#c57b4b]/30 p-4 rounded-lg">
            <h3 className="font-montserrat text-xs uppercase tracking-wider text-[#c57b4b] font-bold mb-2.5 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#c57b4b]" />
              Advisor Watch-Outs & Pitfalls
            </h3>
            <ul className="space-y-2">
              {route.watchOuts.map((watch, i) => (
                <li key={i} className="text-xs sm:text-sm font-roboto text-[#0c2940]/90 flex items-start gap-2">
                  <span className="text-[#c57b4b] font-bold shrink-0">!</span>
                  <span>{watch}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Stacking Opportunities */}
          <div>
            <h3 className="font-montserrat text-xs uppercase tracking-wider text-[#0c2940] font-bold mb-3 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#f8c51c]" />
              How to Stack with Other Routes
            </h3>
            <div className="flex flex-wrap gap-2">
              {route.stackableWith.map((item, idx) => (
                <span
                  key={idx}
                  className="bg-[#0c2940]/5 border border-[#39918d]/30 text-[#0c2940] text-xs px-3 py-1.5 rounded-md font-roboto font-medium"
                >
                  + {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-[#f2f6f9] px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 mt-auto">
          <button
            onClick={handleCopySummary}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-[#3f6d67]/40 text-[#0c2940] rounded text-xs font-montserrat font-semibold hover:bg-gray-50 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-600" />
                Copied to Clipboard!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#39918d]" />
                Copy Advisor Summary
              </>
            )}
          </button>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 bg-[#0c2940] text-[#f8c51c] font-montserrat text-xs font-bold rounded hover:bg-[#163b5a] transition-colors cursor-pointer"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
