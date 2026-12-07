import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { DemoForm } from './DemoForm';

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DemoModal: React.FC<DemoModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-[#040515]/85 backdrop-blur-md transition-opacity" 
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="relative w-full max-w-2xl bg-[#0c0e24] border border-[#2D313E] rounded-2xl p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg text-[#7C8493] hover:text-white hover:bg-white/5 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6 space-y-1.5 text-left">
          <div className="text-xs font-sans text-[#D6D6FF]/80 tracking-wider uppercase">
            Schedule a Technical Walkthrough
          </div>
          <h2 id="modal-title" className="text-2xl font-heading font-semibold text-white">
            Connect Your Accommodation Ecosystem
          </h2>
          <p className="text-sm text-[#D6D6FF]">
            Discuss how hotel and room mapping can support your accommodation content workflows.
          </p>
        </div>

        {/* Demo Form */}
        <DemoForm onSuccess={() => {}} />
      </div>
    </div>
  );
};
