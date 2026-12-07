import { Titulo, Volver } from "@/components/ui";
import { FormObra } from "../form-obra";

export default function NuevaObraPage() {
  return (
    <div className="p-5 space-y-4">
      <Volver href="/obras" texto="Obras" />
      <Titulo>Nueva obra</Titulo>
      <FormObra />
    </div>
  );
}
