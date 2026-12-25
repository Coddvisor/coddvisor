// Sirve bench/ para las pruebas del navegador, con el servidor de archivos del
// bench (comun/servidor.mjs), en el puerto que eligió playwright.config.ts. El
// catálogo construido queda en /catalogo-movil/.storybook-construido/.
import { arrancar } from "../../comun/servidor.mjs";

const puerto = Number(process.env.CATALOGO_MOVIL_PUERTO);
if (!Number.isInteger(puerto) || puerto <= 0) throw new Error("Falta CATALOGO_MOVIL_PUERTO");

const { url } = await arrancar({ puerto });
console.log(`El catálogo construido se sirve en ${url}/catalogo-movil/`);
