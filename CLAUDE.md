# Plataforma de Obra — instrucciones para Claude Code

## Qué es
Web de uso propio de un arquitecto (Argentina) para gestionar obras: documentación (planos, revisiones, consultores, transmittals, observaciones), presupuesto y costos, planificación (Gantt con camino crítico), certificados y tareas.
Hoy la usa una sola persona (el dueño) y, más adelante, consultores invitados. **Diseñar siempre multi-estudio** (cada dato con `estudio_id`) para poder comercializarla en el futuro sin rehacer la base.

Los prototipos funcionales están en `/prototipos` (HTML único, vanilla JS). Son la **referencia de flujos, reglas y estética**, no de código: se reescriben en el stack de abajo.

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase: Auth (email + Google), Postgres con RLS, Storage (PDF de planos)
- Deploy en Vercel. Variables en `.env.local` (nunca commitear claves)
- Idioma de la interfaz: español rioplatense (es-AR). Moneda ARS con `Intl.NumberFormat('es-AR')`. Fechas dd/mm/aaaa.

## Reglas de trabajo
1. Trabajar **una etapa por vez** según `docs/PLAN.md`. Al terminar cada etapa: explicar en simple qué se hizo y cómo probarlo, y esperar confirmación antes de seguir.
2. El dueño es arquitecto, no programador: explicar decisiones en lenguaje claro, sin jerga innecesaria. Cuando haya que hacer algo fuera del código (Supabase, Vercel, DNS), dar pasos numerados con dónde hacer clic.
3. Toda tabla nueva lleva `estudio_id` y RLS activa. Cambios de base solo por migraciones en `supabase/migrations/`.
4. Nada de datos inventados en producción. Datos de ejemplo solo con un script `seed` aparte.
5. Mobile primero: el dueño consulta mucho desde el celular en obra.

## Modelo de datos
Borrador en `supabase/migrations/0001_esquema_inicial.sql`. Revisarlo antes de aplicarlo y proponer mejoras si hacen falta.
Entidades: estudios, miembros (rol: admin / editor / consultor), obras, consultores, planos, revisiones, observaciones, transmittals (+ ítems), rubros, items, actividades, certificados, tareas, feriados.

## Reglas de negocio (no cambiar sin consultar)

### Documentos
- Código de plano automático: `{CODIGO_OBRA}-{DISCIPLINA}-{NNN}` (ej. `CV-ARQ-001`). Disciplinas: ARQ, EST, SAN, ELE, TER, GAS, INC.
- Revisiones: la primera emisión es `0`, luego `A`, `B`, `C`… Cada revisión guarda fecha, motivo y su PDF. Nunca se borra una revisión: la vigente es la última.
- Estados de plano: En elaboración → Para revisión → Observado → Aprobado → Para construcción.
- Al cargar una observación sobre un plano "Para revisión", pasa a "Observado". Emitir una nueva revisión lo devuelve a "En elaboración".
- Transmittal: número correlativo por obra (`TR-001`), destinatario, motivo (Para revisión / aprobación / construcción / información) y la **revisión vigente al momento del envío** de cada plano. Genera un texto listo para mail.

### Costos
- Precio unitario = materiales + mano de obra + equipos (por unidad). Subtotal = unitario × cantidad.
- Costo directo (CD) = suma de subtotales.
- Coeficiente de pase = (1 + GG%) × (1 + beneficio%) × (1 + IVA%).
- Ajuste por índice (CAC) = índice actual / índice base.
- Precio actualizado = CD × pase × ajuste. Valor por m² = precio actualizado / superficie.
- Avance físico de rubro u obra = ponderado por monto de los ítems.
- Certificado: monto del período = CD ejecutado acumulado − suma de certificados anteriores; se muestra a precio actualizado.

### Planificación
- Calendario hábil lunes a viernes, descontando la tabla `feriados` (feriados nacionales de Argentina).
- Actividades con duración en días hábiles (0 = hito) y predecesoras en notación tipo Project: `2` (fin-comienzo), `2+5` (con 5 días de demora), `2-3` (solape de 3 días). Más adelante: CC y FF.
- Camino crítico (CPM): pasada hacia adelante y hacia atrás, holgura = LF − EF; crítica si holgura ≤ 0. Detectar dependencias circulares y avisar.
- Línea base: guardar inicio/fin de cada actividad y mostrar el desvío en días.
- Curva de inversión: el monto de cada rubro (a precio actualizado) se reparte en forma pareja a lo largo de las actividades vinculadas, en proporción a su duración. Lo real sale de los certificados.

### Tareas
- Tablero con estados Pendiente / En curso / Bloqueada / Hecha, responsable, vencimiento, prioridad y rubro opcional. Marcar las vencidas.

## Estética
- Blanco, grafito tipo chapa (#232a31) y acento ladrillo (#a8432c). Modo oscuro equivalente.
- Tipografías: Archivo (texto) y Archivo Narrow (códigos y cifras, con números tabulares).
- Inspiración: rótulo de plano y planilla de cómputo prolija. Tablas legibles en celular.
