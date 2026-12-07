import React from 'react';
import { NavRoute } from '../types';
import logo from '../assets/vervotech-logo.png';

interface FooterProps {
  onNavigate: (route: NavRoute) => void;
  onOpenDemo: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenDemo }) => (
  <footer className="border-t border-[#2D313E] bg-[#040515] px-4 py-10 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-8 border-b border-[#2D313E] pb-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md space-y-4">
          <a
            href="#home"
            className="inline-flex min-h-11 items-center rounded-lg"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
          >
            <img src={logo} alt="Vervotech, a Juniper Group CSI company — home" className="h-10 w-auto" width={640} height={193} />
          </a>
          <p className="text-sm leading-relaxed text-[#7C8493]">
            Accommodation content intelligence for travel businesses.
          </p>
          <a className="text-sm text-[#D6D6FF]/80 hover:text-white" href="mailto:contact@vervotech.com">
            contact@vervotech.com
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-[#D6D6FF] [&>*]:inline-flex [&>*]:min-h-11 [&>*]:items-center">
          <button onClick={onOpenDemo} className="text-white transition-colors hover:text-[#D6D6FF]/80">
            Book a demo
          </button>
          <button onClick={() => onNavigate('privacy')} className="transition-colors hover:text-white">
            Privacy Policy
          </button>
          <button onClick={() => onNavigate('terms')} className="transition-colors hover:text-white">
            Terms and Conditions
          </button>
          <a href="https://www.linkedin.com/company/vervotech/" target="_blank" rel="noreferrer" className="transition-colors hover:text-white">
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-6 text-xs text-[#7C8493] sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} Vervotech Technologies. All rights reserved.</span>
        <span>Accommodation content intelligence</span>
      </div>
    </div>
  </footer>
);
