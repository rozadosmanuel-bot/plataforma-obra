export type Obra = {
  id: string;
  nombre: string;
  codigo: string;
  ubicacion: string | null;
  superficie_m2: number | null;
  inicio: string | null;
  gg_pct: number;
  beneficio_pct: number;
  iva_pct: number;
};

export const CAMPOS_OBRA = "id, nombre, codigo, ubicacion, superficie_m2, inicio, gg_pct, beneficio_pct, iva_pct";

// Estado del formulario: error + lo que se había escrito (para no perderlo).
export type EstadoForm = { error?: string; valores?: Record<string, string>; intento: number };
