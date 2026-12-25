// La web del sistema, la que se publica.
import { arrancar } from "./arrancar.tsx";
import { armarRouter } from "./enrutador.ts";

arrancar(armarRouter());
