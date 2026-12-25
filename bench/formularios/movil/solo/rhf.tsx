// Solo el formulario con React Hook Form.
import { crearFormularioConRHF } from "../../comun/con-rhf.tsx";
import { controles } from "../controles.tsx";
import { Solo } from "./Solo.tsx";

const Formulario = crearFormularioConRHF(controles);

export default function App() {
  return <Solo Formulario={Formulario} />;
}
