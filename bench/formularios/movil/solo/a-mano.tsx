// Solo el formulario sin librería: la base contra la que se pesan las otras dos.
import { crearFormularioAMano } from "../../comun/a-mano.tsx";
import { controles } from "../controles.tsx";
import { Solo } from "./Solo.tsx";

const Formulario = crearFormularioAMano(controles);

export default function App() {
  return <Solo Formulario={Formulario} />;
}
