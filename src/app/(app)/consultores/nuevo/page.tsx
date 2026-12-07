import { Titulo, Volver } from "@/components/ui";
import { FormConsultor } from "../form-consultor";

export default function NuevoConsultorPage() {
  return (
    <div className="p-5 space-y-4">
      <Volver href="/consultores" texto="Consultores" />
      <Titulo>Nuevo consultor</Titulo>
      <FormConsultor />
    </div>
  );
}
