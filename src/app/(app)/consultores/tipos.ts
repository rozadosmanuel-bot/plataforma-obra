export type Consultor = {
  id: string;
  nombre: string;
  empresa: string | null;
  disciplina: string | null;
  email: string | null;
  telefono: string | null;
};

export const CAMPOS_CONSULTOR = "id, nombre, empresa, disciplina, email, telefono";
export type { EstadoForm } from "../obras/tipos";
