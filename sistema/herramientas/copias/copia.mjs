// Lo que decide la copia de respaldo, sin hablar con ninguna base ni con GitHub.
// Lo que habla con ellos está en copiar.mjs, restaurar.mjs y guardar.mjs, que
// usan estas funciones. Así cada decisión tiene su prueba (pruebas/copia.test.mjs).

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BASES, RELOJES } from './configuracion.mjs';

// --- Las filas que trae una copia -------------------------------------------

// Un nombre de la copia: entre comillas dobles (la herramienta de Supabase los
// escribe todos así) o sin ellas. Dentro de las comillas, "" es una comilla.
const NOMBRE = String.raw`(?:"(?:[^"]|"")+"|[A-Za-z_][A-Za-z0-9_$]*)`;
const INICIO_DE_COPY = new RegExp(`^COPY ((${NOMBRE})\\.(${NOMBRE})(?: \\(.*\\))?) FROM stdin;$`);

function sinComillas(nombre) {
  return nombre.startsWith('"') ? nombre.slice(1, -1).replaceAll('""', '"') : nombre;
}

// Cada tabla de datos.sql con sus filas, tal como están escritas: una línea por
// fila entre «COPY ... FROM stdin;» y «\.». En el formato de COPY un salto de línea
// dentro de un valor se escribe \n, así que cada fila es una línea. Una tabla
// vacía aparece igual, sin filas: pg_dump escribe el bloque de toda tabla que
// copia. Si el archivo termina a mitad de un bloque, la copia está cortada y no
// sirve.
function* bloquesDeLaCopia(texto) {
  const vistas = new Set();
  let bloque = null;
  for (const linea of texto.split('\n')) {
    if (bloque === null) {
      const m = INICIO_DE_COPY.exec(linea);
      if (m) {
        bloque = { tabla: `${sinComillas(m[2])}.${sinComillas(m[3])}`, deDonde: m[1], filas: [] };
        if (vistas.has(bloque.tabla)) throw new Error(`La copia trae dos veces la tabla ${bloque.tabla}.`);
        vistas.add(bloque.tabla);
      }
    } else if (linea === '\\.') {
      yield bloque;
      bloque = null;
    } else {
      bloque.filas.push(linea);
    }
  }
  if (bloque !== null) throw new Error(`La copia termina a mitad de la tabla ${bloque.tabla}: está cortada.`);
}

// Cuántas filas trae cada tabla en datos.sql.
export function filasDeLaCopia(texto) {
  const filas = new Map();
  for (const bloque of bloquesDeLaCopia(texto)) filas.set(bloque.tabla, bloque.filas.length);
  return filas;
}

// La huella de las filas de una tabla, escritas como las escribe COPY. Se
// ordenan antes: Postgres no promete en qué orden las devuelve. Lleva cuántas son,
// porque ninguna fila y una sola vacía dan el mismo texto.
export function huellaDeLasFilas(filas) {
  return `${filas.length} ${createHash('sha256').update([...filas].sort().join('\n')).digest('hex')}`;
}

// De cada tabla de datos.sql, la huella de sus filas y `deDonde`: la tabla con
// las columnas que trae la copia, para volver a leer las mismas al restaurarla.
export function contenidoDeLaCopia(texto) {
  const contenido = new Map();
  for (const { tabla, deDonde, filas } of bloquesDeLaCopia(texto)) contenido.set(tabla, { deDonde, huella: huellaDeLasFilas(filas) });
  return contenido;
}

// Las tablas que la base real tiene y la copia no trae. `excluidas` son las que
// la herramienta de Supabase deja fuera a propósito (su propio registro de
// versiones), que se restauran solas en un proyecto nuevo.
export function tablasQueFaltan(enLaBase, filas, excluidas = []) {
  const fuera = new Set(excluidas);
  return [...new Set(enLaBase)].filter((t) => !filas.has(t) && !fuera.has(t)).sort();
}

// Las tablas que no coinciden entre la copia y la base donde se restauró, por
// cuántas filas tienen o por la huella de sus filas. Devuelve solo los nombres:
// cuántas filas tiene cada tabla no va al registro público de la corrida.
export function tablasQueNoCoinciden(filas, restauradas) {
  const malas = [];
  for (const [tabla, n] of filas) {
    if (restauradas.get(tabla) !== n) malas.push(tabla);
  }
  for (const tabla of restauradas.keys()) {
    if (!filas.has(tabla)) malas.push(tabla);
  }
  return [...new Set(malas)].sort();
}

export function totalDeFilas(filas) {
  let total = 0;
  for (const n of filas.values()) total += n;
  return total;
}

// --- Los esquemas que tiene que traer cada base ------------------------------

// El texto de cada migración de una base, de todas sus carpetas, en el orden en
// que se aplican: por la fecha del nombre, no por la carpeta.
export function textosDeLasMigraciones(raiz, carpetas) {
  return carpetas
    .flatMap((c) => readdirSync(join(raiz, c)).filter((a) => a.endsWith('.sql')).map((a) => ({ a, ruta: join(raiz, c, a) })))
    .sort((x, y) => (x.a < y.a ? -1 : x.a > y.a ? 1 : 0))
    .map(({ ruta }) => readFileSync(ruta, 'utf8'));
}

// Los esquemas que crean las migraciones de una base y que siguen ahí: uno que
// una migración posterior borra ya no cuenta. Los textos van en el orden en que
// se aplican. La configuración los repite (BASES[...].esquemas) y una prueba
// exige que coincidan: un esquema nuevo entra a la copia en el mismo cambio que
// lo crea.
export function esquemasDeLasMigraciones(textos) {
  const esquemas = new Set();
  for (const texto of textos) {
    for (const m of texto.matchAll(/(create|drop) schema(?: if (?:not )?exists)? ([a-z_][a-z0-9_]*)/gi)) {
      if (m[1].toLowerCase() === 'create') esquemas.add(m[2].toLowerCase());
      else esquemas.delete(m[2].toLowerCase());
    }
  }
  return [...esquemas].sort();
}

// Las tablas de `sinDatos` que la copia trae igual: la herramienta no las dejó
// fuera (un nombre mal escrito, una versión que cambió). Una copia así no se
// guarda.
export function tablasQueNoDebeTraer(filas, sinDatos) {
  return sinDatos.filter((t) => filas.has(t)).sort();
}

// --- Cuándo se copia cada base --------------------------------------------------

// Las bases que copia una corrida, con el secreto de cada una. `reloj` es el que
// la lanzó (github.event.schedule); vacío, la corrida es a mano y copia todas.
// Un reloj que no está en RELOJES se detiene: copiar todo cada vez que alguien
// agrega uno multiplicaría las copias sin que nadie lo decida.
export function basesDelReloj(reloj, bases = BASES, relojes = RELOJES) {
  const todas = Object.entries(bases).map(([base, { secreto, reloj: suyo }]) => ({ base, secreto, suyo }));
  const limpio = String(reloj ?? '').trim();
  if (limpio === '') return todas.map(({ base, secreto }) => ({ base, secreto }));
  const nombre = Object.keys(relojes).find((n) => relojes[n] === limpio);
  if (!nombre) throw new Error(`El reloj «${limpio}» no es ninguno de los de configuracion.mjs (RELOJES): no se copia nada.`);
  return todas.filter((b) => b.suyo === nombre).map(({ base, secreto }) => ({ base, secreto }));
}

// --- Los nombres en SQL --------------------------------------------------------

export function identificador(nombre) {
  return `"${nombre.replaceAll('"', '""')}"`;
}

export function textoSql(valor) {
  return `'${valor.replaceAll("'", "''")}'`;
}

// «esquema.tabla» como lo escribe filasDeLaCopia. El esquema no lleva punto en
// ninguna base de Coddvisor ni de Supabase; la tabla sí podría.
export function tablaSql(tabla) {
  const punto = tabla.indexOf('.');
  return `${identificador(tabla.slice(0, punto))}.${identificador(tabla.slice(punto + 1))}`;
}

// Una consulta que cuenta las filas de cada tabla, todas en una sola ida.
export function consultaDeConteo(tablas) {
  if (tablas.length === 0) return 'select null::text, null::bigint where false';
  return tablas
    .map((t) => `select ${textoSql(t)}, count(*) from ${tablaSql(t)}`)
    .join('\nunion all\n');
}

// --- Las llaves con que se cifra --------------------------------------------

// Una llave pública de age: «age1» y 58 letras del alfabeto bech32 (sin «1»,
// «b», «i» ni «o»).
const LLAVE_PUBLICA = /^age1[02-9ac-hj-np-z]{58}$/;
const LLAVE_PRIVADA = /AGE-SECRET-KEY-/i;

// Las llaves públicas a las que se cifra cada copia, una por línea (las líneas
// vacías y las que empiezan con # se saltan). Si alguien pegó una llave privada,
// se detiene sin repetirla: esa llave ya quedó a la vista y hay que cambiarla.
export function leerDestinatarios(texto) {
  if (LLAVE_PRIVADA.test(texto ?? '')) {
    throw new Error('CODDVISOR_COPIA_DESTINATARIOS tiene una llave PRIVADA de age (empieza con AGE-SECRET-KEY-). Bórrela de GitHub ahora: ya no es secreta. Cree una llave nueva y ponga aquí solo su llave pública (empieza con age1).');
  }
  const llaves = [];
  const lineas = (texto ?? '').split(/\r?\n/);
  for (const [i, cruda] of lineas.entries()) {
    const linea = cruda.trim();
    if (linea === '' || linea.startsWith('#')) continue;
    if (!LLAVE_PUBLICA.test(linea)) {
      throw new Error(`La línea ${i + 1} de CODDVISOR_COPIA_DESTINATARIOS no es una llave pública de age. Cada línea es una llave que empieza con age1 y tiene 62 letras y números.`);
    }
    llaves.push(linea);
  }
  if (llaves.length === 0) {
    throw new Error('CODDVISOR_COPIA_DESTINATARIOS no tiene ninguna llave pública de age: sin ella no se puede cifrar la copia.');
  }
  return [...new Set(llaves)];
}

// --- Cómo se llama cada copia y cuáles se destruyen ---------------------------

function dosCifras(n) {
  return String(n).padStart(2, '0');
}

// «sistema-20261129-0917»: la base y la hora de la copia en UTC, hasta el minuto.
export function etiquetaDeLaCopia(base, fecha) {
  const d = fecha;
  return `${base}-${d.getUTCFullYear()}${dosCifras(d.getUTCMonth() + 1)}${dosCifras(d.getUTCDate())}-${dosCifras(d.getUTCHours())}${dosCifras(d.getUTCMinutes())}`;
}

export function archivoDeLaCopia(etiqueta) {
  return `coddvisor-${etiqueta}.tar.gz.age`;
}

const DIA_MS = 24 * 60 * 60 * 1000;

// Las copias de una base que ya se pueden destruir: las que pasaron
// `diasQueSeGuarda`, salvo las `copiasQueNuncaSeDestruyen` más nuevas, que se
// quedan aunque sean viejas. Una copia cuya fecha no se entiende no se destruye:
// lo que no se puede fechar no se borra. Solo mira las etiquetas de esa base con
// la forma exacta de etiquetaDeLaCopia.
export function cualesSeDestruyen(copias, base, ahora, { diasQueSeGuarda, copiasQueNuncaSeDestruyen }) {
  if (!(diasQueSeGuarda > 0) || !(copiasQueNuncaSeDestruyen >= 1)) {
    throw new Error('Los límites de las copias tienen que ser al menos un día y al menos una copia.');
  }
  // Solo las que hizo este programa: «base-AAAAMMDD-HHMM» exacto. Una publicación
  // hecha a mano («sistema-prueba») no se toca.
  const forma = new RegExp(`^${base}-\\d{8}-\\d{4}$`);
  const deEstaBase = copias
    .filter((c) => typeof c.etiqueta === 'string' && forma.test(c.etiqueta))
    .map((c) => ({ etiqueta: c.etiqueta, ms: Date.parse(c.creada) }))
    .filter((c) => Number.isFinite(c.ms))
    .sort((a, b) => b.ms - a.ms);
  const limite = ahora.getTime() - diasQueSeGuarda * DIA_MS;
  return deEstaBase
    .slice(copiasQueNuncaSeDestruyen)
    .filter((c) => c.ms < limite)
    .map((c) => c.etiqueta);
}

// --- Lo que se puede escribir en el registro público ---------------------------

// El registro de cada corrida de GitHub es público, como el repositorio. Un
// error de psql o de pg_dump puede traer un valor de una fila (un correo que se
// repite, un texto que no es un número). Antes de mostrarlo se quitan las líneas
// de detalle de Postgres, se tapa todo lo que va entre comillas, entre acentos
// graves o después de «=(», todo lo que parece un correo o una dirección con
// usuario y contraseña, y se muestran solo las últimas líneas.
// Las líneas de detalle de Postgres (DETAIL, CONTEXT, STATEMENT...) son las que
// traen filas: se quitan enteras.
const LINEA_CON_DATOS = /\b(?:DETAIL|CONTEXT|STATEMENT|HINT|QUERY|LINE \d+|DETALLE|CONTEXTO|SENTENCIA|PISTA|CONSULTA|LÍNEA \d+):/;

export function textoPublico(texto, lineas) {
  const tapado = String(texto ?? '')
    .split(/\r?\n/)
    .filter((l) => !LINEA_CON_DATOS.test(l) && !/Failing row contains/i.test(l))
    .join('\n')
    .replace(/=\([^)\n]*\)/g, '=(«…»)')
    .replace(/`[^`\n]*`/g, '«…»')
    .replace(/[a-z][a-z0-9+.-]*:\/\/[^\s/@]*@/gi, '«dirección»@')
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '«…»')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, '«…»')
    .replace(/[^\s«»@]+@[^\s«»@]+\.[^\s«»@]+/g, '«correo»')
    // Una llave larga, sin barras: así una ruta de archivo sigue legible.
    .replace(/\b[A-Za-z0-9+=_-]{32,}\b/g, '«…»');
  return tapado
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l !== '')
    .slice(-lineas)
    .map((l) => (l.length > 200 ? `${l.slice(0, 200)}…` : l))
    .join('\n');
}

// --- Lo que se anota junto a cada copia ------------------------------------------

function megas(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Las notas de la copia en el repositorio privado. Dicen cómo comprobar que lo
// bajado es lo que se guardó (las dos huellas) y cuántas filas trae, sin
// ningún dato de nadie.
export function notasDeLaCopia(resumen) {
  return [
    `Copia de respaldo de **${resumen.proyecto}** (${resumen.base}), del ${resumen.creada} (UTC).`,
    '',
    `- Archivo: \`${resumen.archivo}\` (${megas(resumen.bytes)}), cifrado con age para ${resumen.destinatarios} llave${resumen.destinatarios === 1 ? '' : 's'}.`,
    `- Huella SHA-256 del archivo cifrado: \`${resumen.huellaCifrada}\``,
    `- Huella SHA-256 de lo que tiene adentro (el .tar.gz): \`${resumen.huellaDelContenido}\``,
    `- Se restauró en una base de prueba antes de guardarla: ${resumen.tablas} tablas y ${resumen.filas} filas, todas iguales a la copia.`,
    `- Base: PostgreSQL ${resumen.versionDeLaBase}. Herramienta: ${resumen.herramienta}.`,
    '',
    'Cómo se abre y se restaura: sistema/herramientas/copias/LEEME.md, en el repositorio de Coddvisor.',
    '',
  ].join('\n');
}

// --- Si las copias están encendidas -------------------------------------------

// El flujo no hace nada hasta que la fundadora carga lo que necesita (LEEME.md).
// Con nada cargado, las copias están apagadas y la corrida termina en verde con
// un aviso. Con todo, están encendidas. Con una parte, algo quedó a medias: la
// corrida falla en rojo y dice qué nombres faltan (nunca sus valores), porque una
// copia que se cree encendida y no corre es peor que una apagada.
export function estadoDeLasCopias(valores) {
  const nombres = Object.keys(valores);
  const faltan = nombres.filter((n) => !valores[n] || String(valores[n]).trim() === '').sort();
  if (faltan.length === nombres.length) return { estado: 'apagadas', faltan };
  if (faltan.length === 0) return { estado: 'encendidas', faltan };
  return { estado: 'a medias', faltan };
}

// Lo que mira la pregunta, de los argumentos de encendidas.mjs. Cada uno es el
// nombre de una variable de entorno, o «VARIABLE=SECRETO» cuando el paso la llena
// con un secreto de otro nombre (la conexión de cada base: CODDVISOR_COPIA_CONEXION
// sale de CODDVISOR_COPIA_TALENTO_CONEXION, por ejemplo). Si falta, el aviso dice
// el nombre que se carga en el entorno «copias», que es el del secreto.
export function variablesDeLaPregunta(argumentos, entorno) {
  return Object.fromEntries(
    argumentos.map((argumento) => {
      const [variable, secreto] = argumento.split('=', 2);
      return [secreto || variable, entorno[variable]];
    }),
  );
}

// --- Los dueños, al final de la restauración ------------------------------------

// pg_dump escribe cada objeto y enseguida le cambia el dueño. Después vienen sus
// permisos, sus comentarios y sus reglas de seguridad por fila, que solo puede
// poner su dueño. En Supabase quien restaura es postgres, que no es
// superusuario y no hereda los roles de Coddvisor: si el dueño ya cambió, Postgres
// no lo deja poner esos permisos, y a veces solo avisa, sin error. Por eso los
// cambios de dueño a otro rol se apartan y se aplican al final, cuando todo lo
// demás ya está puesto.
//
// Al cambiar de dueño, Postgres reemplaza al dueño anterior por el nuevo en
// cada permiso. Uno que la base le daba a postgres mismo (portero.contexto se lo
// da) se perdería. Por eso, después de cada cambio de dueño, los permisos de ese
// objeto se vuelven a dar actuando como su dueño nuevo (`permisos`).
//
// Una línea se aparta si es entera un «ALTER ... OWNER TO "rol";» a un rol que no
// es postgres, y no está dentro del cuerpo de una función ($$ ... $$).
const CAMBIO_DE_DUENO = /^ALTER ([A-Z][A-Z ]* .+) OWNER TO ("(?:[^"]|"")+"|[a-z_][a-z0-9_$]*);$/;
const UN_PERMISO = /^(?:GRANT|REVOKE) .*? ON (.+) (?:TO|FROM) (?:"(?:[^"]|"")+"|PUBLIC|[a-z_][a-z0-9_$]*)(?: WITH GRANT OPTION)?;$/;
const MARCA_DE_CUERPO = /\$([A-Za-z_][A-Za-z0-9_]*)?\$/g;

// Cada línea de un esquema y si está dentro del cuerpo de una función: lo que
// hay ahí es de la función, aunque parezca una orden.
function* lineasDelEsquema(texto) {
  let cuerpo = null;
  for (const linea of texto.split('\n')) {
    yield { linea, enUnCuerpo: cuerpo !== null };
    for (const [marca] of linea.matchAll(MARCA_DE_CUERPO)) {
      if (cuerpo === null) cuerpo = marca;
      else if (marca === cuerpo) cuerpo = null;
    }
  }
}

// «VIEW "a"."b"» en el cambio de dueño es «TABLE "a"."b"» en sus permisos.
function mismoObjeto(objeto) {
  return objeto
    .replace(/^(?:MATERIALIZED VIEW|VIEW|FOREIGN TABLE) /, 'TABLE ')
    .replace(/^DOMAIN /, 'TYPE ');
}

export function separarLosDuenos(texto, quienRestaura = 'postgres') {
  const resto = [];
  const duenos = [];
  const roles = new Set();
  const duenoDe = new Map();
  const permisosDe = new Map();
  for (const { linea, enUnCuerpo } of lineasDelEsquema(texto)) {
    if (!enUnCuerpo) {
      const m = CAMBIO_DE_DUENO.exec(linea);
      const rol = m ? sinComillas(m[2]) : null;
      if (rol !== null && rol !== quienRestaura) {
        duenos.push(linea);
        roles.add(rol);
        duenoDe.set(mismoObjeto(m[1]), m[2]);
        continue;
      }
      const p = UN_PERMISO.exec(linea);
      if (p) {
        const objeto = mismoObjeto(p[1]);
        if (!permisosDe.has(objeto)) permisosDe.set(objeto, []);
        permisosDe.get(objeto).push(linea);
      }
    }
    resto.push(linea);
  }
  const permisos = [];
  for (const [objeto, dueno] of duenoDe) {
    const lineas = permisosDe.get(objeto);
    if (lineas) permisos.push(`SET ROLE ${dueno};`, ...lineas, 'RESET ROLE;');
  }
  return {
    resto: resto.join('\n'),
    duenos: `${duenos.join('\n')}\n`,
    permisos: `${permisos.join('\n')}\n`,
    roles: [...roles].sort(),
  };
}

// --- Los disparadores que están siempre encendidos ------------------------------

// La copia carga las filas «sin disparadores» (session_replication_role = replica),
// para que cada una entre como estaba. Pero un disparador «enable always» corre
// igual: es lo que lo hace una protección. Al restaurar, unos rechazan la fila
// (control.cuenta pide un alta que todavía no se cargó o que ya venció), otros
// agregan una (empleo.aviso_publicado pone su dirección) y los sellos cambian
// fechas y versiones sin avisar. Por eso las líneas que los encienden se apartan,
// y se aplican después de los datos en la misma transacción: esas filas ya
// pasaron por sus protecciones al nacer. Si alguna no se aplicara, la forma de
// la base no coincidiría (consultaDeLaEstructura, «activo=»).
// Uno «enable replica» corre justamente en ese modo: se aparta igual. Ninguna
// base tiene uno hoy.
const SIEMPRE_ENCENDIDO = /^ALTER TABLE .+ ENABLE (?:ALWAYS|REPLICA) TRIGGER (?:"(?:[^"]|"")+"|[a-z_][a-z0-9_$]*);$/;

export function separarLosSiempre(texto) {
  const resto = [];
  const siempre = [];
  for (const { linea, enUnCuerpo } of lineasDelEsquema(texto)) {
    (!enUnCuerpo && SIEMPRE_ENCENDIDO.test(linea) ? siempre : resto).push(linea);
  }
  return { resto: resto.join('\n'), siempre: `${siempre.join('\n')}\n` };
}

// --- La forma de la base -----------------------------------------------------------

// Lo que tiene que quedar igual después de restaurar, además de las filas: de
// cada esquema propio, su dueño y sus permisos (de public no: cada proyecto de
// Supabase trae los suyos); de cada tabla, vista, secuencia,
// función y tipo, su dueño y sus permisos; de cada tabla, si tiene la seguridad
// por fila activa y forzada, y sus políticas; y los permisos por defecto de
// postgres, en esos esquemas y en toda la base; el texto de cada función (su
// huella), cada disparador, restricción e índice; y los roles de Coddvisor con
// sus atributos y quién es miembro de quién. Las restricciones y los
// disparadores se comparan sin sus paréntesis: Postgres guarda «((a AND b) AND
// c)» y, al restaurarla, la escribe «(a AND b AND c)», que es la misma regla (el
// «when» de un disparador de Talento lo mostró en su ensayo, 21-dic-2026). Una copia que trae las filas pero
// pierde un permiso deja al servicio sin poder entrar.
export function consultaDeLaEstructura(esquemas) {
  const lista = esquemas.map(textoSql).join(', ');
  // Sin permisos escritos (null), un objeto tiene los de fábrica: se comparan
  // esos, así «todo para el dueño» escrito o no escrito es lo mismo.
  const permisos = (columna) => `coalesce((select string_agg(a::text, ',' order by a::text) from unnest(${columna}) a), '')`;
  // El ::text de la primera parte decide el tipo de toda la columna: con name,
  // Postgres corta cada nombre a 63 letras y dos objetos distintos se tapan.
  return `select 'esquema', n.nspname::text, n.nspowner::regrole::text, ${permisos("coalesce(n.nspacl, acldefault('n', n.nspowner))")}
from pg_catalog.pg_namespace n where n.nspname in (${lista}) and n.nspname <> 'public'
union all
select 'relacion', n.nspname || '.' || c.relname || ' (' || c.relkind::text || ')', c.relowner::regrole::text,
       ${permisos(`coalesce(c.relacl, acldefault(case when c.relkind = 'S' then 's' else 'r' end::"char", c.relowner))`)} || ' rls=' || c.relrowsecurity::text || ' forzada=' || c.relforcerowsecurity::text
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname in (${lista}) and c.relkind in ('r', 'p', 'v', 'm', 'S', 'f')
union all
select 'funcion', n.nspname || '.' || p.proname || '(' || pg_catalog.pg_get_function_identity_arguments(p.oid) || ')', p.proowner::regrole::text,
       ${permisos("coalesce(p.proacl, acldefault('f', p.proowner))")} || ' definidor=' || p.prosecdef::text
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname in (${lista})
union all
select 'tipo', n.nspname || '.' || t.typname, t.typowner::regrole::text, ${permisos("coalesce(t.typacl, acldefault('T', t.typowner))")}
from pg_catalog.pg_type t join pg_catalog.pg_namespace n on n.oid = t.typnamespace
where n.nspname in (${lista}) and t.typtype in ('d', 'e', 'c') and (t.typtype <> 'c' or t.typrelid = 0
  or (select c.relkind from pg_catalog.pg_class c where c.oid = t.typrelid) = 'c')
union all
select 'por defecto', coalesce(n.nspname, '(toda la base)') || ' ' || d.defaclobjtype::text, d.defaclrole::regrole::text, ${permisos('d.defaclacl')}
from pg_catalog.pg_default_acl d left join pg_catalog.pg_namespace n on n.oid = d.defaclnamespace
where d.defaclrole = (select oid from pg_catalog.pg_roles where rolname = 'postgres')
  and (d.defaclnamespace = 0 or n.nspname in (${lista}))
union all
select 'politica', schemaname || '.' || tablename || '.' || policyname, '',
       cmd || ' ' || permissive || ' ' || roles::text || ' ' || coalesce(qual, '') || ' ' || coalesce(with_check, '')
from pg_catalog.pg_policies where schemaname in (${lista})
union all
select 'cuerpo', n.nspname || '.' || p.proname || '(' || pg_catalog.pg_get_function_identity_arguments(p.oid) || ')', '',
       md5(pg_catalog.pg_get_functiondef(p.oid))
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname in (${lista}) and p.prokind in ('f', 'p')
union all
select 'disparador', n.nspname || '.' || c.relname || '.' || t.tgname, '',
       regexp_replace(pg_catalog.pg_get_triggerdef(t.oid), '[()]', '', 'g') || ' activo=' || t.tgenabled::text
from pg_catalog.pg_trigger t join pg_catalog.pg_class c on c.oid = t.tgrelid join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname in (${lista}) and not t.tgisinternal
union all
select 'restriccion', n.nspname || '.' || coalesce(c.relname, y.typname) || '.' || r.conname, '',
       regexp_replace(pg_catalog.pg_get_constraintdef(r.oid), '[()]', '', 'g')
from pg_catalog.pg_constraint r
join pg_catalog.pg_namespace n on n.oid = r.connamespace
left join pg_catalog.pg_class c on c.oid = r.conrelid
left join pg_catalog.pg_type y on y.oid = r.contypid
where n.nspname in (${lista})
union all
select 'indice', schemaname || '.' || indexname, '', indexdef
from pg_catalog.pg_indexes where schemaname in (${lista})
union all
select 'rol', r.rolname, '',
       'entra=' || r.rolcanlogin::text || ' hereda=' || r.rolinherit::text || ' crea_roles=' || r.rolcreaterole::text
       || ' crea_bases=' || r.rolcreatedb::text || ' salta_rls=' || r.rolbypassrls::text
       || ' ajustes=' || coalesce(array_to_string(r.rolconfig, ','), '')
from pg_catalog.pg_roles r where ${ROLES_PROPIOS('r.rolname')}
union all
select 'miembro', g.rolname || ' de ' || u.rolname, '',
       'administra=' || bool_or(m.admin_option)::text || ' hereda=' || bool_or(m.inherit_option)::text || ' se_vuelve=' || bool_or(m.set_option)::text
from pg_catalog.pg_auth_members m
join pg_catalog.pg_roles g on g.oid = m.roleid
join pg_catalog.pg_roles u on u.oid = m.member
where ${ROLES_PROPIOS('g.rolname')} and ${ROLES_PROPIOS('u.rolname')}
group by g.rolname, u.rolname`;
}

// Los roles que no son de Supabase ni de Postgres: los de Coddvisor. Son los
// mismos que la herramienta de Supabase deja fuera de roles.sql (los demás los
// trae cada proyecto).
const ROLES_PROPIOS = (columna) => `${columna} not in ('postgres', 'anon', 'authenticated', 'authenticator', 'dashboard_user', 'pgbouncer', 'service_role', 'pgtle_admin')
  and ${columna} not like 'supabase%' and ${columna} not like 'pg\\_%' and ${columna} not like 'cli\\_login\\_%' and ${columna} not like 'pgsodium%'`;

// Las filas de la consulta de arriba, como «tipo nombre» → «dueño permisos».
export function estructuraDe(filas) {
  const estructura = {};
  for (const [tipo, nombre, dueno, permisos] of filas) {
    estructura[`${tipo} ${nombre}`] = `${dueno} ${permisos}`;
  }
  return estructura;
}

// Los objetos que no quedaron iguales: solo sus nombres, que son públicos (están
// en las migraciones del repositorio).
export function estructurasQueNoCoinciden(original, restaurada) {
  const nombres = new Set([...Object.keys(original), ...Object.keys(restaurada)]);
  return [...nombres].filter((n) => original[n] !== restaurada[n]).sort();
}
