// Quién es Coddvisor ante la ley, en un solo lugar: el responsable de los datos en /privacidad/ y el
// proveedor que encabeza cada hoja del libro de reclamaciones.
//
// PENDIENTE (lo completa la fundadora antes de abrir el libro al público): la razón social, el RUC
// de 11 cifras y el domicilio. Mientras estén vacíos, las páginas no los muestran; la hoja de
// reclamación los pide por ley (D.S. 011-2011-PCM, Anexo I).
export const titular = {
  // Cómo se nos conoce.
  nombre: 'Coddvisor',
  // Como figura en SUNAT. Vacío: se muestra el nombre.
  razon_social: '',
  ruc: '',
  domicilio: '',
  correo: 'equipo@coddvisor.com',
};

// El nombre legal si ya está, y si no, el de siempre.
export const nombreLegal = (t = titular) => t.razon_social || t.nombre;

// El proveedor que encabeza cada hoja del libro de reclamaciones. La base guarda el mismo en
// sitio.libro_proveedor (no lo recibe del sitio); pruebas/libro.test.mjs revisa que coincidan.
export const proveedorDelLibro = (t = titular) => ({
  nombre: nombreLegal(t),
  ruc: t.ruc || null,
  domicilio: t.domicilio || null,
  correo: t.correo,
});
