import React, { Suspense, lazy } from 'react';
import { VisualScene } from './ImmersiveVisual';

const ImmersiveVisual = lazy(() =>
  import('./ImmersiveVisual').then((module) => ({ default: module.ImmersiveVisual })),
);

interface SceneVisualProps {
  scene: VisualScene;
  className: string;
  label: string;
}

export const SceneVisual: React.FC<SceneVisualProps> = ({ scene, className, label }) => (
  <Suspense fallback={<div className={`bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.12),transparent_68%)] ${className}`} />}>
    <ImmersiveVisual scene={scene} className={className} label={label} />
  </Suspense>
);
