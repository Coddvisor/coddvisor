// La lógica pura del camino corto de una solicitud de solo documentos
// (.github/workflows/cimientos.yml): si todo lo que cambió son documentos, y qué
// paquetes corren sus pruebas aun así.
//
// Promete: soloDocumentos dice que sí solo si hay cambios y cada ruta es un
// documento; ante una ruta que no conoce, dice que no y se revisa todo.
// paquetesSinMemoria devuelve los paquetes cuyas pruebas pueden leer cualquier
// archivo del repositorio («cache»: false en turbo.json): corren igual.
// Asume: ningún otro paquete lee documentos. Lo comprueban sus pruebas y
// memoria-de-pruebas.test.ts.

import { matchesGlob } from "node:path";

// Un .md de aplicaciones/, paquetes/ o modulos/ no está: entra en la huella de su paquete.
const DOCUMENTOS = ["arquitectura/**/*.md", "arquitectura/**/*.json", "prototipos/**/*.md", "*.md"];

// Lo que vive en arquitectura/ y lee un paquete en sus pruebas: no es un
// documento, porque el camino corto se saltaría esas pruebas. Cada uno está
// también en «globalDependencies» de turbo.json, y solo-documentos.test.ts
// comprueba que ninguno de esos sea un documento.
const LOS_LEE_UN_PAQUETE = [
  // RNF-PRI-06: paquetes/base/inventario.ts lo compara con cada base migrada.
  "arquitectura/consultas/datos-personales.json",
];

export function esDocumento(ruta: string): boolean {
  if (LOS_LEE_UN_PAQUETE.includes(ruta)) return false;
  return DOCUMENTOS.some((lista) => matchesGlob(ruta, lista));
}

export function soloDocumentos(rutas: readonly string[]): boolean {
  return rutas.length > 0 && rutas.every(esDocumento);
}

/** Los paquetes que turbo.json deja sin memoria: «@coddvisor/textos#pruebas» con «cache»: false. */
export function paquetesSinMemoria(tareas: Record<string, { cache?: boolean }>): string[] {
  return Object.entries(tareas).flatMap(([nombre, tarea]) => {
    const [paquete = "", cual] = nombre.split("#");
    return cual === "pruebas" && tarea.cache === false ? [paquete] : [];
  });
}
