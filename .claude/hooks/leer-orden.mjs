// Cómo lee la pared una orden de la terminal, sin ejecutarla.
//
// Contrato (lo que promete y lo que asume):
//   - Promete partir el texto en órdenes simples, las que la terminal corre por
//     separado (las separan ; && || | & los saltos de línea, los paréntesis y
//     las llaves), con sus palabras ya sin comillas. Las órdenes que van dentro
//     de otra ($(...), `...`, <(...), también dentro de ${...}) salen también,
//     marcadas como anidadas.
//   - Cada palabra dice si lleva algo que la terminal reemplaza al correr
//     ($VAR, $(...), `...`): ese valor no se conoce de antemano. Y guarda el
//     texto de cada sustitución, para saber qué orden la reemplaza.
//   - Cada palabra dice si lleva llaves sin comillas que la terminal expande
//     antes de correrla ({a,b} o {1..3}): llaves: true. Si además lleva algo
//     citado o sustituido, llavesInciertas: true.
//   - De cada orden guarda lo que recibe por su entrada cuando está escrito ahí
//     mismo (<<EOF y <<<), si recibe lo que sale de otra por una tubería, qué
//     la cerró (un «;», un «)», una tubería...) y los archivos a los que
//     escribe (> >> >| &> 2> <>, y >! >>! de zsh). Una redirección sola
//     (> archivo) también es una orden: vacía el archivo.
//   - Asume la sintaxis de bash y zsh de todos los días. Lo que no sabe leer
//     (comillas, paréntesis o llaves sin cerrar) lo dice con OrdenIlegible.
//   - No ejecuta nada ni expande variables.

export class OrdenIlegible extends Error {}

// Lo que reemplaza en la palabra a una sustitución: su valor no se conoce.
export const DESCONOCIDO = '…';

const ESCAPES_ANSI = { a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };

export function leerOrden(texto) {
  const lector = new Lector(texto);
  lector.lista(false);
  return lector.ordenes;
}

// crudo: la palabra como la ve la terminal antes de quitar comillas, con «q»
// en lugar de lo citado o sustituido. Sirve para ver las llaves sin comillas.
const palabraNueva = () => ({ texto: '', cambia: false, citada: false, sustituciones: [], crudo: '' });
// {a,b} o {1..3} sin comillas: la terminal lo expande en varias palabras.
const LLAVES_QUE_EXPANDEN = /\{[^{}]*(,|\.\.)[^{}]*\}/;

class Lector {
  constructor(texto, anidada = false) {
    this.t = texto;
    this.i = 0;
    this.anidada = anidada;
    this.ordenes = [];
  }

  // Lee órdenes hasta el final del texto o, con hastaCierre, hasta el «)» que
  // cierra un $( o un <(. Las órdenes de adentro se guardan como anidadas.
  lista(hastaCierre) {
    const anidada = this.anidada || hastaCierre;
    let orden = nuevaOrden(false, anidada);
    let palabra = null;
    let redireccion = null;
    let profundidad = 0;
    const pendientes = [];

    const cerrarPalabra = () => {
      if (!palabra) return;
      if (redireccion === '<<' || redireccion === '<<-') {
        pendientes.push({ orden, delimitador: palabra.texto, literal: palabra.citada, quitarTabs: redireccion === '<<-' });
      } else if (redireccion === '<<<') {
        orden.entrada = palabra.texto;
        orden.entradaSustituciones = palabra.sustituciones;
      } else if (redireccion === '>' || redireccion === '<>' || (redireccion === '>&' && !/^(\d+|-)$/.test(palabra.texto))) {
        // El archivo al que la orden escribe. «>&2» copia otra salida: no es un archivo.
        orden.salidas.push({ texto: palabra.texto, cambia: palabra.cambia, sustituciones: palabra.sustituciones });
      } else if (!redireccion) {
        // Con algo citado o sustituido, las llaves y comas que cuenta la
        // terminal no son las del texto: llavesInciertas.
        const llaves = LLAVES_QUE_EXPANDEN.test(palabra.crudo);
        orden.palabras.push({ texto: palabra.texto, cambia: palabra.cambia, sustituciones: palabra.sustituciones, llaves, llavesInciertas: llaves && palabra.crudo.includes('q') });
      }
      // El archivo de una redirección no es una palabra de la orden; el de < y
      // <& lo lee, así que no se guarda.
      redireccion = null;
      palabra = null;
    };
    const cerrarOrden = (operador, siguienteDeTuberia = false) => {
      cerrarPalabra();
      if (redireccion) throw new OrdenIlegible(`una redirección «${redireccion}» sin su destino`);
      orden.cerradaPor = operador;
      if (orden.palabras.length > 0 || orden.entrada !== null || orden.salidas.length > 0) this.ordenes.push(orden);
      orden = nuevaOrden(siguienteDeTuberia, anidada);
    };
    const empezar = () => {
      if (!palabra) palabra = palabraNueva();
      return palabra;
    };

    while (this.i < this.t.length) {
      const c = this.t[this.i];
      const s = this.t[this.i + 1];

      if (c === '\\') {
        if (s === '\n') { this.i += 2; continue; }
        const p = empezar();
        p.texto += s ?? '';
        p.citada = true;
        p.crudo += 'q';
        this.i += 2;
        continue;
      }
      if (c === "'") { this.comillasSimples(empezar()); palabra.crudo += 'q'; continue; }
      if (c === '"') { this.i++; this.comillasDobles(empezar()); palabra.crudo += 'q'; continue; }
      if (c === '`') { this.i++; this.acentoGrave(empezar()); palabra.crudo += 'q'; continue; }
      if (c === '$') { this.dolar(empezar(), false); palabra.crudo += 'q'; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { cerrarPalabra(); this.i++; continue; }
      if (c === '#' && !palabra) {
        const fin = this.t.indexOf('\n', this.i);
        this.i = fin < 0 ? this.t.length : fin;
        continue;
      }
      if (c === '\n') {
        cerrarOrden('\n');
        this.i++;
        this.cuerposDeHeredoc(pendientes);
        continue;
      }
      if (c === ';') {
        cerrarOrden(';');
        this.i += s === ';' || s === '&' ? 2 : 1;
        continue;
      }
      if (c === '&') {
        if (s === '&') { cerrarOrden('&&'); this.i += 2; continue; }
        if (s === '>') { cerrarPalabra(); redireccion = '>'; this.i = this.finDeSalida(this.i + 2); continue; }
        cerrarOrden('&');
        this.i++;
        continue;
      }
      if (c === '|') {
        if (s === '|') { cerrarOrden('||'); this.i += 2; continue; }
        cerrarOrden('|', true);
        this.i += s === '&' ? 2 : 1;
        continue;
      }
      if (c === '(') { profundidad++; cerrarOrden('('); this.i++; continue; }
      if (c === ')') {
        if (hastaCierre && profundidad === 0) { cerrarOrden(')'); this.i++; return; }
        profundidad--;
        cerrarOrden(')');
        this.i++;
        continue;
      }
      if (c === '<' || c === '>') {
        // Un número pegado antes (2>) dice qué salida se redirige: no es una palabra.
        if (palabra && !palabra.citada && !palabra.cambia && /^\d+$/.test(palabra.texto)) palabra = null;
        else cerrarPalabra();
        if (s === '(') {
          // <(orden) o >(orden): la orden corre y su salida es un archivo.
          this.i += 2;
          const p = empezar();
          p.sustituciones.push(this.anidar());
          p.cambia = true;
          p.texto += DESCONOCIDO;
          continue;
        }
        if (this.t.startsWith('<<<', this.i)) { redireccion = '<<<'; this.i += 3; continue; }
        if (this.t.startsWith('<<-', this.i)) { redireccion = '<<-'; this.i += 3; continue; }
        if (this.t.startsWith('<<', this.i)) { redireccion = '<<'; this.i += 2; continue; }
        // >& y <& copian otra salida (2>&1) o, con un nombre, van a un archivo;
        // <> abre el archivo para leer y escribir.
        const dos = c + (s ?? '');
        if (dos === '>&' || dos === '<&' || dos === '<>') { redireccion = dos; this.i += 2; continue; }
        redireccion = c;
        this.i = c === '>' ? this.finDeSalida(this.i + 1) : this.i + 1;
        continue;
      }
      empezar().texto += c;
      palabra.crudo += c;
      this.i++;
    }
    if (hastaCierre) throw new OrdenIlegible('un «$(» sin su «)»');
    cerrarOrden('fin');
    // Un <<EOF sin texto abajo recibe nada: la terminal avisa y sigue.
    for (const { orden: o } of pendientes) if (o.entrada === null) o.entrada = '';
  }

  // Después de > o de &>: un segundo > agrega al archivo, y | o, en zsh, !
  // escriben aunque el archivo ya exista.
  finDeSalida(j) {
    if (this.t[j] === '>') j++;
    if (this.t[j] === '|' || this.t[j] === '!') j++;
    return j;
  }

  // Después de un salto de línea vienen los textos de los <<EOF de esa línea,
  // cada uno hasta la línea que dice solo su delimitador.
  cuerposDeHeredoc(pendientes) {
    while (pendientes.length > 0) {
      const { orden, delimitador, literal, quitarTabs } = pendientes.shift();
      let cuerpo = '';
      while (this.i < this.t.length) {
        const fin = this.t.indexOf('\n', this.i);
        let linea = this.t.slice(this.i, fin < 0 ? this.t.length : fin);
        this.i = fin < 0 ? this.t.length : fin + 1;
        if (quitarTabs) linea = linea.replace(/^\t+/, '');
        if (linea === delimitador) break;
        cuerpo += `${linea}\n`;
      }
      orden.entrada = cuerpo;
      // Sin comillas en el delimitador, la terminal corre lo que va en $(...) y `...`.
      if (!literal) {
        const sub = new Lector(cuerpo, true);
        sub.textoExpandible();
        this.ordenes.push(...sub.ordenes);
      }
    }
  }

  // El texto de un <<EOF sin comillas: se lee como dentro de comillas dobles.
  textoExpandible() {
    const p = palabraNueva();
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      if (c === '\\') { this.i += 2; continue; }
      if (c === '`') { this.i++; this.acentoGrave(p); continue; }
      if (c === '$') { this.dolar(p, true); continue; }
      this.i++;
    }
  }

  comillasSimples(p) {
    const fin = this.t.indexOf("'", this.i + 1);
    if (fin < 0) throw new OrdenIlegible('comillas simples sin cerrar');
    p.texto += this.t.slice(this.i + 1, fin);
    p.citada = true;
    this.i = fin + 1;
  }

  // Empieza después de la comilla que abre.
  comillasDobles(p) {
    p.citada = true;
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      const s = this.t[this.i + 1];
      if (c === '"') { this.i++; return; }
      if (c === '\\') {
        if (s === '\n') { this.i += 2; continue; }
        if (s === '$' || s === '`' || s === '"' || s === '\\') { p.texto += s; this.i += 2; continue; }
        p.texto += c;
        this.i++;
        continue;
      }
      if (c === '`') { this.i++; this.acentoGrave(p); continue; }
      if (c === '$') { this.dolar(p, true); continue; }
      p.texto += c;
      this.i++;
    }
    throw new OrdenIlegible('comillas dobles sin cerrar');
  }

  // Empieza después del acento que abre. Lo de adentro es otra orden.
  acentoGrave(p) {
    let interior = '';
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      const s = this.t[this.i + 1];
      if (c === '\\' && (s === '`' || s === '\\' || s === '$')) { interior += s; this.i += 2; continue; }
      if (c === '`') {
        this.i++;
        const sub = new Lector(interior, true);
        sub.lista(false);
        this.ordenes.push(...sub.ordenes);
        p.sustituciones.push(interior);
        p.cambia = true;
        p.texto += DESCONOCIDO;
        return;
      }
      interior += c;
      this.i++;
    }
    throw new OrdenIlegible('un acento grave (`) sin cerrar');
  }

  // Lee la orden de un $( o un <( hasta su «)», con las comillas, los <<EOF y
  // los paréntesis que lleve adentro. Devuelve su texto.
  anidar() {
    const inicio = this.i;
    const sub = new Lector(this.t, true);
    sub.i = this.i;
    sub.lista(true);
    this.ordenes.push(...sub.ordenes);
    this.i = sub.i;
    return this.t.slice(inicio, sub.i - 1);
  }

  // Empieza en el «$».
  dolar(p, enComillas) {
    const s = this.t[this.i + 1];
    if (s === '(' && this.t[this.i + 2] === '(') {
      // $((cuenta)): no es una orden, pero su valor no se conoce.
      this.i += 2;
      this.saltarParentesis();
      p.cambia = true;
      p.texto += DESCONOCIDO;
      return;
    }
    if (s === '(') {
      this.i += 2;
      p.sustituciones.push(this.anidar());
      p.cambia = true;
      p.texto += DESCONOCIDO;
      return;
    }
    if (s === '{') { this.parametro(p); return; }
    if (!enComillas && s === "'") { this.i += 2; this.ansi(p); return; }
    if (!enComillas && s === '"') { this.i += 2; this.comillasDobles(p); return; }
    const nombre = /^[A-Za-z_][A-Za-z0-9_]*|^[0-9@*#?$!-]/.exec(this.t.slice(this.i + 1));
    if (nombre) {
      p.cambia = true;
      p.texto += `$${nombre[0]}`;
      this.i += 1 + nombre[0].length;
      return;
    }
    p.texto += '$';
    this.i++;
  }

  // ${...}: puede llevar adentro otra orden (${X:-$(orden)}), comillas y llaves.
  parametro(p) {
    p.cambia = true;
    p.texto += '${';
    this.i += 2;
    let profundidad = 1;
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      if (c === '\\') { p.texto += this.t.slice(this.i, this.i + 2); this.i += 2; continue; }
      if (c === "'") { this.comillasSimples(p); continue; }
      if (c === '"') { this.i++; this.comillasDobles(p); continue; }
      if (c === '`') { this.i++; this.acentoGrave(p); continue; }
      if (c === '$') { this.dolar(p, true); continue; }
      if (c === '{') profundidad++;
      if (c === '}') {
        profundidad--;
        if (profundidad === 0) { p.texto += '}'; this.i++; return; }
      }
      p.texto += c;
      this.i++;
    }
    throw new OrdenIlegible('un «${» sin su «}»');
  }

  // $'texto' con escapes de C: \x67, \155, g, \n...
  ansi(p) {
    p.citada = true;
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      if (c === "'") { this.i++; return; }
      if (c !== '\\') { p.texto += c; this.i++; continue; }
      const resto = this.t.slice(this.i + 1);
      const codigo = /^x([0-9a-fA-F]{1,2})|^u([0-9a-fA-F]{1,4})|^U([0-9a-fA-F]{1,8})|^([0-7]{1,3})/.exec(resto);
      if (codigo) {
        const [todo, hex, u4, u8, octal] = codigo;
        p.texto += String.fromCodePoint(parseInt(hex ?? u4 ?? u8 ?? octal, octal ? 8 : 16));
        this.i += 1 + todo.length;
        continue;
      }
      p.texto += ESCAPES_ANSI[resto[0]] ?? `\\${resto[0] ?? ''}`;
      this.i += 2;
    }
    throw new OrdenIlegible("un $'...' sin cerrar");
  }

  // Salta hasta el «)» que cierra, contando los de adentro. Empieza después
  // del primer «(».
  saltarParentesis() {
    let profundidad = 1;
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      if (c === '\\') { this.i += 2; continue; }
      if (c === '(') profundidad++;
      if (c === ')') {
        profundidad--;
        if (profundidad === 0) { this.i++; return; }
      }
      this.i++;
    }
    throw new OrdenIlegible('un «$((» sin su «))»');
  }
}

function nuevaOrden(deTuberia, anidada) {
  return { palabras: [], entrada: null, entradaSustituciones: [], salidas: [], deTuberia, anidada, cerradaPor: null };
}
