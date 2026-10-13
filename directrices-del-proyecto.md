# DIRECTRICES DE OPERACIÓN Y META-JUEGO: III MALACKATHON ETSII UMA (VERSIÓN EXTENDIDA)

Este documento detalla milimétricamente las reglas de enfrentamiento, la psicología del jurado y la ejecución técnica necesaria para dominar el evento, basándose estrictamente en las normativas oficiales.

## 1. PARÁMETROS OPERATIVOS Y REGLAS DE ENFRENTAMIENTO (DÍA 1 - 15/10)
La logística del evento no es una sugerencia, es un marco restrictivo. Cualquier fallo en la gestión del tiempo o incumplimiento de ubicación supondrá la descalificación o pérdida de ventaja competitiva.

*   **Punto de Inserción (Inscripción):** El formulario en el Campus Virtual se activa exactamente el 9 de octubre de 2026 a las 15:00[cite: 5]. La asignación es por estricto orden de llegada y debéis incluir todas las empresas ordenadas por preferencia sin repetir ninguna para no quedar excluidos[cite: 2, 5].
*   **Confinamiento Táctico:** Se os asignará un aula específica en la Escuela[cite: 3]. El equipo deberá permanecer y desarrollar el reto obligatoriamente desde el puesto de trabajo asignado durante toda la jornada[cite: 1, 3].
*   **Cronograma de Ejecución (Las 9 Horas Críticas):**
    *   `09:45`: Presentación detallada del reto individual en un aula específica (se publicará en el CV)[cite: 1]. Es el momento de extraer cualquier requisito oculto directamente de los mentores de Google.
    *   `10:15 - 20:00`: Ventana activa de desarrollo[cite: 1]. Cero distracciones.
    *   `20:00 (Hard Stop)`: Cierre de la entrega. El proyecto solo se considera finalizado si se ha subido la solución al Campus Virtual o al formulario habilitado antes de esta hora[cite: 3].
*   **Auditoría en Caliente:** Durante el Día 1, la organización y los mentores (profesionales de Google y docentes) pasearán por las aulas evaluando vuestro código, diseño y progreso en tiempo real[cite: 1, 3]. Su evaluación directa es lo que decide si pasáis el corte de las 21:45 para ir a la final[cite: 1, 3].
*   **Centro de Mando de Soporte:** Si hay dudas críticas sobre la normativa o bloqueo extremo, la organización tiene su sede en la sala de co-working Haz Cosas (aula 4.1.1)[cite: 4].

## 2. PSICOLOGÍA DEL JURADO Y FORMATO DE DEFENSA (DÍA 2 - 16/10)
Ganar el hackathon no depende de tener el mejor código a las 20:00, sino de ejecutar una demostración táctica impecable en el salón de actos a partir de las 10:00 del Día 2[cite: 1].

*   **Restricción del Operador Único:** La presentación final la realiza **exclusivamente un miembro del equipo**[cite: 3, 4]. No hay cambios de micrófono. Quien hable debe conocer el flujo de la interfaz de memoria.
*   **El Límite de los 7 Minutos:** Tenéis un máximo absoluto de 7 minutos[cite: 1, 3]. El jurado penaliza severamente a los equipos que se atascan configurando la pantalla. La regla de oro: 2 minutos para contextualizar el PDF táctico y 5 minutos completos para la demostración de la consola web en directo[cite: 4].
*   **El Documento de Apoyo (PDF Táctico):** Las bases permiten proyectar un documento PDF de apoyo[cite: 4]. No uséis diapositivas llenas de texto. Este PDF debe contener el mapa de topología de red, el *Kill-Chain* (la línea temporal del ataque) y el diagrama de vuestra arquitectura técnica para que el jurado de Google vea inmediatamente que entendéis el ecosistema.
*   **El Debate (La Verdadera Auditoría):** Tras los 7 minutos, el jurado abrirá un turno de debate común donde **cualquier miembro del equipo puede participar**[cite: 4]. Aquí es donde dispararán a matar. Solicitarán explícitamente ver las entrañas del código, la funcionalidad real y la arquitectura de la aplicación desarrollada[cite: 4]. Es el momento del Tech Lead para brillar y defender el uso de Go, DuckDB y UMA.

## 3. DETALLES TÉCNICOS DE PRODUCCIÓN (RETO GSEC)
El Google Safety Engineering Center busca un enfoque de SOC real[cite: 6]. Su jurado son ingenieros de ciberseguridad avanzada. Buscan pragmatismo, rendimiento y automatización.

*   **Despliegue Aislado:** Dado que el trabajo es en las aulas de la Escuela y la demo en el salón de actos[cite: 1], la aplicación no puede depender de servicios en la nube que puedan fallar por la WiFi de la universidad. Toda la arquitectura (repositorio de datos, motor de telemetría y consola web[cite: 6]) debe levantarse localmente con Docker Compose en el portátil que se usará para la presentación.
*   **La Ingestión de 30 Días (Eficiencia vs. Humo):** El reto exige procesar 30 días de telemetría sintética para reconstruir una intrusión de *zero-days* y sabotaje[cite: 6]. El jurado comprobará si habéis indexado los datos correctamente o si vuestra consola se bloquea al hacer una consulta. Usar un motor rápido y demostrar que la búsqueda de eventos es instantánea otorga validación técnica inmediata.
*   **La Contención en Vivo (El "Money Shot"):** El requisito estrella es contener la amenaza en vivo frente al atacante[cite: 6]. La demostración en directo[cite: 4] debe culminar con esta acción. No vale un simple *mockup* visual. Durante el debate con el jurado[cite: 4], os pedirán que enseñéis cómo la consola ejecuta realmente la contención. El backend debe demostrar que, al pulsar el botón, un script interno altera las reglas de red (Iptables), bloquea un token o aísla el servicio.

## 4. CRONOGRAMA TÁCTICO PARA EL EQUIPO (DÍA 1)
Dado que 3 de los 4 miembros no tienen experiencia en hackathons, el Tech Lead debe imponer este horario estricto:
*   `10:15 - 11:30`: **Fase de Cimentación.** Levantamiento de repositorios y Docker Compose. Despliegue de la base de código inicial (plantilla base de Vite+React y Go). 
*   `11:30 - 16:30`: **Operaciones Paralelas (Los Contratos JSON).** El backend procesa los 30 días de telemetría y crea los *endpoints* de contención y 0-day[cite: 6]. El frontend asume que el backend funciona y construye el panel de análisis, la línea temporal y el mapa de topología usando datos simulados.
*   `16:30 - 18:30`: **La Fusión.** Integración de APIs reales con el frontend. Se asegura que la consola renderiza los datos correctos del ataque y que el botón de contención ejecuta la acción real.
*   `18:30 - 20:00`: **Ensayo y Entrega.** Congelación de código. Generación del PDF de apoyo[cite: 4]. Redacción del guion de 7 minutos[cite: 3]. Subida del código al Campus Virtual antes de que cierre el plazo[cite: 3]. Cero nuevas características; todo el esfuerzo a la estabilidad de la demo.