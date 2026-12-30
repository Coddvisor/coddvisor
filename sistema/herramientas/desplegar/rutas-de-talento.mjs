// Lo que publica Talento: si nada de esta lista cambió, no hay nada que publicar
// (elegir-version.mjs). El flujo que publica lo más nuevo en verde arranca cuando
// terminan los cimientos de main, y ese arranque no filtra por rutas; por eso la
// lista vive aquí (plan: arquitectura/funciones/
// 2026-12-30-talento-publica-lo-mas-nuevo-en-verde/).
//
// Mientras «Desplegar Talento real» siga arrancando con cada unión, su «paths:» dice
// lo mismo, y una prueba falla si las dos listas se separan. Las que se excluyen van
// al final: git las lee todas juntas (rutasParaGit, en sigue-vigente.mjs).
export const RUTAS_DE_TALENTO = Object.freeze([
  'aplicaciones/talento/**',
  'aplicaciones/servidor/**',
  'modulos/**',
  'paquetes/**',
  'sistema/aplicaciones/repartidor/**',
  'sistema/herramientas/repartidor/**',
  // De aquí sale la dirección de la función que lleva el Worker.
  'sistema/herramientas/desplegar/supabase.ts',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  '.nvmrc',
  '.github/workflows/desplegar-talento-real.yml',
  // Lo que es solo de la base del ERP no publica Talento: su carpeta de
  // migraciones, su sello y sus correcciones, su foto y su siembra (plan del
  // paso 7, D11). Publicar lo que no cambió no sirve de nada.
  '!paquetes/base/migraciones-gestion/**',
  '!paquetes/base/migraciones-gestion.*',
  '!paquetes/base/foto-gestion/**',
  '!paquetes/paises/pe/semillas-de-gestion.ts',
  '!**/*.md',
]);
