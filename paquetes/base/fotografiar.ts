// Escribe la foto del esquema (BD-15) de cada base: paquetes/base/foto/ la de
// la base pública y paquetes/base/foto-gestion/ la del ERP (plan del paso 7,
// D6). Uso: pnpm foto (en la raíz), después de agregar o cambiar una
// migración. Migra una base de prueba de cada una como lo hacen las pruebas y
// fotografía lo que quedó.
import { NOMBRES_DE_BASES } from "./bases.ts";
import { carpetaDeLaFoto, escribirFoto, fotografiar } from "./foto.ts";
import { baseMigrada, MIGRADOR } from "./pruebas/apoyo.ts";

for (const base of NOMBRES_DE_BASES) {
  const db = await baseMigrada(base);
  const foto = await fotografiar(async (sql) => (await db.query(sql)).rows as never[], MIGRADOR);
  const carpeta = carpetaDeLaFoto(base);
  await escribirFoto(foto, carpeta);
  await db.close();
  console.log(
    `La foto de la base ${base} quedó en ${carpeta.pathname}: ${[...foto.keys()].join(", ")}.`,
  );
}
