"use client";

import { useActionState } from "react";
import { DISCIPLINAS } from "@/lib/disciplinas";
import { guardarConsultor } from "./acciones";
import type { Consultor, EstadoForm } from "./tipos";

export function FormConsultor({ consultor }: { consultor?: Consultor }) {
  const [estado, guardar, guardando] = useActionState(guardarConsultor.bind(null, consultor?.id ?? null), { intento: 0 } as EstadoForm);
  const v = (campo: keyof Consultor) => estado.valores?.[campo] ?? consultor?.[campo] ?? "";

  return (
    <form action={guardar} key={estado.intento} className="space-y-4">
      <div>
        <label htmlFor="nombre" className="etiqueta">Nombre *</label>
        <input id="nombre" name="nombre" required className="campo" defaultValue={v("nombre")} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="empresa" className="etiqueta">Empresa</label>
        <input id="empresa" name="empresa" className="campo" defaultValue={v("empresa")} />
      </div>
      <div>
        <label htmlFor="disciplina" className="etiqueta">Disciplina</label>
        <select id="disciplina" name="disciplina" className="campo" defaultValue={v("disciplina")}>
          <option value="">Sin especificar</option>
          {Object.entries(DISCIPLINAS).map(([cod, nombre]) => (
            <option key={cod} value={cod}>{cod} · {nombre}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="email" className="etiqueta">Mail</label>
        <input id="email" name="email" type="email" inputMode="email" className="campo" defaultValue={v("email")} />
      </div>
      <div>
        <label htmlFor="telefono" className="etiqueta">Teléfono</label>
        <input id="telefono" name="telefono" type="tel" inputMode="tel" className="campo" defaultValue={v("telefono")} placeholder="Ej.: 3442 123456" />
      </div>
      {estado.error && <p className="aviso-error">{estado.error}</p>}
      <button className="btn-pri w-full" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
