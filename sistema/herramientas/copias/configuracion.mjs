// Los nombres y los límites de las copias de respaldo, en un solo lugar
// (03-nada-fijo-en-el-codigo.md: los límites técnicos van con nombre, en un solo
// archivo por módulo).
//
// Aquí no hay ningún valor secreto: ni la dirección de una base, ni una
// contraseña, ni una llave. Llegan como variables de entorno desde el entorno
// protegido «copias» de GitHub (LEEME.md de esta carpeta). La propuesta que lo
// decide es arquitectura/propuestas/copias-de-respaldo.md.

export const VARIABLES = {
  // La cadena de conexión de la base que se copia, con el rol postgres por el
  // repartidor en modo sesión (puerto 5432). El flujo la toma del secreto de
  // cada base (BASES[...].secreto) y la entrega con este nombre.
  conexion: 'CODDVISOR_COPIA_CONEXION',
  // La base desechable del runner donde se restaura cada copia para probarla:
  // su administrador (prepara la base como un proyecto de Supabase y cuenta las
  // filas sin la seguridad por fila) y el rol postgres (restaura como se
  // restauraría en un proyecto nuevo).
  restaurarAdministrador: 'CODDVISOR_COPIA_RESTAURAR_ADMINISTRADOR',
  restaurar: 'CODDVISOR_COPIA_RESTAURAR',
  // Las llaves públicas de age a las que se cifra cada copia, una por línea. Son
  // públicas: con ellas solo se cifra. Las llaves privadas, que abren las
  // copias, nunca llegan a GitHub.
  destinatarios: 'CODDVISOR_COPIA_DESTINATARIOS',
  // Solo en el ensayo: la llave privada de prueba que el runner crea y tira, para
  // comprobar que lo cifrado se abre y es idéntico.
  llaveDeEnsayo: 'CODDVISOR_COPIA_LLAVE_DE_ENSAYO',
  // El repositorio privado donde se guardan (dueño/nombre) y el token que solo
  // puede escribir en él.
  repositorio: 'CODDVISOR_COPIA_REPOSITORIO',
  token: 'CODDVISOR_COPIA_TOKEN',
};

// Las dos bases. `esquemas` son los esquemas propios que tiene que traer toda
// copia, además de las cuentas de Supabase Auth: si la base real tiene una tabla
// en uno de ellos y la copia no trae sus filas, la copia no sirve. Salen de las
// migraciones de cada base (una prueba lo exige), así un esquema nuevo no queda
// fuera sin que nadie lo note. `marca` es una tabla que solo existe en esa base:
// si falta, la cadena de conexión es de la otra base y la copia se detiene.
// `migraciones` va desde la raíz del repositorio de cada base: el del sitio es
// Coddvisor/web desde el 2-dic-2026, y su copia la da herramientas/sitio.mjs.
export const BASES = {
  sitio: {
    proyecto: 'coddvisor-web',
    secreto: 'CODDVISOR_COPIA_SITIO_CONEXION',
    repositorio: 'Coddvisor/web',
    migraciones: 'supabase/migraciones',
    esquemas: ['sitio'],
    marca: 'sitio.pedidos_contacto',
  },
  sistema: {
    proyecto: 'coddvisor-sistema',
    secreto: 'CODDVISOR_COPIA_SISTEMA_CONEXION',
    repositorio: 'Coddvisor/coddvisor',
    migraciones: 'sistema/base-de-datos/migraciones',
    esquemas: ['comunidad', 'configuracion', 'control', 'ganchos', 'identidad', 'nucleo', 'portero'],
    marca: 'control.migracion_aplicada',
  },
};

// Además de sus esquemas, cada base tiene funciones propias en public (las que
// llama el sitio). Su forma también se compara al restaurar.
export const ESQUEMA_PUBLICO = 'public';

// Las cuentas de Supabase Auth viven en este esquema en las dos bases. Sus filas
// van en toda copia (son datos personales: correos, cuentas de Google).
export const ESQUEMA_DE_LAS_CUENTAS = 'auth';

// Lo que cada copia guarda, en este orden, y lo que dice cada archivo. Son los
// tres archivos que pide la guía de Supabase para restaurar en un proyecto
// nuevo (supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore),
// más la estructura de auth y storage, que solo hace falta para restaurar fuera
// de un proyecto nuevo de Supabase (la prueba de cada semana).
export const ARCHIVOS = {
  roles: 'roles.sql',
  esquema: 'esquema.sql',
  estructuraDeSupabase: 'estructura-de-supabase.sql',
  datos: 'datos.sql',
  conteo: 'conteo.json',
  leeme: 'LEEME.txt',
};

export const LIMITES = {
  // Cuánto se guarda cada copia. Las más viejas se destruyen (reglamento de la
  // Ley 29733, art. 51.1: «destrucción si fuese el caso»): una persona que pide
  // que la borren sigue en las copias hasta que salen. Ocho semanas alcanzan
  // para notar un error que borró datos sin avisar. Se cambia aquí, con su
  // porqué, y lo aprueba un administrador.
  diasQueSeGuarda: 56,
  // Pase lo que pase con las fechas, nunca quedan menos copias que estas. Si el
  // flujo dejó de correr un tiempo, la copia vieja es mejor que ninguna.
  copiasQueNuncaSeDestruyen: 4,
  // Cuánto espera para conectarse, en segundos (PGCONNECT_TIMEOUT).
  esperaParaConectarseS: 15,
  // Cuántas líneas de un error, ya sin datos (texto-publico), se muestran en el
  // registro público de la corrida.
  lineasDeErrorEnElRegistro: 6,
};

// Cómo se llaman las copias en el repositorio privado: «sistema-20261129-0900».
// La etiqueta empieza por la base, así se destruyen solo las de esa base.
export const PREFIJO_DE_ETIQUETA = (base) => `${base}-`;
