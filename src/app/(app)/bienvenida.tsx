"use client";

import { useActionState } from "react";
import { crearEstudio } from "./acciones";

export function Bienvenida({ email }: { email: string }) {
  const [error, crear, creando] = useActionState(crearEstudio, null);
  return (
    <section className="p-5 w-full max-w-sm mx-auto space-y-4">
      <h2 className="text-xl font-semibold">Bienvenido</h2>
      <p className="text-mut">
        Entraste como <b className="text-ink">{email}</b>. Para empezar, creá tu estudio: ahí se van a guardar tus
        obras, planos y presupuestos.
      </p>
      <form action={crear} className="space-y-4">
        <div>
          <label htmlFor="nombre" className="etiqueta">Nombre del estudio</label>
          <input id="nombre" name="nombre" required autoFocus className="campo" placeholder="Ej.: Estudio Rozados" />
        </div>
        {error && <p className="aviso-error">{error}</p>}
        <button className="btn-pri w-full" disabled={creando}>{creando ? "Creando…" : "Crear estudio"}</button>
      </form>
    </section>
  );
}
