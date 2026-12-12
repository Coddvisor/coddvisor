// Escribe la foto del esquema (BD-15) en paquetes/base/foto/. Uso: pnpm foto
// (en la raíz), después de agregar o cambiar una migración. Migra una base de
// prueba como lo hacen las pruebas y fotografía lo que quedó.
import { fileURLToPath } from "node:url";
import { CARPETA_FOTO, escribirFoto, fotografiar } from "./foto.ts";
import { baseMigrada, MIGRADOR } from "./pruebas/apoyo.ts";

const db = await baseMigrada();
const foto = await fotografiar(async (sql) => (await db.query(sql)).rows as never[], MIGRADOR);
await escribirFoto(foto);
await db.close();
console.log(
  `La foto del esquema quedó en ${fileURLToPath(CARPETA_FOTO)}: ${[...foto.keys()].join(", ")}.`,
);
