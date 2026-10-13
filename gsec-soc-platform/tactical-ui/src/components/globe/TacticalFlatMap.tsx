import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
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

  const { incidents, selectIncident, theme } = useTacticalStore();
  const isDark = theme === 'dark';

  const MALAGA_HQ: [number, number] = [-4.4212, 36.7201];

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

    // Immediate initial measurement attempt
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
          selectIncident(params.data.incidentId);
        }
      });
    } else {
      try {
        chart.resize({ width: dimensions.width, height: dimensions.height });
      } catch (e) {
        // Safe resize fallback
      }
    }

    // Build ballistic lines dataset converging on Malaga HQ
    const linesData = incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      return {
        fromName: `${inc.sourceCountry} (${inc.id})`,
        toName: 'Málaga HQ',
        coords: [inc.coordinates, MALAGA_HQ],
        incidentId: inc.id,
        lineStyle: {
          color: isCont ? '#22c55e' : '#ef4444',
          width: 1.4,
          opacity: isCont ? 0.45 : 0.75,
          curveness: 0.22,
        },
      };
    });

    // Threat nodes dataset
    const scatterData = incidents.map((inc) => {
      const isCont = inc.quarantineStatus === 'CONTAINED';
      return {
        name: `${inc.id}: ${inc.name} [${inc.sourceCountry}]`,
        value: [inc.coordinates[0], inc.coordinates[1], 1],
        incidentId: inc.id,
        itemStyle: {
          color: isCont ? '#22c55e' : '#ef4444',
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
          if (params.data?.name) {
            return `<div style="font-weight: bold; margin-bottom: 2px;">${params.data.name}</div><div style="font-size: 10px; color: #a1a1aa;">Coordenadas: [${params.data.value?.[0]}, ${params.data.value?.[1]}]</div><div style="font-size: 10px; color: #38bdf8; margin-top: 4px;">Clic para inspección forense</div>`;
          }
          return params.name;
        },
      },
      geo: {
        map: 'world',
        roam: true, // Interactive mouse-wheel zooming and dragging enabled
        scaleLimit: {
          min: 1.25, // Limite estricto de zoom-out: no puede encogerse mas alla de la vista global completa
          max: 8.0,  // Permite zoom profundo para inspeccionar nodos y vectores
        },
        zoom: 1.45, // Massive global panoramic view filling the screen
        center: [12, 12], // Centered on global operational axis
        aspectScale: 0.85,
        layoutCenter: ['50%', '52%'],
        layoutSize: '135%', // Generously fills the screen
        label: {
          show: false,
        },
        itemStyle: {
          // Authentic flat vector palette per design directive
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
        // 1. Ballistic Attack Lines with animated flying particles
        {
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
        // 2. Incident Threat Nodes (Pulsing EffectScatter)
        {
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
        // 3. Defended Center: Málaga HQ (ETSII UMA)
        {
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
  }, [dimensions, incidents, isDark, selectIncident]);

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
        <div>ROAM: NAVEGACION ACTIVA (SCROLL PARA ZOOM / ARRASTRAR)</div>
        <div className="text-[9px] text-neutral-500">APACHE ECHARTS // CARTOGRAFIA VECTORIAL 110M</div>
      </div>
    </div>
  );
};
