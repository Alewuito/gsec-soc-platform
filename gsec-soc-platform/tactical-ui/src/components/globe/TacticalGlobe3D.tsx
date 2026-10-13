import { useEffect, useRef, useState, useMemo } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import { useTacticalStore } from '../../store/useTacticalStore';

interface TacticalGlobe3DProps {
  isDetailView?: boolean;
}

export const TacticalGlobe3D = ({ isDetailView = false }: TacticalGlobe3DProps) => {
  const { incidents, selectedIncidentId, selectIncident, theme } = useTacticalStore();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const [countries, setCountries] = useState<any[]>([]);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight - 48 : 800,
  });

  // Load World Countries GeoJSON for crisp continent boundaries
  useEffect(() => {
    fetch('/ne_110m_admin_0_countries.geojson')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.features) {
          setCountries(data.features);
        }
      })
      .catch((err) => {
        console.warn('Fallback to local textures:', err);
      });
  }, []);

  // Measure container dimensions for massive, edge-to-edge rendering
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const clientWidth = containerRef.current.clientWidth || window.innerWidth;
        const clientHeight = containerRef.current.clientHeight || (window.innerHeight - 48);
        if (clientWidth > 0 && clientHeight > 0) {
          setDimensions({ width: clientWidth, height: clientHeight });
        }
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    const observer = new ResizeObserver(updateSize);
    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      window.removeEventListener('resize', updateSize);
      observer.disconnect();
    };
  }, []);

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId),
    [incidents, selectedIncidentId]
  );

  // Points data: Malaga HQ (Defended) + Hostile zero-day points
  const pointsData = useMemo(() => {
    const malagaPoint = {
      id: 'malaga-hq',
      name: 'SEDE CENTRAL MALAGA (ETSII UMA)',
      location: 'Malaga, Espana',
      lng: -4.4214,
      lat: 36.7213,
      color: '#22c55e',
      size: 0.95,
      isOrigin: false,
    };

    if (isDetailView && selectedIncident) {
      return [
        {
          id: selectedIncident.id,
          name: `${selectedIncident.id}: ${selectedIncident.name}`,
          location: selectedIncident.sourceLocation,
          lng: selectedIncident.coordinates[0],
          lat: selectedIncident.coordinates[1],
          color: selectedIncident.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#ef4444',
          size: 1.1,
          isOrigin: true,
        },
        malagaPoint,
      ];
    }

    // Step 2 Global Macro: All 12 threat points + Malaga HQ
    const threatPoints = incidents.map((inc) => ({
      id: inc.id,
      name: `${inc.id}: ${inc.name}`,
      location: inc.sourceLocation,
      lng: inc.coordinates[0],
      lat: inc.coordinates[1],
      color: inc.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#ef4444',
      size: 0.85,
      isOrigin: true,
    }));

    return [...threatPoints, malagaPoint];
  }, [isDetailView, selectedIncident, incidents]);

  // Arcs from threat coordinates to Malaga HQ
  const arcsData = useMemo(() => {
    if (isDetailView && selectedIncident) {
      return [
        {
          startLng: selectedIncident.coordinates[0],
          startLat: selectedIncident.coordinates[1],
          endLng: -4.4214,
          endLat: 36.7213,
          color: selectedIncident.quarantineStatus === 'CONTAINED' 
            ? ['#22c55e', '#22c55e'] 
            : ['#ef4444', '#ef4444'],
        },
      ];
    }

    // Global view: Show all ballistic threat arcs converging on Malaga HQ
    return incidents.map((inc) => ({
      startLng: inc.coordinates[0],
      startLat: inc.coordinates[1],
      endLng: -4.4214,
      endLat: 36.7213,
      color: inc.quarantineStatus === 'CONTAINED' 
        ? ['#22c55e', '#22c55e'] 
        : ['#ef4444', '#ef4444'],
    }));
  }, [isDetailView, selectedIncident, incidents]);

  // Ensure camera controls have strict zoom limits on mount and updates
  useEffect(() => {
    const applyLimits = () => {
      const globe = globeRef.current;
      if (!globe) return;
      const controls = globe.controls();
      if (controls) {
        // Strict boundary: globe radius is 100.
        // maxDistance = 360 prevents globe from shrinking into a tiny dot ("enano").
        // minDistance = 120 allows zoom-in inspection without clipping the surface.
        controls.maxDistance = 360;
        controls.minDistance = 120;
      }
    };
    applyLimits();
    const timer = setTimeout(applyLimits, 300);
    return () => clearTimeout(timer);
  }, []);

  // Camera animation & rotation control
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const controls = globe.controls();
    if (controls) {
      controls.maxDistance = 360;
      controls.minDistance = 120;
    }

    if (isDetailView && selectedIncident) {
      // STOP auto-rotating and focus with balanced panoramic altitude (no hemisphere clipping)
      if (controls) controls.autoRotate = false;
      globe.pointOfView(
        {
          lat: (selectedIncident.coordinates[1] + 36.7213) / 2,
          lng: (selectedIncident.coordinates[0] + (-4.4214)) / 2,
          altitude: 2.3, // Comfortable panoramic altitude: full Earth is visible without clipping!
        },
        1200
      );
    } else {
      // START continuous orbital auto-rotation in Step 2 Global View
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.55;
      }
      // In Step 2, balanced global altitude: panoramic, comfortable overview
      globe.pointOfView({ altitude: 1.6 }, 1000);
    }
  }, [isDetailView, selectedIncident]);

  const handlePointClick = (point: any) => {
    if (point && point.id && point.id !== 'malaga-hq') {
      selectIncident(point.id);
    }
  };

  // High-Contrast Theme Color Palette
  const isDark = theme === 'dark';
  const bgColor = isDark ? '#000000' : '#f8fafc';
  const continentColor = isDark ? '#1e293b' : '#ffffff';
  const continentBorder = isDark ? '#38bdf8' : '#64748b';
  const atmosphereColor = isDark ? '#38bdf8' : '#94a3b8';

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-0 overflow-hidden select-none flex items-center justify-center transition-colors duration-300 ${
        isDark ? 'bg-[#000000]' : 'bg-[#f8fafc]'
      }`}
    >
      <Globe
        ref={globeRef}
        width={dimensions.width}
        height={dimensions.height}
        globeImageUrl={isDark ? '/textures/earth-dark.jpg' : '/textures/earth-topology.png'}
        bumpImageUrl="/textures/earth-topology.png"
        backgroundColor={bgColor}
        showAtmosphere={true}
        atmosphereColor={atmosphereColor}
        atmosphereAltitude={0.14}
        
        // High-contrast continent polygons
        polygonsData={countries}
        polygonCapColor={() => continentColor}
        polygonSideColor={() => (isDark ? '#0f172a' : '#e2e8f0')}
        polygonStrokeColor={() => continentBorder}
        polygonAltitude={0.008}

        // Threat Points & Malaga HQ
        pointsData={pointsData}
        pointLat="lat"
        pointLng="lng"
        pointColor="color"
        pointRadius="size"
        pointAltitude={0.025}
        pointResolution={28}
        onPointClick={handlePointClick}

        // Ballistic Attack Arcs
        arcsData={arcsData}
        arcStartLat="startLat"
        arcStartLng="startLng"
        arcEndLat="endLat"
        arcEndLng="endLng"
        arcColor="color"
        arcDashLength={0.4}
        arcDashGap={0.2}
        arcDashAnimateTime={2000}
        arcStroke={isDetailView ? 2.2 : 1.4}
        arcAltitude={isDetailView ? 0.35 : 0.25}
      />
    </div>
  );
};
