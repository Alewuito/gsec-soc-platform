# Guía de Librerías y Efectos "WOW" para el Frontend SOC

Este documento reúne las mejores librerías y componentes ultraligeros para transformar el frontend en un centro de mando cibernético que impresione al jurado de Google GSEC.

---

## 1. Top Librerías Recomendadas

| Librería | Peso / Overhead | Función WOW en la Demo | Impacto en el Jurado |
| :--- | :--- | :--- | :--- |
| **`cobe`** | **~5 KB** (Cero dependencias) | Globo 3D táctico interactivo con WebGL. Muestra en tiempo real el origen y destino del ataque en el Día 15. | ⭐⭐⭐⭐⭐ (Nivel Google/Stripe) |
| **`@xyflow/react`** | Estándar de la industria | Topología interactiva de red (Cilium Hubble). Paquetes viajando por las conexiones (`animated: true`). | ⭐⭐⭐⭐⭐ (Requisito clave del reto) |
| **`framer-motion`** | Incluido en stack | Swipe-to-Contain, micro-vibración háptica del smartwatch y transiciones a 60 FPS. | ⭐⭐⭐⭐⭐ (Sensación táctil premium) |
| **`recharts`** | Ligero (SVG) | Gráficos de área de telemetría con gradientes cyberpunk neón. | ⭐⭐⭐⭐ (Rigor de datos) |
| **`sonner`** | Ultraligero | Notificaciones toast oscuras con barra de progreso y acciones rápidas. | ⭐⭐⭐⭐ (Velocidad y limpieza) |
| **`lucide-react`** | Tree-shakeable | Iconografía militar y de ciberseguridad (Shield, Skull, Terminal, WifiOff). | ⭐⭐⭐⭐ (Consistencia visual) |

---

## 2. Snippets Listos para Usar

### A. Globo 3D de Ciberataque (`cobe`) — 5KB
Permite visualizar la exfiltración global conectando la sede central con la IP hostil exterior:

```tsx
import { useEffect, useRef } from 'react';
import createGlobe from 'cobe';

export function CyberAttackGlobe({ activeAttack = false }: { activeAttack?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let phi = 0;
    if (!canvasRef.current) return;

    const globe = createGlobe(canvasRef.current, {
      devicePixelRatio: 2,
      width: 400 * 2,
      height: 400 * 2,
      phi: 0,
      theta: 0.3,
      dark: 1, // Fondo negro militar
      diffuse: 1.2,
      mapSamples: 12000,
      mapBrightness: 5,
      baseColor: [0.1, 0.2, 0.3],
      markerColor: activeAttack ? [0.9, 0.2, 0.2] : [0.05, 0.8, 0.9],
      glowColor: [0.1, 0.4, 0.6],
      markers: [
        { location: [36.7213, -4.4214], size: 0.08 }, // Málaga / Sede
        ...(activeAttack ? [{ location: [55.7558, 37.6173], size: 0.12 }] : []), // Rogue C2
      ],
      onRender: (state) => {
        state.phi = phi;
        phi += activeAttack ? 0.01 : 0.003;
      },
    });

    return () => globe.destroy();
  }, [activeAttack]);

  return (
    <div className="relative w-full max-w-[340px] aspect-square mx-auto">
      <canvas ref={canvasRef} className="w-full h-full cursor-grab" />
      <div className="absolute bottom-2 left-0 right-0 text-center font-mono text-[10px] text-cyan-400/70 tracking-widest uppercase">
        {activeAttack ? 'CRITICAL LINK: MALAGA -> FOREIGN C2' : 'SURFACE MONITORING // NOMINAL'}
      </div>
    </div>
  );
}
```

---

### B. Contador Animado Rodante (`NumberTicker` con Framer Motion)
Muestra los megabytes y eventos procesados subiendo en tiempo real con animación fluida:

```tsx
import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useSpring } from 'framer-motion';

export function NumberTicker({ value, className = '' }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { damping: 30, stiffness: 100 });
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) motionValue.set(value);
  }, [motionValue, value, isInView]);

  useEffect(() => {
    return springValue.on('change', (latest) => {
      if (ref.current) {
        ref.current.textContent = Intl.NumberFormat('en-US').format(Math.round(latest));
      }
    });
  }, [springValue]);

  return <span ref={ref} className={`font-mono tabular-nums ${className}`} />;
}
```

---

### C. Haz de Borde Neón (`BorderBeam` estilo Magic UI)
Efecto de haz luminoso que recorre el borde de la tarjeta del incidente más crítico:

```tsx
export function BorderBeam({ size = 200, duration = 8, colorFrom = '#06B6D4', colorTo = '#A855F7' }) {
  return (
    <div
      style={{
        '--size': `${size}px`,
        '--duration': `${duration}s`,
        '--color-from': colorFrom,
        '--color-to': colorTo,
      } as React.CSSProperties}
      className="pointer-events-none absolute inset-0 rounded-[inherit] [border:calc(var(--border-width,1px))_solid_transparent] ![mask-clip:padding-box,border-box] ![mask-composite:intersect] [mask:linear-gradient(transparent,transparent),linear-gradient(white,white)] after:absolute after:aspect-square after:w-[var(--size)] after:animate-border-beam after:[animation-duration:var(--duration)] after:[background:linear-gradient(to_left,var(--color-from),var(--color-to),transparent)] after:[offset-anchor:calc(var(--size)/2)_50%] after:[offset-path:rect(0_auto_auto_0_round_calc(var(--size)))]"
    />
  );
}
```

---

### D. Simulador de Consola Tipográfica (`TypewriterTerminal`)
Efecto carácter por carácter para mostrar las reglas de iptables generadas por el backend:

```tsx
import { useState, useEffect } from 'react';

export function TypewriterLog({ text, speed = 25 }: { text: string; speed?: number }) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    let idx = 0;
    const interval = setInterval(() => {
      if (idx < text.length) {
        setDisplayed((prev) => prev + text.charAt(idx));
        idx++;
      } else {
        clearInterval(interval);
      }
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <pre className="font-mono text-xs text-green-400 bg-black/90 p-3 rounded border border-green-500/30 overflow-x-auto whitespace-pre-wrap">
      {displayed}
      <span className="animate-pulse">_</span>
    </pre>
  );
}
```
