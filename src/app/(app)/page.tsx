import Link from "next/link";

// Menú principal. Cada módulo se habilita al terminar su etapa (docs/PLAN.md).
const MODULOS = [
  { nombre: "Obras", desc: "Datos de cada obra, superficie e inicio", etapa: 2, href: "/obras" },
  { nombre: "Consultores", desc: "Agenda de consultores por disciplina", etapa: 2, href: "/consultores" },
  { nombre: "Planos", desc: "Códigos, revisiones y PDF", etapa: 3, href: "/planos" },
  { nombre: "Observaciones", desc: "Visor de PDF y observaciones", etapa: 4, href: "/observaciones" },
  { nombre: "Transmittals", desc: "Envíos con la revisión vigente", etapa: 5, href: "/transmittals" },
  { nombre: "Presupuesto", desc: "Rubros, ítems, pase e índice CAC", etapa: 6, href: "/presupuesto" },
  { nombre: "Planificación", desc: "Gantt, camino crítico y línea base", etapa: 7, href: "/planificacion" },
  { nombre: "Certificados", desc: "Avance y curva de inversión", etapa: 8, href: "/certificados" },
  { nombre: "Tareas", desc: "Tablero por obra", etapa: 9, href: "/tareas" },
];

// Última etapa terminada: los módulos hasta acá quedan activos.
const ETAPA_ACTUAL = 2;

export default function Inicio() {
  return (
    <div className="p-5 space-y-4">
      <h2 className="text-xl font-semibold">Menú principal</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {MODULOS.map((m) => {
          const activo = m.etapa <= ETAPA_ACTUAL;
          const contenido = (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{m.nombre}</span>
                {!activo && <span className="cifra text-xs text-mut uppercase">Etapa {m.etapa}</span>}
              </div>
              <p className="text-sm text-mut">{m.desc}</p>
            </>
          );
          return (
            <li key={m.nombre}>
              {activo ? (
                <Link href={m.href} className="block rounded-md border border-line p-4 hover:border-brick">{contenido}</Link>
              ) : (
                <div className="rounded-md border border-dashed border-line p-4 opacity-60" aria-disabled>{contenido}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
