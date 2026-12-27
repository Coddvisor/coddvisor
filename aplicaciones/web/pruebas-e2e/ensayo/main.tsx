// La web del ensayo: la misma que se publica, más la pantalla de ensayo. La arma
// «vite build --mode ensayo», en dist-ensayo.
import { arrancar } from "../../src/arrancar.tsx";
import { armarRouter } from "../../src/enrutador.ts";
import { formulario } from "./formulario.tsx";

arrancar(armarRouter([formulario]));
