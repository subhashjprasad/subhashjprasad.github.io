import React, { lazy, Suspense, useState } from 'react';
import './App.css';
import Portfolio from './components/Portfolio';

const loadThreeDExperience = () => import('./ThreeDExperience');
const ThreeDExperience = lazy(loadThreeDExperience);
const preload3D = () => {
  // Hover/focus is optional warming; an unsuccessful prefetch must not reject unhandled.
  void loadThreeDExperience().catch(() => {});
};

const App = () => {
  const [is3D, setIs3D] = useState(false);

  return (
    <div className="root">
      {is3D ? (
        <Suspense fallback={<div className="experience-loading" role="status">Loading 3D playground…</div>}>
          <ThreeDExperience />
        </Suspense>
      ) : (
        <Portfolio launch3D={() => setIs3D(true)} preload3D={preload3D} />
      )}
    </div>
  );
};

export default App;
