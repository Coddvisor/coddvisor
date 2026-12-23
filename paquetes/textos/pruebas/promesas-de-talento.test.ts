// Auditoría del 20-dic-2026, carril «Textos: promesas falsas y jerga»: lo que Talento le dice a
// la persona no promete lo que el sistema no hace ni usa palabras que el dueño de un negocio no
// usa. Cada prueba nombra el requerimiento que protege.
//
// Cambian los valores de las claves, no sus nombres: el código y las pruebas de otras solicitudes
// siguen pidiendo las mismas.
import { assert, describe, it } from "vitest";
import { todas } from "../pruebas.ts";

const t = todas();
const frase = (clave: string): string => {
  const f = t[clave];
  if (f === undefined) throw new Error(`falta la clave ${clave}`);
  return f;
};

describe("RF-TAL-11: la dirección del local", () => {
  it("RF-TAL-11: el texto de abrir un negocio no promete que la dirección nunca se ve", () => {
    const dice = frase("talento.abrir.texto");
    // RF-TAL-11 la entrega a quien acepta una entrevista en el local: «nunca» es falso.
    assert.notMatch(dice, /\bnunca\b|\bnadie\b|\bjam[aá]s\b/iu);
    assert.match(dice, /direcci[oó]n exacta/iu);
    assert.match(dice, /acepta una entrevista/iu);
  });

  it("RF-TAL-11: lo que lee el negocio y lo que lee quien postula dicen lo mismo de la dirección", () => {
    // La persona ve la dirección exacta cuando acepta (entrevista.direccion_al_aceptar).
    assert.match(frase("talento.entrevista.direccion_al_aceptar"), /direcci[oó]n exacta/iu);
    assert.match(frase("talento.entrevista.direccion_al_aceptar"), /cuando acepte/iu);
  });
});

// Ningún requerimiento dice «no prometer lo que el sistema no hace»: RF-TAL-04 cubre el texto de publicar
// sin país y nada más. La barrida de todo el catálogo de abajo es una laguna anotada en la solicitud,
// no de RF-TAL-19 (que es la marca de cada página).
describe("Sin requerimiento propio: ningún texto promete un aviso que no existe", () => {
  // Talento no tiene hoy ningún canal que avise por su cuenta (ni correo ni mensaje): una frase que
  // diga «le avisaremos», «se le avisará» o «recibirá una notificación» promete algo que no pasa. Si
  // algún día lo hay, esta lista cambia con él. «Avísele a quien administra» es una instrucción
  // para la persona, no una promesa de Coddvisor, y no entra.
  const PROMESA = new RegExp(
    [
      // Coddvisor le avisa o le notifica, en cualquier tiempo: «le avisaremos», «se le avisará», «le notifica».
      String.raw`\b(?:se\s+)?(?:le|les|te)\s+(?:avis|notific)\w*`,
      String.raw`\b(?:avisar|notificar)[eé]mos\b`,
      // La persona recibe algo que nadie le manda: «recibirá un aviso», «recibirá una notificación».
      String.raw`\brecibir[aá]n?\s+(?:un|una|el|la)\s+(?:aviso|correo|mensaje|notificaci[oó]n|llamada|alerta)\b`,
    ].join("|"),
    "iu",
  );

  it("RF-TAL-04: publicar sin país disponible no promete avisar", () => {
    assert.notMatch(frase("talento.errores.publicar_no_disponible"), PROMESA);
    // Dice lo que pasa con el aviso y qué hacer: queda guardado y se vuelve a intentar.
    assert.match(frase("talento.errores.publicar_no_disponible"), /qued[oó] guardado/iu);
    assert.match(frase("talento.errores.publicar_no_disponible"), /vuelva a intentarlo/iu);
  });

  it("la barrida atrapa las promesas de aviso con sus formas, y deja pasar la instrucción", () => {
    for (const promesa of [
      "Le avisamos cuando esté listo.",
      "Se le avisará por correo.",
      "Le avisaremos cuando esté listo.",
      "Recibirá un aviso cuando esté listo.",
      "Recibirá una notificación en su celular.",
      "Le notificará el sistema.",
      "Les notificaremos el resultado.",
    ])
      assert.match(promesa, PROMESA, promesa);
    for (const instruccion of ["Avísele a quien administra Coddvisor.", "Pídale que le escriba."])
      assert.notMatch(instruccion, PROMESA, instruccion);
  });

  it("el aviso en revisión dice dónde se verá cuando salga, no que se le va a avisar", () => {
    // La barrida de abajo lo encontró: «Le avisamos aquí cuando salga» suena a un aviso que nadie manda.
    assert.match(frase("talento.avisos.en_revision_texto"), /lo ver[aá] aqu[ií]/iu);
  });

  it("ninguna frase de Talento promete avisar", () => {
    for (const [clave, f] of Object.entries(t)) assert.notMatch(f, PROMESA, clave);
  });
});

describe("RNF-USA-01: lo que pasa cuando un envío llega dos veces o llegan demasiados", () => {
  const REPETIDAS = [
    "talento.errores.pedido_repetido",
    "talento.errores.operacion_repetida",
    "identidad.errores.operacion_repetida",
  ];

  it("RNF-USA-01: las tres frases de «ya se hizo con otros datos» son una sola", () => {
    const [primera, ...otras] = REPETIDAS.map(frase);
    for (const otra of otras) assert.strictEqual(otra, primera);
    // Dice el hecho y el paso que sigue.
    assert.match(primera as string, /otros datos/iu);
    assert.match(primera as string, /recargue la p[aá]gina/iu);
  });

  it("RNF-USA-01: ninguna usa «pedido» ni «operación», palabras de programador", () => {
    for (const clave of [...REPETIDAS, "talento.errores.demasiados_pedidos"])
      assert.notMatch(frase(clave), /\bpedidos?\b|\boperaci[oó]n(?:es)?\b/iu, clave);
  });

  it("RNF-USA-01: «demasiados» dice de dónde vienen y cuánto esperar", () => {
    const dice = frase("talento.errores.demasiados_pedidos");
    assert.match(dice, /su conexi[oó]n/iu);
    assert.match(dice, /espere un minuto/iu);
  });
});

describe("RNF-USA-01: palabras del dueño de un negocio", () => {
  it("RF-TAL-10: abrir una postulación no se llama «lectura»", () => {
    for (const [clave, f] of Object.entries(t)) assert.notMatch(f, /\blecturas?\b/iu, clave);
    // Sigue diciendo que abrir cuenta contra lo que el plan permite por día.
    assert.match(frase("talento.postulantes.gasta"), /plan/iu);
    assert.match(frase("talento.postulantes.gasta"), /hoy/iu);
  });

  it("RF-TAL-03: el sueldo se pide «antes de descuentos», no «bruto»", () => {
    for (const [clave, f] of Object.entries(t)) assert.notMatch(f, /\bbruto\b/iu, clave);
    assert.match(frase("talento.editor.sueldo"), /antes de descuentos/iu);
  });

  it("RF-TAL-25: los dos errores del panel dicen «pantalla del equipo», no «panel», y sin «aviso» ni «publicar»", () => {
    // La pantalla del equipo tiene más partes que la cola de avisos (los negocios, quién ve el panel):
    // nombrarla «Revisión de avisos» sería decir lo que no es. RF-TAL-04 y RF-TAL-25 piden, además,
    // que estos errores no hablen de publicar ni de un aviso (panel-del-equipo-revision.test.ts).
    for (const clave of ["talento.errores.panel_sin_pais", "talento.errores.panel_no_encontrado"]) {
      assert.notMatch(frase(clave), /\bpanel\b/iu, clave);
      assert.notMatch(frase(clave), /publicar|aviso/iu, clave);
      assert.match(frase(clave), /pantalla del equipo/iu, clave);
    }
  });

  it("RF-TAL-08: la edad mínima dice el hecho y la salida, sin rasgo de la persona", () => {
    // Quien postula: puede corregir su fecha, o esperar a cumplir la edad.
    const postula = frase("talento.errores.menor_de_edad");
    assert.match(postula, /fecha de nacimiento/iu);
    assert.match(postula, /perfil/iu);
    assert.match(postula, /corr[ií]jala/iu);
    // El negocio: el hecho y qué puede hacer con la postulación.
    const negocio = frase("talento.postulante.no_cumple_edad");
    assert.match(negocio, /fecha de nacimiento/iu);
    assert.match(negocio, /esta vez no/iu);
  });
});

describe("RF-TAL-18: una sola frase para «su rol no le permite»", () => {
  it("RF-TAL-18: las tres dicen lo mismo y mandan a la misma persona", () => {
    const CLAVES = [
      "identidad.errores.sin_permiso",
      "talento.errores.sin_permiso",
      "talento.errores.sin_permiso_revisar",
    ];
    for (const clave of CLAVES) {
      assert.match(
        frase(clave),
        /^Su rol en este negocio no le permite .+\. Pídaselo al dueño del negocio\.$/u,
        clave,
      );
    }
  });
});

describe("RF-TAL-18: el paso a paso de la app de códigos", () => {
  it("RF-TAL-18: quien invita a su equipo ve una app de ejemplo y los pasos en orden", () => {
    // El ejemplo va una sola vez, en los pasos: ahí es donde la persona abre la app.
    const pasos = frase("talento.equipo.anotar_texto");
    assert.match(pasos, /Google Authenticator/u);
    // Primero abrir la app, después poner la clave, por último escribir el código.
    const orden = ["Primero", "Después", "Por último"].map((p) => pasos.indexOf(p));
    assert.deepStrictEqual(
      orden,
      [...orden].sort((a, b) => a - b),
    );
    assert.isTrue(
      orden.every((i) => i >= 0),
      pasos,
    );
  });

  it("RF-TAL-18: lo que se escribe es un código que cambia solo, sin un número fijo de segundos", () => {
    for (const clave of ["talento.equipo.anotar_texto", "talento.equipo.segundo_paso_texto"])
      assert.notMatch(frase(clave), /\b\d+\s*segundos\b/iu, clave);
  });
});

describe("RF-TAL-18: las instrucciones de la invitación no tutean ni hablan de «volver» sin decir adónde", () => {
  it("RF-TAL-18: «Después vuelve aquí» pasa a usted y dice qué va a ver", () => {
    const dice = frase("identidad.invitacion.entrar_texto");
    assert.notMatch(dice, /\bvuelve\b/iu);
    assert.match(dice, /volver[aá]/iu);
  });
});
