import { useEffect, useRef, useState, useMemo } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import { BookOpen, Radio, Crosshair } from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';

interface TacticalGlobe3DProps {
  isDetailView?: boolean;
}

export const TacticalGlobe3D = ({ isDetailView = false }: TacticalGlobe3DProps) => {
  const { incidents, selectedIncidentId, selectIncident, openResolvedDossier, openDeepDossier, theme } = useTacticalStore();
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

  // Points data: Malaga HQ (Defended) + Threat Origins + Victim Targets
  const pointsData = useMemo(() => {
    const malagaPoint = {
      id: 'malaga-hq',
      name: 'SEDE CENTRAL MALAGA (ETSII UMA)',
      location: 'Malaga, Espana',
      lng: -4.4214,
      lat: 36.7213,
      color: '#22c55e',
      size: 1.05,
      isOrigin: false,
    };

    if (isDetailView && selectedIncident) {
      return [
        {
          id: selectedIncident.id,
          name: `ORIGEN ATACANTE: ${selectedIncident.id} [${selectedIncident.sourceCountry}]`,
          location: selectedIncident.sourceLocation,
          lng: selectedIncident.coordinates[0],
          lat: selectedIncident.coordinates[1],
          color: selectedIncident.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#ef4444',
          size: 1.1,
          isOrigin: true,
        },
        {
          id: `target-${selectedIncident.id}`,
          name: `OBJETIVO: ${selectedIncident.targetEntity} [${selectedIncident.targetScope}]`,
          location: selectedIncident.affectedRegion,
          lng: selectedIncident.targetCoordinates[0],
          lat: selectedIncident.targetCoordinates[1],
          color: '#38bdf8',
          size: 0.95,
          isOrigin: false,
        },
        malagaPoint,
      ];
    }

    // Step 2 Global Macro: All threat origins + All victim targets + Malaga HQ
    const threatPoints = incidents.map((inc) => ({
      id: inc.id,
      name: `ORIGEN: ${inc.id} (${inc.name}) [${inc.sourceCountry}]`,
      location: inc.sourceLocation,
      lng: inc.coordinates[0],
      lat: inc.coordinates[1],
      color: inc.quarantineStatus === 'CONTAINED' ? '#22c55e' : (inc.id === selectedIncidentId ? '#38bdf8' : '#ef4444'),
      size: inc.id === selectedIncidentId ? 1.05 : 0.8,
      isOrigin: true,
    }));

    const targetPoints = incidents.map((inc) => ({
      id: `target-${inc.id}`,
      name: `OBJETIVO: ${inc.targetEntity} [${inc.targetScope}]`,
      location: inc.affectedRegion,
      lng: inc.targetCoordinates[0],
      lat: inc.targetCoordinates[1],
      color: inc.quarantineStatus === 'CONTAINED' ? '#22c55e' : (inc.id === selectedIncidentId ? '#38bdf8' : '#f59e0b'),
      size: inc.id === selectedIncidentId ? 0.95 : 0.65,
      isOrigin: false,
    }));

    return [...threatPoints, ...targetPoints, malagaPoint];
  }, [isDetailView, selectedIncident, incidents, selectedIncidentId]);

  // Arcs from threat coordinates to victim target coordinates
  const arcsData = useMemo(() => {
    if (isDetailView && selectedIncident) {
      return [
        {
          startLng: selectedIncident.coordinates[0],
          startLat: selectedIncident.coordinates[1],
          endLng: selectedIncident.targetCoordinates[0],
          endLat: selectedIncident.targetCoordinates[1],
          color: selectedIncident.quarantineStatus === 'CONTAINED' 
            ? ['#22c55e', '#22c55e'] 
            : ['#ef4444', '#38bdf8'],
        },
      ];
    }

    // Global view: Show all ballistic threat arcs connecting origin to target
    return incidents.map((inc) => ({
      startLng: inc.coordinates[0],
      startLat: inc.coordinates[1],
      endLng: inc.targetCoordinates[0],
      endLat: inc.targetCoordinates[1],
      color: inc.quarantineStatus === 'CONTAINED' 
        ? ['#22c55e', '#22c55e'] 
        : (inc.id === selectedIncidentId ? ['#38bdf8', '#38bdf8'] : ['#ef4444', '#f59e0b']),
    }));
  }, [isDetailView, selectedIncident, incidents, selectedIncidentId]);

  // Concentric radar blast radius rings at target coordinates
  const ringsData = useMemo(() => {
    if (isDetailView && selectedIncident) {
      return [
        {
          lat: selectedIncident.targetCoordinates[1],
          lng: selectedIncident.targetCoordinates[0],
          maxR: selectedIncident.targetScope === 'GLOBAL' ? 18 : (selectedIncident.targetScope === 'REGIONAL_MX' ? 13 : 9),
          propagationSpeed: 3.2,
          repeatPeriod: 1000,
          color: selectedIncident.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#ef4444',
        },
      ];
    }

    return incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      const isSel = inc.id === selectedIncidentId;
      return {
        lat: inc.targetCoordinates[1],
        lng: inc.targetCoordinates[0],
        maxR: inc.targetScope === 'GLOBAL' ? 16 : (inc.targetScope === 'REGIONAL_MX' ? 12 : 8),
        propagationSpeed: isSel ? 3.5 : 2.0,
        repeatPeriod: isSel ? 900 : 1500,
        color: isCont ? '#22c55e' : (isSel ? '#38bdf8' : '#ef4444'),
      };
    });
  }, [incidents, isDetailView, selectedIncident, selectedIncidentId]);

  // Ensure camera controls have strict zoom limits on mount and updates
  useEffect(() => {
    const applyLimits = () => {
      const globe = globeRef.current;
      if (!globe) return;
      const controls = globe.controls();
      if (controls) {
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
      if (controls) controls.autoRotate = false;
      globe.pointOfView(
        {
          lat: (selectedIncident.coordinates[1] + selectedIncident.targetCoordinates[1]) / 2,
          lng: (selectedIncident.coordinates[0] + selectedIncident.targetCoordinates[0]) / 2,
          altitude: 2.3,
        },
        1200
      );
    } else {
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.55;
      }
      globe.pointOfView({ altitude: 1.6 }, 1000);
    }
  }, [isDetailView, selectedIncident]);

  const handlePointClick = (point: any) => {
    if (point && point.id && point.id !== 'malaga-hq') {
      const cleanId = point.id.replace('target-', '');
      const inc = incidents.find((i) => i.id === cleanId);
      if (inc?.quarantineStatus === 'CONTAINED') {
        openResolvedDossier(cleanId);
      } else {
        selectIncident(cleanId);
      }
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

        // Threat Points, Target Assets & Malaga HQ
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

        // Radar Blast Radius Rings
        ringsData={ringsData}
        ringLat="lat"
        ringLng="lng"
        ringColor="color"
        ringMaxRadius="maxR"
        ringPropagationSpeed="propagationSpeed"
        ringRepeatPeriod="repeatPeriod"
      />



      {/* Orbit & Navigation HUD Hint */}
      <div
        className={`absolute bottom-3 right-3 pointer-events-none p-2 rounded-lg border font-mono text-[10px] space-y-0.5 ${
          isDark
            ? 'bg-[#09090b]/80 border-neutral-800 text-neutral-400'
            : 'bg-white/90 border-slate-300 text-slate-700 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-2">
          <Crosshair className="w-3 h-3 text-cyan-500" />
          <span>ORBITAL 3D // CLIC EN NODO PARA INSPECCIÓN FORENSE</span>
        </div>
        <div className="text-[9px] text-neutral-500">REACT-GLOBE.GL // ANILLOS RADAR DE ZONA DE AFECTACIÓN</div>
      </div>
    </div>
  );
};
