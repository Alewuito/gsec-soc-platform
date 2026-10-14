import { useEffect, useRef, useState, useMemo } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import { BookOpen, Radio, Crosshair, ShieldCheck, ShieldAlert, Globe2 } from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import worldGeoJson from '../../data/world.json';

interface TacticalGlobe3DProps {
  isDetailView?: boolean;
}

const COUNTRY_NAME_TO_ISO3: Record<string, string> = {
  'españa': 'ESP',
  'espana': 'ESP',
  'spain': 'ESP',
  'mexico': 'MEX',
  'méxico': 'MEX',
  'bulgaria': 'BGR',
  'singapur': 'SGP',
  'singapore': 'SGP',
  'brasil': 'BRA',
  'brazil': 'BRA',
  'estados unidos': 'USA',
  'united states of america': 'USA',
  'usa': 'USA',
  'japon': 'JPN',
  'japón': 'JPN',
  'japan': 'JPN',
  'alemania': 'DEU',
  'germany': 'DEU',
  'australia': 'AUS',
  'india': 'IND',
  'sudafrica': 'ZAF',
  'sudáfrica': 'ZAF',
  'south africa': 'ZAF',
  'emiratos arabes unidos': 'ARE',
  'emiratos árabes unidos': 'ARE',
  'united arab emirates': 'ARE',
  'corea del sur': 'KOR',
  'south korea': 'KOR',
  'china': 'CHN',
  'rusia': 'RUS',
  'russia': 'RUS',
};

export const TacticalGlobe3D = ({ isDetailView = false }: TacticalGlobe3DProps) => {
  const { incidents, selectedIncidentId, selectIncident, openResolvedDossier, openDeepDossier, theme } = useTacticalStore();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  // Synchronous, instant load of all 177 sovereign country boundaries from world.json
  const countries = useMemo(() => (worldGeoJson as any)?.features || [], []);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight - 48 : 800,
  });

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

  // Helper to resolve feature's ISO3 identifier
  const getFeatureIso = (feat: any): string => {
    const p = feat?.properties;
    if (!p) return '';
    const iso = p.ISO_A3 || p.ADM0_A3 || '';
    if (iso && iso !== '-99') return iso.toUpperCase();
    const name = (p.NAME || p.ADMIN || '').toLowerCase();
    return (COUNTRY_NAME_TO_ISO3[name] || '').toUpperCase();
  };

  // Map of hostile countries from incidents
  const threatIsoMap = useMemo(() => {
    const map = new Map<string, (typeof incidents)[0]>();
    incidents.forEach((inc) => {
      const clean = inc.sourceCountry.trim().toLowerCase();
      const iso = COUNTRY_NAME_TO_ISO3[clean] || clean;
      map.set(iso.toUpperCase(), inc);
    });
    return map;
  }, [incidents]);

  const selectedThreatIso = useMemo(() => {
    if (!selectedIncident) return null;
    const clean = selectedIncident.sourceCountry.trim().toLowerCase();
    return (COUNTRY_NAME_TO_ISO3[clean] || clean).toUpperCase();
  }, [selectedIncident]);

  const selectedTargetIso = useMemo(() => {
    if (!selectedIncident) return null;
    if (selectedIncident.targetScope === 'REGIONAL_MX') return 'MEX';
    if (selectedIncident.targetScope === 'NACIONAL_ES') return 'ESP';
    return null;
  }, [selectedIncident]);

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
        
        // Sovereign country divisions & Tactical threat highlighting
        polygonsData={countries}
        polygonsTransitionDuration={350}
        polygonCapColor={(feat: any) => {
          const iso = getFeatureIso(feat);
          // 1. España (Sede Central Málaga ETSII UMA - Defendida)
          if (iso === 'ESP') {
            return isDark ? 'rgba(16, 185, 129, 0.45)' : 'rgba(16, 185, 129, 0.38)';
          }

          // 2. Origen hostil del incidente seleccionado
          if (selectedThreatIso && iso === selectedThreatIso) {
            if (selectedIncident?.quarantineStatus === 'CONTAINED') {
              return 'rgba(34, 197, 94, 0.48)';
            }
            return isDark ? 'rgba(239, 68, 68, 0.62)' : 'rgba(239, 68, 68, 0.52)';
          }

          // 3. Activo objetivo bajo asedio
          if (isDetailView && selectedTargetIso && iso === selectedTargetIso) {
            return isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(14, 165, 233, 0.40)';
          }

          // 4. Modo Global: Cualquier país origen de amenaza activa
          if (!isDetailView && threatIsoMap.has(iso)) {
            const inc = threatIsoMap.get(iso)!;
            if (inc.quarantineStatus === 'CONTAINED') {
              return 'rgba(34, 197, 94, 0.35)';
            }
            return isDark ? 'rgba(239, 68, 68, 0.45)' : 'rgba(239, 68, 68, 0.38)';
          }

          // 5. Países nominales: división cartográfica nítida
          return isDark ? 'rgba(30, 41, 59, 0.50)' : 'rgba(241, 245, 249, 0.70)';
        }}
        polygonSideColor={(feat: any) => {
          const iso = getFeatureIso(feat);
          if (iso === 'ESP') return isDark ? 'rgba(5, 150, 105, 0.6)' : 'rgba(5, 150, 105, 0.4)';
          if (selectedThreatIso && iso === selectedThreatIso) return 'rgba(185, 28, 28, 0.6)';
          if (threatIsoMap.has(iso)) return 'rgba(185, 28, 28, 0.5)';
          return isDark ? 'rgba(15, 23, 42, 0.4)' : 'rgba(203, 213, 225, 0.4)';
        }}
        polygonStrokeColor={(feat: any) => {
          const iso = getFeatureIso(feat);
          if (iso === 'ESP') return '#10b981';
          if (selectedThreatIso && iso === selectedThreatIso) {
            return selectedIncident?.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#ef4444';
          }
          if (isDetailView && selectedTargetIso && iso === selectedTargetIso) {
            return '#38bdf8';
          }
          if (!isDetailView && threatIsoMap.has(iso)) {
            const inc = threatIsoMap.get(iso)!;
            return inc.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#ef4444';
          }
          return isDark ? 'rgba(56, 189, 248, 0.48)' : 'rgba(100, 116, 139, 0.65)';
        }}
        polygonAltitude={(feat: any) => {
          const iso = getFeatureIso(feat);
          if (selectedThreatIso && iso === selectedThreatIso) return 0.024;
          if (iso === 'ESP') return 0.018;
          if (isDetailView && selectedTargetIso && iso === selectedTargetIso) return 0.015;
          if (!isDetailView && threatIsoMap.has(iso)) return 0.014;
          return 0.007;
        }}
        polygonLabel={(d: any) => {
          const p = d?.properties || {};
          const iso = getFeatureIso(d);
          const name = p.NAME || p.ADMIN || 'Territorio';
          const isMalaga = iso === 'ESP';
          const inc = threatIsoMap.get(iso);
          const isThreat = Boolean(inc);
          const isTarget = isDetailView && iso === selectedTargetIso;

          return `
            <div style="background: rgba(9, 9, 11, 0.94); border: 1px solid ${
              isThreat ? '#ef4444' : isMalaga ? '#10b981' : isTarget ? '#38bdf8' : '#3f3f46'
            }; padding: 6px 10px; border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #f4f4f5; box-shadow: 0 4px 16px rgba(0,0,0,0.6); pointer-events: none; max-width: 290px;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 3px;">
                <span style="font-weight: bold; color: ${
                  isThreat ? '#f87171' : isMalaga ? '#34d399' : isTarget ? '#38bdf8' : '#e4e4e7'
                };">${name.toUpperCase()}</span>
                <span style="font-size: 9px; padding: 1px 4px; border-radius: 3px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15);">${iso}</span>
              </div>
              ${
                isMalaga
                  ? '<div style="color: #34d399; font-size: 10px; font-weight: 600;">🛡️ SEDE CENTRAL DEFENDIDA (MALAGA HQ)</div>'
                  : ''
              }
              ${
                isThreat && inc
                  ? `<div style="color: #ef4444; font-size: 10px; font-weight: 600;">⚠️ VECTOR DE AMENAZA: ${inc.id}</div>
                     <div style="color: #a1a1aa; font-size: 9px; margin-top: 2px;">${inc.name} (${inc.cveId})</div>
                     <div style="color: ${inc.quarantineStatus === 'CONTAINED' ? '#22c55e' : '#f59e0b'}; font-size: 9px; margin-top: 1px;">ESTADO: ${inc.quarantineStatus} (Clic para inspección)</div>`
                  : ''
              }
              ${
                isTarget
                  ? '<div style="color: #38bdf8; font-size: 10px; font-weight: 600;">🎯 OBJETIVO DE LA CAMPAÑA HOSTIL</div>'
                  : ''
              }
              ${
                !isMalaga && !isThreat && !isTarget
                  ? '<div style="color: #71717a; font-size: 9px;">NACIÓN NOMINAL // SIN ACTIVIDAD HOSTIL DETECTADA</div>'
                  : ''
              }
            </div>
          `;
        }}
        onPolygonClick={(d: any) => {
          const iso = getFeatureIso(d);
          const inc = threatIsoMap.get(iso);
          if (inc) {
            if (inc.quarantineStatus === 'CONTAINED') {
              openResolvedDossier(inc.id);
            } else {
              selectIncident(inc.id);
            }
          }
        }}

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

      {/* Cartografía Táctica: Leyenda de División de Países Resaltados */}
      <div
        className={`absolute bottom-3 left-3 pointer-events-none p-2.5 rounded-lg border font-mono text-[10px] space-y-1 backdrop-blur-md shadow-md ${
          isDark
            ? 'bg-[#09090b]/85 border-neutral-800 text-neutral-300'
            : 'bg-white/90 border-slate-300 text-slate-800 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-1.5 font-bold text-[11px] mb-1">
          <Globe2 className="w-3.5 h-3.5 text-cyan-500" />
          <span>DIVISIÓN SOBERANA // PAÍSES RESALTADOS</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/30" />
          <span>ESPAÑA (MÁLAGA HQ) — PERÍMETRO DEFENDIDO</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-500/30" />
          <span>ORÍGENES HOSTILES — {threatIsoMap.size} NACIONES IDENTIFICADAS</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm border border-cyan-400/80 bg-slate-800/40" />
          <span>177 LÍMITES FRONTERIZOS SOBERANOS</span>
        </div>
      </div>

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
          <span>ORBITAL 3D // CLIC EN PAÍS O NODO PARA INSPECCIÓN</span>
        </div>
        <div className="text-[9px] text-neutral-500">REACT-GLOBE.GL // ANILLOS RADAR DE ZONA DE AFECTACIÓN</div>
      </div>
    </div>
  );
};
