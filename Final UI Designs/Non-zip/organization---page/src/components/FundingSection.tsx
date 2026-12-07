import React, { useState } from 'react';
import { RouteDetailModal } from '../funding-ai-upskilling-—-where-the-money-comes-from/src/components/RouteDetailModal';
import { WidescreenInfographic } from '../funding-ai-upskilling-—-where-the-money-comes-from/src/components/WidescreenInfographic';

export const FundingSection: React.FC = () => {
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  return (
    <section
      id="funding"
      aria-label="Funding AI upskilling"
      className="scroll-mt-24 bg-[#091f31] py-6 sm:py-10 border-y border-[#39918d]/25"
    >
      <div className="mx-auto w-full">
        <WidescreenInfographic onSelectRoute={setSelectedRouteId} />
      </div>

      <RouteDetailModal
        routeId={selectedRouteId}
        onClose={() => setSelectedRouteId(null)}
        onSelectAnotherRoute={setSelectedRouteId}
      />
    </section>
  );
};
