import React, { useState, useEffect } from 'react';
import { NavRoute } from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DemoModal } from './components/DemoModal';
import { HomePage } from './pages/HomePage';
import { HotelMappingPage } from './pages/HotelMappingPage';
import { RoomMappingPage } from './pages/RoomMappingPage';
import { ProfitMaximizerPage } from './pages/ProfitMaximizerPage';
import { SolutionsPage } from './pages/SolutionsPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { CapabilitiesPage } from './pages/CapabilitiesPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { CompanyPage } from './pages/CompanyPage';
import { PricingPage } from './pages/PricingPage';
import { ContactPage } from './pages/ContactPage';
import { LegalPage } from './pages/LegalPage';

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<NavRoute>('home');
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);

  // Sync route changes with browser history state and window scroll
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentRoute]);

  const handleNavigate = (route: NavRoute) => {
    setCurrentRoute(route);
  };

  const handleOpenDemo = () => {
    setIsDemoModalOpen(true);
  };

  const renderCurrentPage = () => {
    switch (currentRoute) {
      case 'hotel-mapping':
        return <HotelMappingPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'room-mapping':
        return <RoomMappingPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'profit-maximizer':
        return <ProfitMaximizerPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'solutions':
        return <SolutionsPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'solution-otas':
        return <SolutionsPage initialAudience="otas" onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'solution-bedbanks':
        return <SolutionsPage initialAudience="bedbanks" onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'solution-wholesalers':
        return <SolutionsPage initialAudience="hotel-wholesalers" onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'solution-aggregators':
        return <SolutionsPage initialAudience="aggregators" onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'solution-tech':
        return <SolutionsPage initialAudience="tech-providers" onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'suppliers':
        return <SuppliersPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'capabilities':
        return <CapabilitiesPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'resources':
        return <ResourcesPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'about':
        return <CompanyPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'pricing':
        return <PricingPage onOpenDemo={handleOpenDemo} onNavigate={handleNavigate} />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <LegalPage type="privacy" />;
      case 'terms':
        return <LegalPage type="terms" />;
      case 'home':
      default:
        return <HomePage onNavigate={handleNavigate} onOpenDemo={handleOpenDemo} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#040515] text-[#D6D6FF] flex flex-col font-sans selection:bg-[#6366F1]/30 selection:text-white antialiased">
      <a href="#main-content" className="skip-link">Skip to main content</a>

      {/* Top Bar Contract Navigation */}
      <Navbar
        onOpenDemo={handleOpenDemo}
        onNavigate={handleNavigate}
        currentRoute={currentRoute}
      />

      {/* Main Page Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {renderCurrentPage()}
      </main>

      {/* Comprehensive Enterprise Footer */}
      <Footer
        onNavigate={handleNavigate}
        onOpenDemo={handleOpenDemo}
      />

      {/* Sitewide Lead Generation Demo Modal */}
      <DemoModal
        isOpen={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
      />
    </div>
  );
}
