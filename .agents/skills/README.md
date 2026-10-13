# Catálogo de Superpoderes (Skills) y Manual Operativo del Hackathon

> Marco de ingeniería de software de alta velocidad y metodología para agentes autónomos adaptado de [obra/superpowers](https://github.com/obra/superpowers) para **Gemini en Antigravity**, **OpenCode** y **Cursor**.

---

## 1. Filosofía de Hackathon: Alta Velocidad y Cero Burocracia

En una hackathon con menos de 30 horas disponibles (con una ventana activa de desarrollo de ~9 horas el Día 1):
*   **Eliminamos la fricción burocrática**: No hacemos ceremonias complejas de Pull Requests con 5 rondas de aprobación, ni creamos ramas efímeras innecesarias.
*   **Contratos JSON primero**: Una vez fijados los esquemas de API, frontend y backend trabajan en paralelo sin esperarse.
*   **Foco en el "Showstopper" (El Wow Factor)**: El jurado de Google GSEC evalúa en 7 minutos. Una interfaz visualmente perfecta, oscura, militar y fluida a 60 FPS con un botón de contención real en el backend gana el podio.

---

## 2. Estrategia de los 4 Usuarios y Ahorro Radical de Tokens

Disponemos de un equipo de 4 personas con herramientas combinadas:
*   **Usuario 1**: Antigravity (Cuota gratuita de estudiante)
*   **Usuario 2**: Antigravity (Cuota gratuita de estudiante)
*   **Usuario 3**: OpenCode + Antigravity
*   **Usuario 4**: Cursor (Suscripción Pro) + Antigravity

### Distribución Táctica de Roles

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ESTRATEGIA DE ROLES                             │
├───────────────────┬──────────────────────────┬─────────────────────────┤
│ Miembro / Perfil  │ Herramienta Principal    │ Nodo / Responsabilidad  │
├───────────────────┼──────────────────────────┼─────────────────────────┤
│ Operador 4 (Lead) │ Cursor Pro               │ NODO 4: Visuals & SOAR  │
│                   │                          │ (React Flow, Framer)    │
├───────────────────┼──────────────────────────┼─────────────────────────┤
│ Operador 1        │ Antigravity (Estudiante) │ NODO 3: Core UI & State │
│                   │                          │ (Layout, DVR, Zustand)  │
├───────────────────┼──────────────────────────┼─────────────────────────┤
│ Operador 2        │ Antigravity (Estudiante) │ NODO 2: Threat Logic    │
│                   │                          │ (Wazuh OS, iptables)    │
├───────────────────┼──────────────────────────┼─────────────────────────┤
│ Operador 3        │ OpenCode + Antigravity   │ NODO 1: Data Engine     │
│                   │                          │ (Go DuckDB, Synthetic)  │
└───────────────────┴──────────────────────────┴─────────────────────────┘
```

### Protocolo Anti-Quema de Tokens (Token Conservation)

1. **La Regla del Bisturí (Surgical Edits)**:
   * **Prohibido**: Pedir a la IA *"reescribe este componente entero"* o enviar archivos de 500 líneas una y otra vez.
   * **Correcto**: Componentes atómicos de menos de 100-120 líneas. Pedir cambios directos a funciones o bloques concretos.
2. **Cero Ingestión de Datos Masivos en Prompts**:
   * **Prohibido**: Pegar archivos JSON con 50.000 logs generados en el chat.
   * **Correcto**: Proporcionar solo las interfaces TypeScript (`interface LogEvent`) o fixtures de mock de 3 elementos.
3. **Aprovechar la Capacidad de Cursor Pro para el Nodo 4**:
   * Cursor Pro tiene la mayor cuota de contexto. Se le asigna la matemática pesada de `@xyflow/react`, las animaciones de `framer-motion` y los estilos de alto impacto visual.
4. **Antigravity con Prompts Quirúrgicos (One-Shot Prompts)**:
   * Las cuentas de estudiante de Antigravity son ultra-rápidas pero deben cuidarse de bucles autónomos infinitos. Dar órdenes directas con especificaciones precisas de las skills.

---

## 3. Catálogo Detallado de Skills Disponibles

### 💎 Skills de Dominio del Proyecto

#### 🌟 `tactical-soc-frontend` *(¡Skill Estrella del Frontend!)*
*   **Propósito**: Guiar la construcción del frontend para lograr la perfección visual y dejar boquiabierto al jurado de Google GSEC.
*   **Estética**: Glassmorphism oscuro (`#05070A`), halos tácticos cian (`#06B6D4`), rojo de compromiso pulsante (`#EF4444`) y púrpura de exfiltración (`#A855F7`).
*   **Componentes Clave**:
    *   **DVR Timeline Scrubber**: Barra inferior fija que viaja en el tiempo del Día 1 al Día 30.
    *   **React Flow Topology**: Grafo interactivo estilo Cilium Hubble con animaciones continuas de paquetes y ramificación en Día 15 (VirusTotal Graph).
    *   **Shuffle SOAR Playbook**: Control *Swipe-to-Contain* con iluminación secuencial de pasos y terminal raw en vivo.
    *   **Covert CISO Companion**: Smartwatch camuflado (`Code OMEGA-77`) con micro-vibración háptica y swipe-to-dismiss.
    *   **Blindaje 100% de Demo**: Mocks reactivos integrados para que la interfaz nunca se rompa aunque el backend o la WiFi de la universidad fallen.

#### 🛡️ `gsec-soc-platform`
*   **Propósito**: Orquesta la arquitectura completa de 4 nodos y el pitch de 7 minutos. Gobierna contratos de API inmutables entre Go y React.

---

### ⚡ Skills de Metodología e Ingeniería (Superpowers)

| Skill | Propósito | Cuándo usar en la Hackathon |
| :--- | :--- | :--- |
| **`using-superpowers`** | Orquestador maestro | Al iniciar cualquier sesión de desarrollo con la IA. |
| **`brainstorming`** | Descubrimiento ágil de requisitos | Antes de arrancar una pantalla o endpoint para alinear diseño en 2 minutos. |
| **`writing-plans`** | Desglose en tareas atómicas | Para crear listas de tareas de 15 minutos con checkboxes. |
| **`executing-plans`** | Ejecución tarea a tarea | Para que la IA implemente el plan sin desviarse ni inventar cosas. |
| **`test-driven-development`** | Red-Green-Refactor | Para garantizar que los endpoints de Go y el store de Zustand no fallen en la demo. |
| **`systematic-debugging`** | Diagnóstico en 4 fases | Cuando algo falle: investigar causa raíz sin aplicar parches a ciegas. |
| **`verification-before-completion`** | Verificación con evidencia fresca | Antes de decir "terminado", ejecutar build y tests con salida real. |
| **`subagent-driven-development`** | Delegación de tareas | Para desacoplar módulos independientes. |
| **`requesting-code-review`** | Paquete de revisión | Para revisiones rápidas entre compañeros. |
| **`using-git-worktrees`** | Aislamiento de ramas | Para prototipar sin romper la rama principal. |
| **`finishing-a-development-branch`** | Cierre de rama | Antes de la congelación de código previa a las 20:00. |
| **`writing-skills`** | Meta-skill | Para redactar nuevas skills si surgen patrones repetitivos. |
