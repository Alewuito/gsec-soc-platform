import { useEffect, useRef, useState, useMemo } from 'react';
import * as echarts from 'echarts';
import { BookOpen, Crosshair, Radio, ShieldAlert, X } from 'lucide-react';
import { useTacticalStore } from '../../store/useTacticalStore';
import worldGeoJson from '../../data/world.json';

// Ensure world map is registered synchronously at module evaluation
if (!echarts.getMap('world')) {
  echarts.registerMap('world', worldGeoJson as any);
}

export const TacticalFlatMap = () => {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  const { incidents, selectedIncidentId, selectIncident, openResolvedDossier, openDeepDossier, theme } = useTacticalStore();
  const isDark = theme === 'dark';

  const MALAGA_HQ: [number, number] = [-4.4212, 36.7201];

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId),
    [incidents, selectedIncidentId]
  );

  // 1. Observe and measure container dimensions with strict positive checks
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const parentRect = el.parentElement?.getBoundingClientRect();
      const viewportEl = el.closest('.map-viewport-container') || el.parentElement;
      const vpRect = viewportEl?.getBoundingClientRect();

      const w = Math.floor(vpRect?.width || rect.width || el.clientWidth || parentRect?.width || (window.innerWidth - 380));
      const h = Math.floor(vpRect?.height || rect.height || el.clientHeight || parentRect?.height || (window.innerHeight - 48));

      if (w > 50 && h > 50) {
        setDimensions((prev) => {
          if (prev && prev.width === w && prev.height === h) return prev;
          return { width: w, height: h };
        });
      }
    };

    measure();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const viewportEl = el.closest('.map-viewport-container');
        const vpH = viewportEl?.clientHeight;
        const vpW = viewportEl?.clientWidth;

        const w = Math.floor(width > 50 ? width : (vpW || window.innerWidth - 380));
        const h = Math.floor(height > 50 ? height : (vpH || window.innerHeight - 48));

        if (w > 50 && h > 50) {
          setDimensions((prev) => {
            if (prev && prev.width === w && prev.height === h) return prev;
            return { width: w, height: h };
          });
          if (chartInstance.current && !chartInstance.current.isDisposed()) {
            try {
              chartInstance.current.resize({ width: w, height: h });
            } catch (err) {
              console.warn('[TacticalFlatMap] resize warning:', err);
            }
          }
        }
      }
    });

    ro.observe(el);
    window.addEventListener('resize', measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // 2. Initialize and render ECharts map once container has valid positive dimensions
  useEffect(() => {
    if (!dimensions || !chartRef.current) return;
    if (!echarts.getMap('world')) {
      echarts.registerMap('world', worldGeoJson as any);
    }

    let chart = chartInstance.current;
    if (!chart || chart.isDisposed()) {
      const existing = echarts.getInstanceByDom(chartRef.current);
      if (existing && !existing.isDisposed()) {
        chart = existing;
      } else {
        chart = echarts.init(chartRef.current, undefined, {
          renderer: 'canvas',
          width: dimensions.width,
          height: dimensions.height,
        });
      }
      chartInstance.current = chart;

      // Click listener for interactive incident node inspection
      chart.on('click', (params: any) => {
        if (params.data && params.data.incidentId) {
          const inc = incidents.find((i) => i.id === params.data.incidentId);
          if (inc?.quarantineStatus === 'CONTAINED') {
            openResolvedDossier(params.data.incidentId);
          } else {
            selectIncident(params.data.incidentId);
          }
        }
      });
    } else {
      try {
        chart.resize({ width: dimensions.width, height: dimensions.height });
      } catch (e) {
        // Safe resize fallback
      }
    }

    // Build ballistic lines dataset connecting threat origin to victim target
    const linesData = incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      const isSelected = inc.id === selectedIncidentId;
      return {
        fromName: `${inc.sourceCountry} (${inc.id})`,
        toName: inc.targetEntity,
        coords: [inc.coordinates, inc.targetCoordinates || MALAGA_HQ],
        incidentId: inc.id,
        lineStyle: {
          color: isCont ? '#22c55e' : (isSelected ? '#38bdf8' : '#ef4444'),
          width: isSelected ? 2.4 : 1.4,
          opacity: isCont ? 0.45 : (isSelected ? 0.95 : 0.70),
          curveness: 0.22,
        },
      };
    });

    // Threat nodes dataset (Attacker infrastructure)
    const scatterData = incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      const isSelected = inc.id === selectedIncidentId;
      return {
        name: `${inc.id}: ${inc.name} [${inc.sourceCountry}]`,
        value: [inc.coordinates[0], inc.coordinates[1], 1],
        incidentId: inc.id,
        symbolSize: isSelected ? 12 : 8.5,
        itemStyle: {
          color: isCont ? '#22c55e' : (isSelected ? '#38bdf8' : '#ef4444'),
        },
      };
    });

    // Victim target nodes dataset (Targeted enterprise assets)
    const targetNodesData = incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      const isSelected = inc.id === selectedIncidentId;
      return {
        name: `OBJETIVO: ${inc.targetEntity} [${inc.affectedRegion}]`,
        value: [inc.targetCoordinates[0], inc.targetCoordinates[1], 80],
        incidentId: inc.id,
        symbol: 'diamond',
        symbolSize: isSelected ? 12 : 8,
        itemStyle: {
          color: isCont ? '#22c55e' : (isSelected ? '#38bdf8' : '#f59e0b'),
          borderColor: isDark ? '#000000' : '#ffffff',
          borderWidth: 1.5,
        },
      };
    });

    // Blast radius / impact area circles dataset
    const blastRadiusData = incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      const isSelected = inc.id === selectedIncidentId;
      const baseSize = inc.targetScope === 'GLOBAL' ? 70 : (inc.targetScope === 'REGIONAL_MX' ? 55 : 48);
      return {
        name: `RADIO DE IMPACTO: ${inc.targetEntity} [${inc.targetScope}]`,
        value: [inc.targetCoordinates[0], inc.targetCoordinates[1], 50],
        incidentId: inc.id,
        symbolSize: isSelected ? baseSize * 1.35 : baseSize,
        itemStyle: {
          color: isCont
            ? 'rgba(34, 197, 94, 0.16)'
            : (isSelected ? 'rgba(56, 189, 248, 0.28)' : 'rgba(239, 68, 68, 0.15)'),
          borderColor: isCont
            ? '#22c55e'
            : (isSelected ? '#38bdf8' : '#ef4444'),
          borderWidth: isSelected ? 2 : 1,
          borderType: 'dashed' as const,
        },
      };
    });

    // ECharts Ultra-Minimalist Cartography Configuration
    const option: echarts.EChartsOption = {
      backgroundColor: isDark ? '#000000' : '#e4e4e7',
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? '#09090b' : '#ffffff',
        borderColor: isDark ? '#27272a' : '#cbd5e1',
        textStyle: {
          color: isDark ? '#f4f4f5' : '#0f172a',
          fontFamily: 'JetBrains Mono',
          fontSize: 11,
        },
        formatter: (params: any) => {
          const inc = incidents.find((i) => i.id === params.data?.incidentId);
          if (!inc) {
            if (params.data?.name) return `<div style="font-weight: bold; font-family: 'JetBrains Mono';">${params.data.name}</div>`;
            return params.name;
          }

          const isBlast = params.seriesName === 'Zonas de Afectación';

          return `
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 11px; padding: 4px; max-width: 330px;">
              <div style="font-weight: bold; color: #38bdf8; margin-bottom: 3px; display: flex; align-items: center; justify-content: space-between;">
                <span>${inc.id} // ${inc.cveId}</span>
                <span style="font-size: 9px; padding: 1px 5px; border-radius: 3px; background: rgba(56,189,248,0.15); border: 1px solid rgba(56,189,248,0.4);">${inc.targetScope}</span>
              </div>
              <div style="font-weight: bold; color: ${isDark ? '#ffffff' : '#0f172a'}; margin-bottom: 6px;">
                ${inc.name}
              </div>

              <div style="background: ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'}; padding: 6px; border-radius: 6px; margin-bottom: 6px; border-left: 2px solid ${isBlast ? '#f59e0b' : '#ef4444'};">
                <div style="font-size: 10px; color: #a1a1aa;">ORIGEN ATACANTE:</div>
                <div style="font-size: 10px; color: ${isDark ? '#e4e4e7' : '#1e293b'};">${inc.sourceLocation}, ${inc.sourceCountry} (${inc.sourceIp})</div>
                
                <div style="font-size: 10px; color: #a1a1aa; margin-top: 4px;">ACTIVO BAJO ASIDIO:</div>
                <div style="font-size: 10px; color: ${isDark ? '#e4e4e7' : '#1e293b'};">${inc.targetEntity} (${inc.affectedRegion})</div>
              </div>

              <div style="border-top: 1px solid ${isDark ? '#27272a' : '#e2e8f0'}; padding-top: 5px;">
                <div style="font-size: 10px; color: #f59e0b; font-weight: bold; margin-bottom: 2px;">
                  RADIO DE AFECTACIÓN ESTIMADO: ~${inc.blastRadiusKm} KM
                </div>
                <div style="font-size: 9px; color: #a1a1aa; line-height: 1.3;">
                  ${inc.blastRadiusDescription}
                </div>
                <div style="font-size: 9px; color: #38bdf8; margin-top: 3px;">
                  Activos en riesgo: ${inc.affectedAssetCount} // Subredes: ${inc.blastRadiusSubnets.join(', ')}
                </div>
              </div>

              <div style="font-size: 9px; color: #22c55e; margin-top: 6px; text-align: center; border-top: 1px dashed ${isDark ? '#3f3f46' : '#cbd5e1'}; padding-top: 4px;">
                Clic para inspección forense en panel lateral
              </div>
            </div>
          `;
        },
      },
      geo: {
        map: 'world',
        roam: true, // Interactive mouse-wheel zooming and dragging enabled
        scaleLimit: {
          min: 1.25,
          max: 8.0,
        },
        zoom: 1.45,
        center: [12, 12],
        aspectScale: 0.85,
        layoutCenter: ['50%', '52%'],
        layoutSize: '135%',
        label: {
          show: false,
        },
        itemStyle: {
          areaColor: isDark ? '#18181b' : '#f4f4f5',
          borderColor: isDark ? '#2d2d30' : '#d4d4d8',
          borderWidth: 0.8,
        },
        emphasis: {
          itemStyle: {
            areaColor: isDark ? '#27272a' : '#e5e7eb',
          },
          label: {
            show: false,
          },
        },
      },
      series: [
        // 0. Blast Radius / Impact Zones (Pulsing dashed perimeter circles)
        {
          name: 'Zonas de Afectación',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 1,
          rippleEffect: {
            brushType: 'stroke',
            scale: 2.2,
            period: 4,
          },
          data: blastRadiusData,
        },
        // 1. Ballistic Attack Lines with animated flying particles
        {
          name: 'Vectores de Ataque',
          type: 'lines',
          coordinateSystem: 'geo',
          zlevel: 2,
          effect: {
            show: true,
            period: 4.5,
            trailLength: 0.35,
            symbol: 'arrow',
            symbolSize: 4.5,
          },
          data: linesData,
        },
        // 2. Incident Threat Nodes (Pulsing EffectScatter at Attacker Coordinates)
        {
          name: 'Nodos Atacantes',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 3,
          rippleEffect: {
            brushType: 'stroke',
            scale: 3.5,
            period: 3,
          },
          symbolSize: 8.5,
          data: scatterData,
        },
        // 3. Target Victim Assets (Diamond Markers)
        {
          name: 'Objetivos Corporativos',
          type: 'scatter',
          coordinateSystem: 'geo',
          zlevel: 3,
          data: targetNodesData,
        },
        // 4. Defended Center: Málaga HQ (ETSII UMA)
        {
          name: 'Sede Central Málaga',
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 4,
          rippleEffect: {
            brushType: 'stroke',
            scale: 4.5,
            period: 2.2,
          },
          symbolSize: 11,
          itemStyle: {
            color: '#22c55e',
          },
          data: [
            {
              name: 'SEDE CENTRAL MALAGA (ETSII UMA) [-4.4212, 36.7201]',
              value: [MALAGA_HQ[0], MALAGA_HQ[1], 100],
            },
          ],
        },
      ],
    };

    try {
      chart.setOption(option, true);
    } catch (err) {
      console.warn('[TacticalFlatMap] Error setting ECharts option:', err);
    }
  }, [dimensions, incidents, selectedIncidentId, isDark, selectIncident, openResolvedDossier]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (chartInstance.current && !chartInstance.current.isDisposed()) {
        try {
          chartInstance.current.dispose();
        } catch (e) {
          // Safe dispose
        }
        chartInstance.current = null;
      }
    };
  }, []);

  return (
    <div
      className="w-full h-full relative overflow-hidden select-none"
      style={{ height: '100%', minHeight: '100%', width: '100%' }}
    >
      {/* Real Geographic ECharts Viewport */}
      <div
        ref={chartRef}
        className="w-full h-full"
        style={{ height: '100%', minHeight: '100%', width: '100%' }}
      />



      {/* Dynamic Roam & Navigation HUD Hint */}
      <div
        className={`absolute bottom-3 right-3 pointer-events-none p-2 rounded-lg border font-mono text-[10px] space-y-0.5 ${
          isDark
            ? 'bg-[#09090b]/80 border-neutral-800 text-neutral-400'
            : 'bg-white/90 border-slate-300 text-slate-700 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-2">
          <Crosshair className="w-3 h-3 text-cyan-500" />
          <span>ROAM: NAVEGACION ACTIVA (SCROLL PARA ZOOM / ARRASTRAR)</span>
        </div>
        <div className="text-[9px] text-neutral-500">APACHE ECHARTS // CARTOGRAFIA VECTORIAL CON CÍRCULOS DE IMPACTO</div>
      </div>
    </div>
  );
};
