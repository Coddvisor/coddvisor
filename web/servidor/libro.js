// El libro de reclamaciones, en un solo lugar: qué pide la hoja, cómo se revisa y cómo se escribe.
// Lo usan la página /libro-de-reclamaciones/ (que le pasa las listas al navegador), la función
// functions/api/libro.js y las pruebas. La base revisa lo mismo con sus CHECK
// (web/supabase/migraciones/20261128235000_sitio_libro_de_reclamaciones.sql).
//
// Las normas (texto oficial, leído el 28-nov-2026): Ley 29571, arts. 24.1, 150, 151 y 152 (con las
// Leyes 31435 y 32495); D.S. 011-2011-PCM, con los D.S. 006-2014-PCM y 101-2022-PCM: arts. 3.3 y
// 3.4 (reclamo y queja), 4-B (libro virtual), 5 (lo que lleva la hoja), 6 y 6-B (la respuesta) y el
// Anexo I (el formato de la hoja).

// Días hábiles para responder, reclamos y quejas por igual, sin prórroga. La base guarda el mismo
// valor con su fecha y su norma (sitio.parametros_legales); pruebas/libro.test.mjs revisa que
// coincidan.
export const PLAZO_DIAS_HABILES = 15;

// Reclamo o queja: las dos definiciones del reglamento (arts. 3.3 y 3.4), en palabras de quien
// reclama. Si marca «queja» pero lo que cuenta es un reclamo, el equipo lo atiende como reclamo
// (art. 6): la casilla no le hace perder nada.
export const tipos = [
  { codigo: 'reclamo', texto: 'Reclamo', explica: 'No está conforme con el producto o el servicio que contrató.' },
  { codigo: 'queja', texto: 'Queja', explica: 'No está conforme con la atención que recibió, aunque no sea por lo que contrató.' },
];

export const bienes = [
  { codigo: 'servicio', texto: 'Servicio' },
  { codigo: 'producto', texto: 'Producto' },
];

// Documento de quien reclama. El patrón es el mismo que revisa la base.
export const documentos = [
  { codigo: 'dni', texto: 'DNI', patron: '^\\d{8}$', ayuda: 'Los 8 números de su DNI.' },
  { codigo: 'ce', texto: 'Carné de extranjería', patron: '^[A-Z0-9]{6,12}$', ayuda: 'Entre 6 y 12 letras o números.' },
  { codigo: 'pasaporte', texto: 'Pasaporte', patron: '^[A-Z0-9]{6,12}$', ayuda: 'Entre 6 y 12 letras o números.' },
  { codigo: 'ruc', texto: 'RUC', patron: '^(10|15|17|20)\\d{9}$', ayuda: 'Los 11 números de su RUC.' },
];

// El monto se pide en soles: es la moneda en que vende Coddvisor. La base guarda la moneda con él.
export const moneda = { codigo: 'PEN', simbolo: 'S/' };

// Cuánto puede escribir en cada campo. La base tiene los mismos topes.
export const largos = {
  nombre: 120, domicilio: 200, correo: 120, telefono: 20, apoderado: 120,
  bien_descripcion: 300, detalle: 3000, pedido: 1500,
};

export const listas = { tipos, bienes, documentos, moneda, largos, plazo: PLAZO_DIAS_HABILES };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Cuántas letras tiene, como las cuenta la base: un emoji es una, no dos.
const letras = (s) => Array.from(s).length;
// Una línea: sin espacios de más ni saltos.
function linea(v, max) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}
// Un texto largo: se conservan los saltos de línea.
function parrafos(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}
// «S/ 1,250.50», «1250,5» o «1 250» → 1250.5. Vacío o ilegible → null.
export function leerMonto(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : NaN;
  let s = String(v).replace(/s\/|\s/gi, '');
  if (!s) return null;
  // Si la última coma o punto deja 1 o 2 cifras al final, es el decimal; lo demás separa miles.
  const m = /^(.*?)[.,](\d{1,2})$/.exec(s);
  s = m ? m[1].replace(/[.,]/g, '') + '.' + m[2] : s.replace(/[.,]/g, '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(s)) return NaN;
  return Number(s);
}

export function importeTexto(monto) {
  if (monto === null || monto === undefined) return '';
  return moneda.simbolo + ' ' + Number(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Devuelve la hoja limpia o el mensaje que verá la persona si algo falta.
export function validar(d) {
  if (!d || typeof d !== 'object') return { error: 'No pudimos leer su hoja. Recargue la página e intente otra vez.' };
  const esMenor = d.es_menor_de_edad === true;
  const h = {
    id: linea(d.id, 36).toLowerCase(),
    nombre: linea(d.nombre, largos.nombre),
    documento_tipo: linea(d.documento_tipo, 20),
    documento_numero: linea(d.documento_numero, 20).replace(/[\s.-]/g, '').toUpperCase(),
    domicilio: linea(d.domicilio, largos.domicilio),
    correo: linea(d.correo, largos.correo).toLowerCase(),
    telefono: linea(d.telefono, largos.telefono).replace(/[^\d+]/g, '') || null,
    es_menor_de_edad: esMenor,
    apoderado_nombre: esMenor ? (linea(d.apoderado_nombre, largos.apoderado) || null) : null,
    // La respuesta va por correo, y además por carta si la pide (arts. 6 y 6-B).
    pide_carta: d.pide_carta === true,
    bien_tipo: linea(d.bien_tipo, 20),
    bien_descripcion: linea(d.bien_descripcion, largos.bien_descripcion),
    monto: leerMonto(d.monto),
    moneda_codigo: null,
    tipo: linea(d.tipo, 20),
    detalle: parrafos(d.detalle, largos.detalle),
    pedido: parrafos(d.pedido, largos.pedido),
  };
  if (!UUID.test(h.id)) return { error: 'No pudimos leer su hoja. Recargue la página e intente otra vez.' };
  if (letras(h.nombre) < 3) return { error: 'Escriba su nombre completo.', campo: 'nombre' };
  const doc = documentos.find((x) => x.codigo === h.documento_tipo);
  if (!doc) return { error: 'Elija su tipo de documento.', campo: 'documento_tipo' };
  if (!new RegExp(doc.patron).test(h.documento_numero)) return { error: 'Revise su ' + doc.texto + ': ' + doc.ayuda.charAt(0).toLowerCase() + doc.ayuda.slice(1), campo: 'documento_numero' };
  if (letras(h.domicilio) < 5) return { error: 'Escriba su domicilio: calle, número y distrito.', campo: 'domicilio' };
  if (!CORREO.test(h.correo)) return { error: 'Revise su correo: debe tener la forma nombre@dominio.com. Ahí le llegan la copia y la respuesta.', campo: 'correo' };
  if (h.telefono && !/^\+?\d{6,15}$/.test(h.telefono)) return { error: 'Revise su teléfono: solo números, de 6 a 15.', campo: 'telefono' };
  if (esMenor && (!h.apoderado_nombre || letras(h.apoderado_nombre) < 3)) return { error: 'Escriba el nombre de su padre, su madre o quien le represente.', campo: 'apoderado_nombre' };
  if (!bienes.some((x) => x.codigo === h.bien_tipo)) return { error: 'Elija si fue un producto o un servicio.', campo: 'bien_tipo' };
  if (letras(h.bien_descripcion) < 3) return { error: 'Cuéntenos qué producto o servicio fue.', campo: 'bien_descripcion' };
  if (Number.isNaN(h.monto)) return { error: 'Revise el monto: escríbalo en soles, por ejemplo 120.50.', campo: 'monto' };
  if (h.monto !== null) h.moneda_codigo = moneda.codigo;
  if (!tipos.some((x) => x.codigo === h.tipo)) return { error: 'Elija si es un reclamo o una queja.', campo: 'tipo' };
  if (letras(h.detalle) < 10) return { error: 'Cuéntenos qué pasó: al menos 10 letras.', campo: 'detalle' };
  if (letras(h.pedido) < 3) return { error: 'Díganos qué nos pide que hagamos.', campo: 'pedido' };
  return { hoja: h };
}
