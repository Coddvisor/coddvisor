// Cuenta la base vieja (coddvisor-sistema) antes de mudar la comunidad a la
// base nueva. Es la tarea T1 de
// arquitectura/funciones/2026-12-25-la-comunidad-se-muda (su especificación,
// «La cuenta de la base vieja», y la decisión 9 del plan).
//
// Qué promete:
//   1. Solo lee. Cada consulta va dentro de una transacción de solo lectura, y
//      antes de contar comprueba que de verdad lo es. Si no, no cuenta nada.
//      Y cuenta entero: si la base le escondiera filas, falla en vez de dar
//      un cero falso.
//   2. Solo entrega números, con el nombre de la tabla a la que pertenecen.
//      Nunca el contenido de una fila: el registro de la corrida es público.
//   3. Falla si algo que una persona escribe en la comunidad no da cero, si
//      las preguntas de ejemplo no nacieron en un solo instante o si una tabla
//      de la comunidad no se pudo leer. Cada falta es una frase que dice qué
//      número falló. Las cuentas del sistema anterior se cuentan y se
//      informan, sin frenar: las olvidó una migración el 12-dic-2026 y sus
//      filas quedaron vacías y en estado «eliminado».
//
// Qué asume: la conexión es la del rol que migra (CODDVISOR_MIGRAR_CONEXION),
// que puede leer todas las tablas de Coddvisor y ve todas sus filas (en
// Supabase, postgres). Ese rol también puede escribir: por eso la protección
// es la transacción, no el rol.
//
// Qué no mira: los esquemas que no están en las listas de abajo. De los que
// crean las migraciones quedan fuera «portero» (las llaves de los programas) y
// «ganchos» (sin tablas): ninguno guarda nada de una persona.
//
// Uso (dentro de sistema/, con la variable del entorno «base-real»):
//   node herramientas/comunidad/contar-la-base-vieja.mjs
// Lo corre el flujo .github/workflows/contar-la-base-vieja.yml.

import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { VARIABLES } from '../migrador/configuracion.mjs';
import { crearEjecutorPsql } from '../migrador/psql.mjs';

// Cuánto espera cada consulta antes de rendirse. La base vieja tiene pocos
// miles de filas: una cuenta que tarda más que esto está esperando un candado.
export const ESPERA_POR_CONSULTA = '30s';

// Dónde vive lo que se cuenta. La comunidad, y las cuentas del sistema
// anterior con los negocios que abrieron.
export const ESQUEMAS_DE_LA_COMUNIDAD = ['comunidad'];
export const ESQUEMAS_DE_LAS_CUENTAS = ['control', 'identidad', 'nucleo', 'configuracion'];
// Las cuentas del proveedor (Supabase Auth) no son tablas de Coddvisor, pero
// guardan el correo y la dirección de red de cada persona. Son las mismas que
// vació la migración que olvidó las cuentas de la entrada vieja.
export const TABLAS_DEL_PROVEEDOR = ['auth.users', 'auth.audit_log_entries', 'auth.flow_state', 'auth.refresh_tokens'];

// Las tablas de la comunidad que NO escribe una persona: las llena una
// migración (catálogos, ajustes, las preguntas de ejemplo) o el sitio cuando
// copia sus guías. Toda otra tabla de la comunidad tiene que estar vacía. La
// regla es una sola y la lista es su único dato: una tabla nueva que nadie
// anotó aquí cuenta como «la escribe una persona», que es el lado seguro.
export const LO_QUE_NO_ESCRIBE_UNA_PERSONA = [
  'comunidad.ajuste',
  'comunidad.apertura',
  'comunidad.aporte',
  'comunidad.busqueda_por_pais',
  'comunidad.conteo_reservado',
  'comunidad.copia_de_guia',
  'comunidad.copia_de_las_guias',
  'comunidad.edicion',
  'comunidad.escalon',
  'comunidad.espacio',
  'comunidad.fuente',
  'comunidad.guia',
  'comunidad.guia_verificada',
  'comunidad.hilo',
  'comunidad.region',
  'comunidad.rol',
  'comunidad.rubro',
  'comunidad.rubro_amplio',
  'comunidad.tamano',
];

const NOMBRE_DE_TABLA = /^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$/;
const CODIGO = /^[a-z_]{1,40}$/;
const NUMERO = /^\d+$/;

const enLista = (nombres) => nombres.map((n) => `'${n}'`).join(', ');
const esquemaDe = (tabla) => tabla.split('.')[0];

// Cada consulta es una sola lectura, sin punto y coma. Los nombres de tabla
// que entran a una consulta salen del catálogo de la base y pasan por
// NOMBRE_DE_TABLA antes.
export const CONSULTAS = {
  soloLectura: "select current_setting('transaction_read_only')",
  // De cada tabla: si esta conexión la puede leer y si lleva la columna «estado».
  tablas: `select n.nspname || '.' || c.relname,
         case when has_table_privilege(c.oid, 'select') then 1 else 0 end,
         case when exists (select 1 from pg_catalog.pg_attribute a
                            where a.attrelid = c.oid and a.attname = 'estado' and a.attnum > 0 and not a.attisdropped)
              then 1 else 0 end
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
   where c.relkind in ('r', 'p')
     and (n.nspname in (${enLista([...ESQUEMAS_DE_LA_COMUNIDAD, ...ESQUEMAS_DE_LAS_CUENTAS])})
          or n.nspname || '.' || c.relname in (${enLista(TABLAS_DEL_PROVEEDOR)}))
   order by 1`,
  // De cada tabla: cuántas filas tiene y cuántas de ellas no están en estado
  // «eliminado». `tablas` es una lista de { tabla, conEstado }.
  filas(tablas) {
    for (const { tabla } of tablas) {
      if (!NOMBRE_DE_TABLA.test(String(tabla))) throw new Error(`«${String(tabla)}» no es un nombre de tabla que se pueda contar.`);
    }
    return tablas
      .map(({ tabla, conEstado }) => `select '${tabla}', count(*), ${conEstado ? "count(*) filter (where estado <> 'eliminado')" : 'count(*)'} from ${tabla}`)
      .join('\n union all ');
  },
  aportesPorOrigen: 'select origen_codigo, count(*) from comunidad.aporte group by origen_codigo order by origen_codigo',
  // El instante va en microsegundos, que es como lo guarda la base.
  instantes: `select count(distinct publicado_en), coalesce((extract(epoch from min(publicado_en)) * 1000000)::bigint, 0)
    from comunidad.aporte where origen_codigo = 'contenido_inicial'`,
  // Lo que el sitio copió de sus guías, y de eso, lo que dejó de publicar.
  delSitio: 'select count(*), count(quitada_en) from comunidad.copia_de_guia',
};

// Envuelve una consulta para que la base no la deje escribir, la corra quien
// la corra. Va como una sola orden: abre la transacción de solo lectura, pone
// el plazo, lee y cierra.
//
// «row_security = off» no apaga nada: le pide a la base que falle en vez de
// esconder filas. Ocho tablas (las de cada negocio) esconden sus filas también
// a su dueño; a quien no puede saltarse esa regla, la cuenta le daría un cero
// falso. Así, o se cuenta todo o la corrida falla.
export function enSoloLectura(sql) {
  if (sql.includes(';')) throw new Error('Una sola consulta por vez: sin punto y coma.');
  return `begin transaction read only; set local statement_timeout = '${ESPERA_POR_CONSULTA}'; set local row_security = off; ${sql}; commit;`;
}

function numero(texto, de) {
  if (!NUMERO.test(String(texto))) throw new Error(`La base respondió algo que no es un número en ${de}.`);
  return Number(texto);
}

// `leer(sql)` devuelve las filas como listas de textos, y ya corre cada
// consulta en solo lectura (enSoloLectura). contar lo comprueba antes de nada.
export async function contar({ leer }) {
  const [[modo] = []] = await leer(CONSULTAS.soloLectura);
  if (modo !== 'on') throw new Error('La conexión no es de solo lectura: no se cuenta nada.');

  const catalogo = await leer(CONSULTAS.tablas);
  const legibles = catalogo.filter(([, puede]) => puede === '1').map(([tabla, , conEstado]) => ({ tabla, conEstado: conEstado === '1' }));
  const sinLeer = catalogo.filter(([, puede]) => puede !== '1').map(([tabla]) => tabla);

  const filas = {};
  if (legibles.length > 0) {
    for (const [tabla, total, sinEliminar] of await leer(CONSULTAS.filas(legibles))) {
      filas[tabla] = { total: numero(total, tabla), sinEliminar: numero(sinEliminar, tabla) };
    }
  }

  const aportesPorOrigen = {};
  for (const [origen, cuantos] of await leer(CONSULTAS.aportesPorOrigen)) {
    // El origen sale de una fila: solo se escribe si tiene forma de código.
    if (!CODIGO.test(origen)) throw new Error('Un origen de comunidad.aporte no tiene forma de código: no se escribe.');
    aportesPorOrigen[origen] = numero(cuantos, 'los orígenes de comunidad.aporte');
  }

  const [[instantes, instante] = []] = await leer(CONSULTAS.instantes);
  const [[copiadas, quitadas] = []] = await leer(CONSULTAS.delSitio);

  return {
    filas,
    sinLeer,
    aportesPorOrigen,
    instantes: numero(instantes, 'los instantes de carga'),
    // Solo hay «el instante» cuando es uno.
    instante: instantes === '1' && NUMERO.test(String(instante)) ? instante : null,
    copiadasDeLasGuias: numero(copiadas, 'comunidad.copia_de_guia'),
    marcasDeQuitado: numero(quitadas, 'comunidad.copia_de_guia'),
  };
}

const plural = (n, uno, varios) => `${String(n)} ${n === 1 ? uno : varios}`;
const esDeLaComunidad = (tabla) => ESQUEMAS_DE_LA_COMUNIDAD.includes(esquemaDe(tabla));
const enCodigo = (tablas) => tablas.map((tabla) => `\`${tabla}\``).join(', ');

// Las faltas: cada una, una frase que dice qué número falló. Vacío si no hay.
export function revisar(cuenta) {
  const faltas = [];
  for (const tabla of cuenta.sinLeer.filter(esDeLaComunidad)) {
    faltas.push(`${tabla} no se pudo leer con esta conexión: sin ese número no se sabe si da 0.`);
  }
  for (const [tabla, { total }] of Object.entries(cuenta.filas)) {
    if (esDeLaComunidad(tabla) && total > 0 && !LO_QUE_NO_ESCRIBE_UNA_PERSONA.includes(tabla)) {
      faltas.push(`${tabla} tiene ${plural(total, 'fila', 'filas')} y tenía que tener 0: es de las que escribe una persona.`);
    }
  }
  const dePersonas = cuenta.aportesPorOrigen.comunidad ?? 0;
  if (dePersonas > 0) {
    faltas.push(`Hay ${plural(dePersonas, 'conversación o respuesta escrita', 'conversaciones o respuestas escritas')} por una persona (origen «comunidad») y tenía que haber 0.`);
  }
  if (cuenta.instantes !== 1) {
    faltas.push(`Las preguntas de ejemplo tienen ${plural(cuenta.instantes, 'instante de carga distinto', 'instantes de carga distintos')} y se esperaba 1.`);
  }
  return faltas;
}

function tablaDeFilas(titulo, pares) {
  if (pares.length === 0) return [];
  return [
    `### ${titulo}`,
    '',
    '| Tabla | Filas | Sin eliminar |',
    '| --- | --- | --- |',
    ...pares.map(([nombre, { total, sinEliminar }]) => `| \`${nombre}\` | ${String(total)} | ${String(sinEliminar)} |`),
    '',
  ];
}

// El resumen de la corrida, en Markdown. Solo números y nombres de tablas.
export function informe(cuenta, faltas) {
  const todas = Object.entries(cuenta.filas);
  const cuentasSinLeer = cuenta.sinLeer.filter((tabla) => !esDeLaComunidad(tabla));
  const delProveedorConFilas = todas.filter(([tabla, { total }]) => TABLAS_DEL_PROVEEDOR.includes(tabla) && total > 0).map(([tabla]) => tabla);
  const hayProveedor = [...Object.keys(cuenta.filas), ...cuenta.sinLeer].some((tabla) => TABLAS_DEL_PROVEEDOR.includes(tabla));
  return [
    '## La cuenta de la base vieja',
    '',
    faltas.length === 0
      ? 'Sin faltas. Lo que una persona escribe en la comunidad da 0 y las preguntas de ejemplo nacieron en un solo instante.'
      : `${plural(faltas.length, 'falta', 'faltas')}. La mudanza se detiene y decide un administrador.`,
    '',
    ...faltas.map((falta) => `- ${falta}`),
    ...(faltas.length > 0 ? [''] : []),
    ...tablaDeFilas('La comunidad', todas.filter(([tabla]) => esDeLaComunidad(tabla))),
    ...tablaDeFilas('Las cuentas del sistema anterior', todas.filter(([tabla]) => !esDeLaComunidad(tabla))),
    'Las cuentas del sistema anterior se informan y no frenan la mudanza. «Sin eliminar» dice cuántas filas siguen sin olvidar.',
    ...(hayProveedor ? [] : ['Esta base no tiene las tablas del proveedor de cuentas.']),
    ...(delProveedorConFilas.length > 0 ? [`Para mirar: el proveedor de cuentas todavía guarda filas en ${enCodigo(delProveedorConFilas)}.`] : []),
    ...(cuentasSinLeer.length > 0 ? [`Para mirar: esta conexión no pudo leer ${enCodigo(cuentasSinLeer)}.`] : []),
    '',
    '### Las conversaciones y respuestas, por origen',
    '',
    '| Origen | Filas |',
    '| --- | --- |',
    ...Object.entries(cuenta.aportesPorOrigen).map(([origen, n]) => `| \`${origen}\` | ${String(n)} |`),
    '',
    '### Las preguntas de ejemplo',
    '',
    `Instantes de carga distintos: ${String(cuenta.instantes)}.${cuenta.instante === null ? '' : ` El instante, en microsegundos: ${cuenta.instante}.`}`,
    '',
    '### Lo copiado de las guías del sitio',
    '',
    `Preguntas copiadas: ${String(cuenta.copiadasDeLasGuias)}. Marcas de «quitado»: ${String(cuenta.marcasDeQuitado)}.`,
    '',
  ].join('\n');
}

// La corrida entera. Devuelve el código de salida: 0 sin faltas; 1 con faltas
// o si no se pudo contar. Lo que dice va al registro y, en GitHub Actions, al
// resumen de la corrida (GITHUB_STEP_SUMMARY), que es lo que ve quien la lanzó.
// `leer` se puede pasar en las pruebas; si no, sale de la conexión del entorno.
export async function correr({ entorno = process.env, leer, decir = console.log, decirError = console.error } = {}) {
  const resumen = entorno.GITHUB_STEP_SUMMARY ?? '';
  const anotar = (texto) => {
    if (resumen !== '') appendFileSync(resumen, `${texto}\n`);
  };
  try {
    let lector = leer;
    if (!lector) {
      const cadena = entorno[VARIABLES.conexion] ?? '';
      if (cadena === '') throw new Error(`Falta la variable ${VARIABLES.conexion}: la cadena de conexión a la base vieja.`);
      const base = crearEjecutorPsql(cadena, entorno);
      lector = (sql) => base.leer(enSoloLectura(sql));
    }
    const cuenta = await contar({ leer: lector });
    const faltas = revisar(cuenta);
    const texto = informe(cuenta, faltas);
    decir(texto);
    anotar(texto);
    if (faltas.length === 0) return 0;
    decirError(`\n✘ ${faltas.join('\n  ')}\n`);
    return 1;
  } catch (error) {
    // De un error de psql llega solo su primera línea, sin el detalle, que es
    // lo que podría traer un dato (psql.mjs lo pide así).
    const mensaje = `No se pudo contar la base vieja: ${error.message}`;
    decirError(`\n✘ ${mensaje}\n`);
    anotar(`## La cuenta de la base vieja\n\n${mensaje}\n`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await correr();
}
