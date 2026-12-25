// Solo el formulario con TanStack Form.
import { crearFormularioConTanStack } from "../../comun/con-tanstack.tsx";
import { controles } from "../controles.tsx";
import { Solo } from "./Solo.tsx";

const Formulario = crearFormularioConTanStack(controles);

export default function App() {
  return <Solo Formulario={Formulario} />;
}
