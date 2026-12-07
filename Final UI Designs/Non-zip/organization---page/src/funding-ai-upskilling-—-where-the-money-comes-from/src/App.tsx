/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { WidescreenInfographic } from './components/WidescreenInfographic';
import { RouteDetailModal } from './components/RouteDetailModal';

export default function App() {
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#0c2940] flex flex-col justify-center items-center py-2 sm:py-4 px-2 sm:px-4 md:px-6">
      {/* 1920 x 1080 Widescreen Infographic Container */}
      <div className="w-full flex justify-center items-center">
        <WidescreenInfographic onSelectRoute={(id) => setSelectedRouteId(id)} />
      </div>

      {/* Accessible route details modal upon clicking any bullet */}
      <RouteDetailModal
        routeId={selectedRouteId}
        onClose={() => setSelectedRouteId(null)}
        onSelectAnotherRoute={(id) => setSelectedRouteId(id)}
      />
    </div>
  );
}
