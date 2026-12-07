"use client";

import { useActionState } from "react";
import { guardarObra } from "./acciones";
import type { EstadoForm, Obra } from "./tipos";

const num = (n: number | null | undefined) => (n == null ? "" : String(n).replace(".", ","));

export function FormObra({ obra }: { obra?: Obra }) {
  const [estado, guardar, guardando] = useActionState(guardarObra.bind(null, obra?.id ?? null), { intento: 0 } as EstadoForm);
  const v = (campo: string, base: string) => estado.valores?.[campo] ?? base;

  return (
    <form action={guardar} key={estado.intento} className="space-y-4">
      <div>
        <label htmlFor="nombre" className="etiqueta">Nombre de la obra *</label>
        <input id="nombre" name="nombre" required className="campo" defaultValue={v("nombre", obra?.nombre ?? "")} placeholder="Ej.: Casa Vidal" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="codigo" className="etiqueta">Código *</label>
          <input
            id="codigo" name="codigo" required maxLength={8} autoCapitalize="characters"
            className="campo cifra uppercase" defaultValue={v("codigo", obra?.codigo ?? "")} placeholder="CV"
          />
        </div>
        <div>
          <label htmlFor="superficie_m2" className="etiqueta">Superficie (m²)</label>
          <input id="superficie_m2" name="superficie_m2" inputMode="decimal" className="campo cifra" defaultValue={v("superficie_m2", num(obra?.superficie_m2))} />
        </div>
      </div>
      <p className="-mt-2 text-xs text-mut">El código encabeza los planos: CV-ARQ-001. Conviene no cambiarlo una vez emitidos.</p>
      <div>
        <label htmlFor="ubicacion" className="etiqueta">Ubicación</label>
        <input id="ubicacion" name="ubicacion" className="campo" defaultValue={v("ubicacion", obra?.ubicacion ?? "")} />
      </div>
      <div>
        <label htmlFor="inicio" className="etiqueta">Inicio de obra</label>
        <input id="inicio" name="inicio" type="date" className="campo" defaultValue={v("inicio", obra?.inicio ?? "")} />
      </div>

      <fieldset className="rounded-md border border-line p-3">
        <legend className="px-1 text-sm font-medium">Coeficiente de pase (%)</legend>
        <div className="grid grid-cols-3 gap-3">
          {([["gg_pct", "Gastos gen.", obra?.gg_pct ?? 15], ["beneficio_pct", "Beneficio", obra?.beneficio_pct ?? 10], ["iva_pct", "IVA", obra?.iva_pct ?? 21]] as const).map(([c, l, d]) => (
            <div key={c}>
              <label htmlFor={c} className="etiqueta">{l}</label>
              <input id={c} name={c} inputMode="decimal" required className="campo cifra" defaultValue={v(c, num(d))} />
            </div>
          ))}
        </div>
      </fieldset>

      {estado.error && <p className="aviso-error">{estado.error}</p>}
      <button className="btn-pri w-full" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
