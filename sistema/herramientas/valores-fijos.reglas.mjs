// Patrones que delatan un valor fijo en el código.
// El porqué de cada uno y dónde debe vivir ese valor están en
// arquitectura/bases/03-nada-fijo-en-el-codigo.md, con el mismo código.
//
// Es una red, no un juez: atrapa las formas más comunes. Lo que se le escapa
// lo atrapa la revisión del cambio.

export const EXTENSIONES = ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'css', 'astro', 'vue', 'svelte', 'html'];

// Una línea con esta marca y un motivo queda exenta. Se usa poco y se revisa siempre.
export const MARCA_DE_EXCEPCION = /valor-fijo-permitido:\s*\S+/;

// Carpetas y archivos que no se revisan.
export const IGNORADOS = [
  /(^|\/)node_modules\//,
  /(^|\/)pruebas\//,
  /\.test\.[a-z]+$/,
  /(^|\/)herramientas\/valores-fijos\.reglas\.mjs$/,
];

// El comienzo de una declaración que mueve algo: una transición o una animación
// (`transition:`, `animationDuration =`) o una propiedad propia (`--rapido:`), que fuera de
// las medidas no puede guardar un tiempo ni una curva.
const DECLARACION_DE_MOVIMIENTO = String.raw`(?:\b(?:transition|animation)[\w-]*['"]?\s*[:=]|(?:^|[\s;{'"\`])--[\w-]+['"\`]?\s*:)\s*`;

export const reglas = [
  {
    id: 'VF-01',
    titulo: 'Decisión por cliente, plan, país, rubro o régimen escrita en el código',
    donde: 'Derechos del plan (puede, limite), perfil de la empresa o paquete del país.',
    patrones: [
      /\b\w*(plan|pais|country|rubro|regimen|tenant_?id|tenant)\w*\s*(===|!==|==|!=)\s*['"`]/i,
      /\b(plan|pais|country|rubro|regimen|tenant)\w*(\??\.\w+)+\s*(===|!==|==|!=)\s*['"`]/i,
      /['"`]\s*(===|!==|==|!=)\s*\w*(\??\.)?(plan|pais|country|rubro|regimen|tenant_?id)\b/i,
    ],
  },
  {
    id: 'VF-02',
    titulo: 'Valor que fija una ley escrito en el código',
    donde: 'Fila de nucleo.parametro_legal con su fecha de vigencia y su norma.',
    patrones: [
      /\b\w*(igv|uit|rmv|essalud|onp|afp|icbper|detraccion|percepcion|retencion)\w*\s*[:=]\s*-?(?!0\b(?!\.))\d/i,
    ],
  },
  {
    id: 'VF-03',
    titulo: 'Color escrito a mano',
    donde: 'Papel de color de marca/colores.css (var(--boton), var(--tinta)...).',
    exentos: [/(^|\/)colores\.css$/, /(^|\/)tokens\//],
    patrones: [
      /(['"`:]\s*)#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/,
      /\b(rgb|hsl)a?\(\s*\d/i,
    ],
  },
  {
    id: 'VF-04',
    titulo: 'Identificador de una fila escrito a mano',
    donde: 'Se busca por su código o se recibe como dato; nunca se copia un id al código.',
    patrones: [
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    ],
  },
  {
    id: 'VF-05',
    titulo: 'Símbolo de moneda escrito a mano',
    donde: 'Catálogo nucleo.moneda y el formateador de importes.',
    patrones: [
      /['"`]\s*(S\/\.?|US\$)\s*(['"`]|\$\{)/,
    ],
  },
  {
    id: 'VF-06',
    titulo: 'Tiempo o curva de un movimiento escrito a mano',
    donde: 'Medida de movimiento de sistema/diseno/medidas.css (var(--duracion-presion), var(--curva-salida)...).',
    exentos: [/(^|\/)medidas\.css$/, /(^|\/)tokens\//],
    patrones: [
      // Un tiempo («90ms», «.5s») en una transición, una animación o una propiedad propia
      // (`--rapido: 150ms`), en una hoja, un estilo o un programa. Puede ir pegado a los dos puntos.
      new RegExp(String.raw`${DECLARACION_DE_MOVIMIENTO}(?:[^;{}]*?[\s,'"\`(])?-?(\d+\.?\d*|\.\d+)m?s\b`, 'i'),
      // Una curva por su nombre («ease-out», «linear») en el mismo lugar.
      new RegExp(String.raw`${DECLARACION_DE_MOVIMIENTO}(?:[^;{}]*?[\s,'"\`])?(ease(-in|-out|-in-out)?|linear|step-start|step-end)($|[\s,;'"\`])`, 'i'),
      // Una curva dibujada a mano: cubic-bezier( en cualquier lugar; steps( o linear( solo como en CSS,
      // con un número primero y sin un punto delante, para no confundirlas con una función de programa.
      /\bcubic-bezier\(|(?<![.\w-])(steps|linear)\(\s*-?\.?\d/i,
    ],
    // Una línea que abre una de esas declaraciones y no la cierra: se une con las que siguen.
    abreDeclaracion: new RegExp(String.raw`${DECLARACION_DE_MOVIMIENTO}[^;{}"'\`]*$`, 'i'),
  },
];
