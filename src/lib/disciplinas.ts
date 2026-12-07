export const DISCIPLINAS = {
  ARQ: "Arquitectura",
  EST: "Estructura",
  SAN: "Sanitaria",
  ELE: "Eléctrica",
  TER: "Termomecánica",
  GAS: "Gas",
  INC: "Incendio",
} as const;
export type Disciplina = keyof typeof DISCIPLINAS;
export const esDisciplina = (s: string): s is Disciplina => s in DISCIPLINAS;
