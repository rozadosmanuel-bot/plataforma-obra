"use client";

import { useTransition } from "react";

// Botón de borrar con confirmación. `accion` es una Server Action sin argumentos (ya "bindeada").
export function BotonBorrar({ accion, pregunta, texto = "Borrar" }: { accion: () => Promise<void>; pregunta: string; texto?: string }) {
  const [pendiente, start] = useTransition();
  return (
    <button
      type="button"
      className="btn w-full border-brick text-brick"
      disabled={pendiente}
      onClick={() => {
        if (confirm(pregunta)) start(() => accion());
      }}
    >
      {pendiente ? "Borrando…" : texto}
    </button>
  );
}
