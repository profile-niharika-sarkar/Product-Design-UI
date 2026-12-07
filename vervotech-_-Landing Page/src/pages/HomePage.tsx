import React from 'react';
import { NavRoute } from '../types';
import { HeroLanding } from '../components/HeroLanding';
import { ProblemSection } from '../components/ProblemSection';
import { IntelligenceEngine } from '../components/IntelligenceEngine';
import { PlatformFlow } from '../components/PlatformFlow';
import { EcosystemSolutions } from '../components/EcosystemSolutions';
import { PlatformCapabilities } from '../components/PlatformCapabilities';
import { TrustSection } from '../components/TrustSection';
import { FAQSection } from '../components/FAQSection';
import { LeadGenSection } from '../components/LeadGenSection';
import { TestimonialSection } from '../components/TestimonialSection';

interface HomePageProps {
  onNavigate: (route: NavRoute) => void;
  onOpenDemo: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenDemo }) => (
  <div className="relative w-full">
    <HeroLanding onOpenDemo={onOpenDemo} />

    <div id="problem-section"><ProblemSection onExploreEngine={() => document.getElementById('engine-section')?.scrollIntoView({ behavior: 'smooth' })} /></div>
    <div id="engine-section"><IntelligenceEngine /></div>
    <div id="platform-section"><PlatformFlow /></div>
    <div id="solutions-section"><EcosystemSolutions onNavigate={onNavigate} /></div>
    <div id="capabilities-section"><PlatformCapabilities onOpenDemo={onOpenDemo} /></div>
    <TestimonialSection />
    <TrustSection />
    <div id="faq-section"><FAQSection onOpenDemo={onOpenDemo} /></div>
    <LeadGenSection onSuccess={() => {}} />
  </div>
);
