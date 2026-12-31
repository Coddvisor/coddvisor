// Un servidor simulado de Postulantes (RF-TAL-49), con su estado: qué hay en cada etapa, quién se abrió y qué se
// respondió. Sirve para lo que cuesta armar con el de verdad: muchas personas, otra que responde a la vez, un envío que
// no salió o un servidor de antes. El recorrido con el servidor de verdad está en postulantes-recorrido.e2e.ts.
import type {
  AvisosConPostulantes,
  EtapaDePostulacion,
  PostulacionEnLista,
  SituacionDePostulacion,
} from "@coddvisor/empleo/contratos";
import { ETAPAS_DE_POSTULACION } from "@coddvisor/empleo/contratos/valores";
import type { Page, Route } from "@playwright/test";

const UN_DIA = 86_400_000;
export const haceDias = (n: number) => new Date(Date.now() - n * UN_DIA).toISOString();

export interface Postulante {
  readonly id: string;
  readonly nombre: string;
  etapa: EtapaDePostulacion;
  situacion: SituacionDePostulacion;
  abierta: boolean;
  readonly enviadaEn: string;
  readonly esSuya: boolean;
  entrevista: "propuesta" | "aceptada" | null;
  version: number;
  /** Cuántas veces se abrió: cada una puede gastar una lectura. */
  lecturas: number;
}

const SITUACION: Readonly<Record<EtapaDePostulacion, SituacionDePostulacion>> = {
  nuevos: "enviada",
  me_interesan: "me_interesa",
  entrevista: "me_interesa",
  para_la_proxima: "para_la_proxima",
  esta_vez_no: "esta_vez_no",
  cerradas: "aviso_cerrado",
};
const ETAPA_AL_RESPONDER: Readonly<Record<string, EtapaDePostulacion>> = {
  me_interesa: "me_interesan",
  para_la_proxima: "para_la_proxima",
  esta_vez_no: "esta_vez_no",
};

export const postulante = (
  nombre: string,
  etapa: EtapaDePostulacion,
  cambios: Partial<Postulante> = {},
): Postulante => ({
  id: crypto.randomUUID(),
  nombre,
  etapa,
  situacion: SITUACION[etapa],
  abierta: etapa !== "nuevos",
  enviadaEn: haceDias(1),
  esSuya: false,
  entrevista: etapa === "entrevista" ? "propuesta" : null,
  version: 1,
  lecturas: 0,
  ...cambios,
});

/** Los toques que quedan, como el catálogo de pasos. */
const pasosDe = (p: Postulante) => [
  ...(p.situacion === "enviada" ? [{ toque: "me_interesa", requiereMotivo: false }] : []),
  ...(p.situacion === "enviada" || p.situacion === "me_interesa"
    ? [
        { toque: "para_la_proxima", requiereMotivo: false },
        { toque: "esta_vez_no", requiereMotivo: true },
      ]
    : []),
];
const MOTIVOS = [{ codigo: "otra_persona", clave: "talento.motivos.otra_persona" }];

/** Responde como el servidor: la mueve de etapa y sube su versión. */
export function responderle(p: Postulante, toque: string) {
  p.situacion = toque as SituacionDePostulacion;
  p.etapa = ETAPA_AL_RESPONDER[toque] as EtapaDePostulacion;
  p.entrevista = null;
  p.version += 1;
}

export interface Servidor {
  readonly aviso: string;
  readonly personas: Postulante[];
  /** Cuántas por página. */
  porPagina: number;
  /** Uno de antes de R41: no sabe las etapas ni entrega nombres. */
  deAntes: boolean;
  /** Sin permiso de revisar en ese local, si es false. */
  revisa: boolean;
  /** Cómo está el aviso: publicado, si no se dice otra cosa. */
  situacion: "publicado" | "pausado" | "cerrado";
  /** Sin permiso de publicar avisos, si es false. */
  publica: boolean;
  /** Los otros avisos que ofrece el selector, después de este. */
  otros: AvisosConPostulantes["avisos"];
  /** En vez de responder un toque: un corte, o que alguien ganó. */
  alResponder: ((r: Route, p: Postulante) => unknown) | null;
  /** Los pedidos de la lista, para contar. */
  readonly pedidos: string[];
  readonly toques: unknown[];
}

const problema = (r: Route, status: number, clave: string) =>
  r.fulfill({ status, contentType: "application/problem+json", body: JSON.stringify({ clave }) });

/** Lo que envió cada quien, y la tarjeta dice después de abrirla. */
export const DISTRITO = "Los Olivos";
export const EXPERIENCIA = "De 1 a 3 años";
export const PUESTO = "Ayudante de panadería";

export async function servirPostulantes(
  page: Page,
  personas: Postulante[],
  cambios: Partial<Omit<Servidor, "personas" | "pedidos" | "toques">> = {},
): Promise<Servidor> {
  const s: Servidor = {
    aviso: crypto.randomUUID(),
    personas,
    porPagina: 50,
    deAntes: false,
    revisa: true,
    situacion: "publicado",
    publica: true,
    otros: [],
    alResponder: null,
    pedidos: [],
    toques: [],
    ...cambios,
  };
  const NEGOCIO = crypto.randomUUID();
  const LOCAL = crypto.randomUUID();
  const OPCION = crypto.randomUUID();
  const OTRA_OPCION = crypto.randomUUID();
  const HOY = new Date().toISOString();
  const json = (ruta: string | RegExp, cuerpo: (r: Route) => unknown) =>
    page.route(ruta, (r) => r.fulfill({ json: cuerpo(r) }));
  await json("**/api/cuenta", () => ({
    id: NEGOCIO,
    nombre: "Rosa Quispe",
    correo: "rosa@ejemplo.pe",
    negocioActivo: NEGOCIO,
    partesDelEquipo: [],
  }));
  await json("**/api/negocio/permisos", () => ({
    membresiaId: NEGOCIO,
    principal: true,
    permisos: [
      ...(s.publica ? ["talento.publicar_avisos"] : []),
      ...(s.revisa ? ["talento.revisar_postulantes"] : []),
    ].map((codigo) => ({ codigo, locales: null })),
    rolesQueDa: [],
    segundoPaso: { situacion: "activo", vigente: true },
  }));
  await page.route(
    (u) => u.pathname === "/api/talento/avisos",
    (r) =>
      r.fulfill({
        json: {
          avisos: [],
          grupo: "todos",
          cuentas: { abiertos: 0, porVencer: 0, cerrados: 0, todos: 0 },
          siguiente: null,
        },
      }),
  );
  const opcion = {
    id: OPCION,
    sueldo: "1250.00",
    moneda: "PEN",
    unidad: "mes",
    horasPorSemana: 48,
    diasPorSemana: 6,
    personas: 1,
  };
  await page.route(/\/api\/talento\/(publico\/)?avisos\/[\w-]+$/, (r) => {
    const id = new URL(r.request().url()).pathname.split("/").at(-1);
    const otro = s.otros.find((a) => a.id === id);
    return r.fulfill({
      json: {
        id,
        establecimientoId: LOCAL,
        oficio: "panaderia",
        puesto: otro?.puesto ?? PUESTO,
        tareas: "Ayudar.",
        pideExperiencia: false,
        situacion: s.situacion,
        version: 1,
        motivoDelEquipo: null,
        publicadoEn: HOY,
        venceEn: HOY,
        // Dos opciones, como en la maqueta: cada tarjeta dice a cuál postuló.
        opciones: [opcion, { ...opcion, id: OTRA_OPCION, sueldo: "80.00", unidad: "dia" }],
        direccion: null,
      },
    });
  });
  await page.route("**/api/talento/negocio/postulantes", (r) => {
    if (s.deAntes) return problema(r, 404, "identidad.errores.no_encontrado");
    const avisos: AvisosConPostulantes["avisos"] = [
      {
        id: s.aviso,
        establecimientoId: LOCAL,
        puesto: PUESTO,
        situacion: "publicado",
        publicadoEn: HOY,
        esperanRespuesta: s.personas.filter((p) => p.etapa === "nuevos").length,
      },
      ...s.otros,
    ];
    return r.fulfill({ json: { avisos: s.revisa ? avisos : [] } });
  });

  const fila = (p: Postulante): PostulacionEnLista => ({
    id: p.id,
    opcionId: OPCION,
    situacion: p.situacion,
    motivo: null,
    enviadaEn: p.enviadaEn,
    vistaPrimeraEn: p.abierta ? HOY : null,
    respondidaEn: null,
    version: p.version,
    entrevistaSituacion: p.entrevista,
    entrevistaEn: p.entrevista ? new Date(Date.now() + 2 * UN_DIA).toISOString() : null,
    esSuya: p.esSuya,
    ...(s.deAntes
      ? {}
      : {
          etapa: p.etapa,
          nombre: p.abierta && !p.esSuya ? p.nombre : null,
          sePuedeResponder: p.abierta && !p.esSuya && pasosDe(p).length > 0,
          pasos: p.abierta && !p.esSuya ? pasosDe(p) : [],
          distrito: p.abierta && !p.esSuya ? DISTRITO : null,
          experiencia: p.abierta && !p.esSuya ? EXPERIENCIA : null,
        }),
  });
  await page.route(/\/api\/talento\/negocio\/avisos\/[\w-]+\/postulaciones/, (r) => {
    const url = new URL(r.request().url());
    s.pedidos.push(url.search);
    if (!s.revisa) return problema(r, 403, "talento.errores.sin_permiso_revisar");
    const suyas = url.pathname.includes(s.aviso) ? s.personas : [];
    const q = url.searchParams;
    if (q.get("por") === "etapa" && !s.deAntes)
      return r.fulfill({
        json: {
          etapas: ETAPAS_DE_POSTULACION.map((etapa) => {
            const todas = suyas.filter((p) => p.etapa === etapa);
            const estas = todas.slice(0, s.porPagina);
            return {
              etapa,
              cuantas: todas.length,
              postulaciones: estas.map(fila),
              siguiente: todas.length > estas.length ? (estas.at(-1)?.id ?? null) : null,
            };
          }),
        },
      });
    // El cursor vale aunque esa postulación haya cambiado de etapa: se sigue desde su lugar en el aviso.
    const desde = suyas.findIndex((p) => p.id === q.get("cursor")) + 1;
    const etapa = s.deAntes ? null : q.get("etapa");
    const quedan = suyas.slice(desde).filter((p) => !etapa || p.etapa === etapa);
    const estas = quedan.slice(0, s.porPagina);
    return r.fulfill({
      json: {
        postulaciones: estas.map(fila),
        siguiente: quedan.length > estas.length ? (estas.at(-1)?.id ?? null) : null,
      },
    });
  });

  await page.route(/\/api\/talento\/negocio\/postulaciones\/[\w-]+\/\w+/, (r) => {
    const [, id, que] =
      /postulaciones\/([\w-]+)\/(\w+)/.exec(new URL(r.request().url()).pathname) ?? [];
    const p = s.personas.find((x) => x.id === id);
    if (!p) return problema(r, 404, "identidad.errores.no_encontrado");
    if (que === "leer") {
      p.lecturas += 1;
      p.abierta = true;
      return r.fulfill({
        json: {
          id: p.id,
          avisoId: s.aviso,
          opcionId: OPCION,
          situacion: p.situacion,
          motivo: null,
          copia: {
            nombre: p.nombre,
            distrito: DISTRITO,
            aniosDeExperiencia: EXPERIENCIA,
            oficios: ["cocina"],
            experiencia: null,
            presentacion: null,
          },
          cumpleLaEdad: true,
          enviadaEn: p.enviadaEn,
          respondidaEn: null,
          version: p.version,
          pasos: pasosDe(p),
          motivos: MOTIVOS,
        },
      });
    }
    if (que === "seguimiento")
      return r.fulfill({
        json: {
          id: p.id,
          situacion: p.situacion,
          motivo: null,
          version: p.version,
          abierta: p.abierta,
          pasos: p.abierta ? pasosDe(p) : [],
          motivos: MOTIVOS,
          primeraEntrevista: false,
          enLocal: { permitido: true, motivo: null },
          entrevista: p.entrevista
            ? {
                id: p.id,
                situacion: p.entrevista,
                modalidad: "por_llamada",
                iniciaEn: new Date(Date.now() + 2 * UN_DIA).toISOString(),
                zonaHoraria: "America/Lima",
                version: 1,
                propuestaEn: HOY,
                aceptadaEn: p.entrevista === "aceptada" ? HOY : null,
                direccionPorRevisar: false,
              }
            : null,
          eventos: [],
        },
      });
    if (que === "mensajes") return r.fulfill({ json: { mensajes: [], siguiente: null } });
    if (que === "toques") {
      const cuerpo = r.request().postDataJSON();
      s.toques.push(cuerpo);
      if (s.alResponder) return s.alResponder(r, p) as Promise<void>;
      if (cuerpo.version !== p.version)
        return problema(r, 409, "talento.errores.postulacion_cambio");
      responderle(p, cuerpo.toque);
      return r.fulfill({ json: { id: p.id, situacion: p.situacion } });
    }
    return problema(r, 404, "identidad.errores.no_encontrado");
  });
  return s;
}

/** Que alguien del equipo respondió antes: el servidor la rechaza y ya quedó en otra etapa. */
export const otraPersonaRespondio = (toque: string) => (r: Route, p: Postulante) => {
  responderle(p, toque);
  return problema(r, 409, "talento.errores.postulacion_cambio");
};

/** La computadora abre Postulantes en columnas; quien eligió la lista, en este navegador, la encuentra así. */
export const prefiereLaLista = (page: Page) =>
  page.addInitScript(() => localStorage.setItem("coddvisor.talento.postulantes", "lista"));
