// @ts-check
// Abra su negocio: cuatro preguntas, una por pantalla, con su avance arriba
// («Paso 2 de 4»). Si no tiene RUC, el régimen se salta y son tres. Al final,
// «Crear mi negocio» lo crea y entra a su inicio. El dueño entra con un paso
// mientras no tenga app de códigos, y el inicio le recuerda inscribirla; si su
// cuenta ya la tiene, el inicio pide antes el código.
//
// Nada fijo: los rubros y los regímenes llegan de sus catálogos en la base, y
// sus nombres del catálogo de textos (rubro.<código>, regimen.<país>.<código>).
// Los rubros llegan en dos listas, cada una en el orden que tiene el país: la de
// quien tiene RUC y la de quien todavía no lo tiene, y se muestra la que toca
// según la primera respuesta. Qué rubro deja escribir a qué se dedica también es
// un dato (pideDetalle): aquí no se nombra ningún rubro. Esas decisiones están
// en rubros.js, sin la página, con sus pruebas.
// El país lo dice el servicio con las opciones, no el idioma de la página. El
// RUC lo revisa el servicio con el paquete del país: aquí no se sabe cómo es un
// RUC. Lo escrito y el paso en que va se guardan en esta pestaña (EX-12): una
// recarga no lo borra, el botón de atrás del teléfono vuelve a la pregunta
// anterior, y el mismo envío repetido no crea dos negocios, porque lleva la
// misma operación.

import { arrancar, avisar, avisarFallo, callar, hayTexto, irA, mientras, PAGINAS, pedir, salir, texto, volverAEntrar } from "../comun/oficina.js";
import { detalleCorto, detalleQueSeManda, listasDeRubros, opcionesDe, rubroQueSigue, rubrosQueTocan, seVeElDetalle } from "./rubros.js";

/** Las cuatro preguntas, en orden. */
const PASOS = ["ruc", "regimen", "rubro", "local"];
const DONDE_SE_GUARDA = "coddvisor.abrir";
/** La respuesta «No estoy seguro, lo veo con mi contador»: el negocio queda sin régimen elegido. */
const NO_SABE = "no-sabe";
const SI = "si";
const NO = "no";

/** Qué decir por cada motivo con que el servicio rechaza un RUC. */
const MOTIVOS_DEL_RUC = {
  vacio: "abrir.error.ruc-vacio",
  caracteres: "abrir.error.ruc-caracteres",
  largo: "abrir.error.ruc-largo",
  inicio: "abrir.error.ruc-inicio",
  verificador: "abrir.error.ruc-verificador",
};

/** @param {unknown} motivo */
function avisoDelRuc(motivo) {
  if (motivo === "vacio") return MOTIVOS_DEL_RUC.vacio;
  if (motivo === "caracteres") return MOTIVOS_DEL_RUC.caracteres;
  if (motivo === "largo") return MOTIVOS_DEL_RUC.largo;
  if (motivo === "inicio") return MOTIVOS_DEL_RUC.inicio;
  return MOTIVOS_DEL_RUC.verificador;
}

/**
 * @typedef {{ operacion: string, paso: string, tieneRuc: string, ruc: string, regimen: string, rubro: string, detalle: string, local: string, distrito: string }} Respuestas
 */

/** @typedef {import("./rubros.js").Opcion} Opcion */

/** Un UUID versión 7: la hora en los primeros 48 bits y lo demás al azar. Nace una vez por negocio. */
function nuevaOperacion() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let ms = Date.now();
  for (let i = 5; i >= 0; i -= 1) {
    b[i] = ms % 256;
    ms = Math.floor(ms / 256);
  }
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x70;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** @returns {Respuestas} */
function leerLoGuardado() {
  /** @type {Respuestas} */
  const vacio = { operacion: nuevaOperacion(), paso: PASOS[0] ?? "", tieneRuc: "", ruc: "", regimen: "", rubro: "", detalle: "", local: "", distrito: "" };
  try {
    const guardado = JSON.parse(window.sessionStorage.getItem(DONDE_SE_GUARDA) ?? "null");
    if (guardado !== null && typeof guardado === "object" && typeof guardado.operacion === "string") return { ...vacio, ...guardado };
  } catch {
    // Sin dónde guardar (modo privado, almacenamiento lleno), la página igual funciona.
  }
  return vacio;
}

/** @param {Respuestas} r */
function guardar(r) {
  try {
    window.sessionStorage.setItem(DONDE_SE_GUARDA, JSON.stringify(r));
  } catch {
    // Igual que arriba: sin guardar, se sigue.
  }
}

function olvidar() {
  try {
    window.sessionStorage.removeItem(DONDE_SE_GUARDA);
  } catch {
    // Nada que olvidar.
  }
}

/** @param {string} id */
const porId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * La respuesta elegida en un grupo, por su data-respuesta. "" si no eligió.
 * @param {string} grupo
 */
function elegida(grupo) {
  const marcada = /** @type {HTMLInputElement | null} */ (porId(grupo).querySelector("input:checked"));
  return marcada?.dataset["respuesta"] ?? "";
}

/**
 * Marca la tarjeta elegida con su borde, además del círculo (el navegador más viejo no tiene :has).
 * @param {string} grupo
 */
function pintarElegida(grupo) {
  porId(grupo).querySelectorAll(".opcion").forEach((opcion) => {
    const input = /** @type {HTMLInputElement} */ (opcion.querySelector("input"));
    opcion.classList.toggle("opcion-elegida", input.checked);
  });
}

/**
 * Llena un grupo con una tarjeta por opción. Lo que tenía antes se va.
 * @param {string} grupo
 * @param {string} nombre el name de las opciones del grupo
 * @param {ReadonlyArray<{ respuesta: string, clave: string }>} opciones
 * @param {string} antes la respuesta guardada, para volver a marcarla
 */
function llenar(grupo, nombre, opciones, antes) {
  const plantilla = /** @type {HTMLTemplateElement} */ (document.getElementById("plantilla-opcion"));
  const lugar = porId(grupo);
  // Se vacía así para que sirva desde Chrome y WebView 80 (lo revisa pruebas/paginas.test.ts).
  lugar.textContent = "";
  for (const o of opciones) {
    const tarjeta = /** @type {DocumentFragment} */ (plantilla.content.cloneNode(true));
    const input = /** @type {HTMLInputElement} */ (tarjeta.querySelector("input"));
    input.name = nombre;
    input.dataset["respuesta"] = o.respuesta;
    input.checked = o.respuesta === antes;
    /** @type {HTMLElement} */ (tarjeta.querySelector(".opcion-titulo")).textContent = texto(o.clave);
    lugar.append(tarjeta);
  }
}

arrancar(async () => {
  const formulario = /** @type {HTMLFormElement} */ (document.getElementById("formulario"));
  const seguir = /** @type {HTMLButtonElement} */ (document.getElementById("seguir"));
  // Antes de esperar nada: el formulario nunca se envía solo. Si el navegador
  // lo enviara, pondría lo escrito (el RUC, que en una persona natural lleva su
  // DNI) en la dirección. Y «Seguir» espera a que lleguen las opciones.
  /** @type {(evento: SubmitEvent) => void} */
  let alEnviar = () => undefined;
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    alEnviar(evento);
  });
  seguir.disabled = true;

  const r = leerLoGuardado();
  guardar(r);

  porId("salir").addEventListener("click", () => {
    olvidar();
    void salir();
  });

  /** @typedef {{ pais: string, regimenes: unknown, rubros: unknown, rubrosSinIdentificador: unknown }} Opciones */
  /** @type {Opciones | null} */
  let opciones = null;
  // Sin opciones no se sigue: el aviso lo dice y «Seguir» pasa a «Volver a intentar».
  async function traerOpciones() {
    const o = await pedir("/api/abrir/opciones");
    if (o.estado === 401) {
      volverAEntrar();
      return;
    }
    if (o.estado !== 200 || typeof o.datos["pais"] !== "string") {
      avisar("abrir.error.opciones");
      seguir.textContent = texto("abrir.reintentar");
      seguir.disabled = false;
      return;
    }
    opciones = { pais: o.datos["pais"], regimenes: o.datos["regimenes"], rubros: o.datos["rubros"], rubrosSinIdentificador: o.datos["rubrosSinIdentificador"] };
  }

  alEnviar = () => {
    callar();
    void mientras(seguir, "abrir.revisando", traerOpciones).then(() => {
      if (opciones !== null) empezar(opciones);
    });
  };
  await traerOpciones();
  if (opciones !== null) empezar(opciones);

  /** @param {Opciones} o */
  function empezar(o) {
    const { pais } = o;
    callar();
    llenar("opciones-regimen", "regimen", [...opcionesDe(o.regimenes, `regimen.${pais.toLowerCase()}.`, hayTexto), { respuesta: NO_SABE, clave: "abrir.regimen.no-se" }], r.regimen);
    // Las dos listas de rubros. Un servicio de antes manda solo la de siempre: sirve para las dos respuestas.
    const listas = listasDeRubros(o, hayTexto);
    seguir.disabled = false;

    const volver = /** @type {HTMLButtonElement} */ (document.getElementById("volver"));
    const campoRuc = porId("campo-ruc");
    const ruc = /** @type {HTMLInputElement} */ (document.getElementById("ruc"));
    const local = /** @type {HTMLInputElement} */ (document.getElementById("local"));
    const distrito = /** @type {HTMLInputElement} */ (document.getElementById("distrito"));
    const campoDetalle = porId("campo-detalle");
    const detalle = /** @type {HTMLInputElement} */ (document.getElementById("detalle"));
    const barra = porId("barra");
    const relleno = porId("barra-relleno");

    // Lo guardado vuelve a su lugar.
    porId("opciones-ruc").querySelectorAll("input").forEach((input) => {
      input.checked = input.dataset["respuesta"] === r.tieneRuc;
    });
    ruc.value = r.ruc;
    detalle.value = r.detalle;
    local.value = r.local;
    distrito.value = r.distrito;

    /** La lista de rubros que toca según la respuesta del RUC. Sin respuesta todavía, la de quien tiene RUC. */
    const rubrosAhora = () => rubrosQueTocan(listas, r.tieneRuc === NO);
    /** Si el rubro elegido deja escribir a qué se dedica: entonces se ve el campo. */
    const pideDetalle = () => seVeElDetalle(rubrosAhora(), r.rubro);

    /** @type {Opcion[] | null} */
    let rubrosPuestos = null;
    /**
     * Llena el grupo de rubros con la lista que toca, si cambió la respuesta del
     * RUC. La elegida sigue elegida si está en la nueva lista; si no, se elige otra vez.
     */
    function ponerRubros() {
      const lista = rubrosAhora();
      if (lista === rubrosPuestos) return;
      rubrosPuestos = lista;
      const sigue = rubroQueSigue(lista, r.rubro);
      if (sigue !== r.rubro) {
        r.rubro = sigue;
        guardar(r);
      }
      llenar("opciones-rubro", "rubro", lista, r.rubro);
    }

    /** Las preguntas que tocan: sin RUC no se pregunta el régimen. */
    const pasos = () => (r.tieneRuc === NO ? PASOS.filter((p) => p !== "regimen") : PASOS);
    /** @param {unknown} paso */
    const indiceDe = (paso) => Math.max(0, pasos().indexOf(typeof paso === "string" ? paso : ""));
    // Vuelve al paso en que iba, si todavía es una de sus preguntas.
    let actual = indiceDe(r.paso);

    function mostrar() {
      const lista = pasos();
      const paso = lista[actual] ?? "ruc";
      document.querySelectorAll(".paso").forEach((seccion) => {
        /** @type {HTMLElement} */ (seccion).hidden = /** @type {HTMLElement} */ (seccion).dataset["paso"] !== paso;
      });
      campoRuc.hidden = r.tieneRuc !== SI;
      ponerRubros();
      campoDetalle.hidden = !pideDetalle();
      ["opciones-ruc", "opciones-regimen", "opciones-rubro"].forEach(pintarElegida);
      const numero = String(actual + 1);
      const total = String(lista.length);
      const avance = texto("abrir.avance", { paso: numero, total });
      porId("avance-texto").textContent = avance;
      barra.setAttribute("aria-valuemax", total);
      barra.setAttribute("aria-valuenow", numero);
      // El lector de pantalla dice el mismo «Paso N de M» que se ve, no un porcentaje.
      barra.setAttribute("aria-valuetext", avance);
      relleno.style.width = `${String(Math.round(((actual + 1) * 100) / lista.length))}%`;
      seguir.textContent = texto(actual === lista.length - 1 ? "abrir.crear" : "abrir.seguir");
      volver.hidden = actual === 0;
    }

    // Cuántos pasos de esta página hay anotados en el historial antes del actual.
    let profundidad = 0;

    /**
     * Muestra un paso. Cada paso nuevo se anota en el historial, para que el
     * atrás del teléfono vuelva a la pregunta anterior y no saque del flujo.
     * @param {number} a
     * @param {"anotar" | "reemplazar" | "nada"} [historial]
     */
    function irAlPaso(a, historial = "anotar") {
      callar();
      actual = a;
      r.paso = pasos()[actual] ?? "";
      guardar(r);
      if (historial === "anotar") {
        profundidad += 1;
        window.history.pushState({ paso: r.paso, profundidad }, "");
      }
      if (historial === "reemplazar") window.history.replaceState({ paso: r.paso, profundidad }, "");
      mostrar();
      const titulo = document.querySelector(".paso:not([hidden]) h1");
      if (titulo instanceof HTMLElement) titulo.focus();
    }

    window.history.replaceState({ paso: pasos()[actual] ?? "", profundidad }, "");
    window.addEventListener("popstate", (evento) => {
      const estado = /** @type {{ paso?: unknown, profundidad?: unknown } | null} */ (evento.state);
      profundidad = typeof estado?.profundidad === "number" ? estado.profundidad : 0;
      irAlPaso(indiceDe(estado?.paso), "nada");
    });

    /**
     * Un error de un grupo de respuestas: el grupo queda marcado y el foco va a su primera opción.
     * @param {string} clave
     * @param {string} grupo
     */
    function avisarDelGrupo(clave, grupo) {
      const lugar = porId(grupo);
      avisar(clave, {}, lugar);
      const primera = lugar.querySelector("input");
      if (primera instanceof HTMLElement) primera.focus();
    }

    formulario.addEventListener("change", (evento) => {
      const input = evento.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "radio") return;
      const respuesta = input.dataset["respuesta"] ?? "";
      if (input.name === "tiene-ruc") r.tieneRuc = respuesta;
      if (input.name === "regimen") r.regimen = respuesta;
      if (input.name === "rubro") r.rubro = respuesta;
      guardar(r);
      callar();
      mostrar();
    });
    formulario.addEventListener("input", () => {
      r.ruc = ruc.value;
      r.detalle = detalle.value;
      r.local = local.value;
      r.distrito = distrito.value;
      guardar(r);
    });

    // «Volver» hace lo mismo que el atrás del teléfono. Si la página se recargó a
    // mitad de camino, el paso anterior no está en el historial: se muestra igual.
    volver.addEventListener("click", () => {
      if (actual === 0) return;
      if (profundidad > 0) window.history.back();
      else irAlPaso(actual - 1, "reemplazar");
    });

    /** Revisa el RUC con el servicio. true si se puede seguir. */
    async function revisarRuc() {
      const v = await pedir("/api/abrir/ruc", { pais, ruc: ruc.value });
      if (v.estado === 200 && typeof v.datos["ruc"] === "string") {
        r.ruc = v.datos["ruc"];
        ruc.value = r.ruc;
        guardar(r);
        return true;
      }
      if (v.estado === 401) {
        volverAEntrar();
        return false;
      }
      if (v.datos["error"] === "ruc_invalido") {
        avisar(avisoDelRuc(v.datos["motivo"]), {}, ruc);
        ruc.focus();
        return false;
      }
      avisarFallo(v);
      return false;
    }

    async function crear() {
      const tieneRuc = r.tieneRuc === SI;
      const respuesta = await pedir("/api/abrir", {
        operacion: r.operacion,
        pais,
        ruc: tieneRuc ? r.ruc : null,
        regimen: tieneRuc && r.regimen !== NO_SABE ? r.regimen : null,
        rubro: r.rubro,
        // Solo si el campo se ve y escribió algo. El servicio lo vuelve a revisar.
        detalle: detalleQueSeManda(rubrosAhora(), r.rubro, detalle.value),
        local: local.value,
        localidad: distrito.value.trim() === "" ? null : distrito.value,
      });
      if (respuesta.estado === 200 && typeof respuesta.datos["negocio"] === "string") {
        olvidar();
        irA(PAGINAS.inicio, { negocio: respuesta.datos["negocio"] });
        return;
      }
      if (respuesta.estado === 401) {
        volverAEntrar();
        return;
      }
      if (respuesta.datos["error"] === "ruc_invalido") {
        irAlPaso(0, "reemplazar");
        avisar(avisoDelRuc(respuesta.datos["motivo"]), {}, ruc);
        ruc.focus();
        return;
      }
      if (respuesta.datos["error"] === "ya_usado") {
        // Esta operación ya creó un negocio, con otras respuestas: está en su
        // lista, y la lista lo dice.
        olvidar();
        irA(PAGINAS.negocios, { motivo: "ya-abierto" });
        return;
      }
      if (respuesta.datos["error"] === "demasiados_negocios") {
        avisar("abrir.error.demasiados");
        return;
      }
      avisarFallo(respuesta);
    }

    alEnviar = () => {
      callar();
      const paso = pasos()[actual];
      if (paso === "ruc") {
        if (r.tieneRuc === "") {
          avisarDelGrupo("abrir.error.elija-ruc", "opciones-ruc");
          return;
        }
        if (r.tieneRuc === SI) {
          if (ruc.value.trim() === "") {
            avisar("abrir.error.ruc-vacio", {}, ruc);
            ruc.focus();
            return;
          }
          void mientras(seguir, "abrir.revisando", async () => {
            if (await revisarRuc()) irAlPaso(actual + 1);
          }).then(mostrar);
          return;
        }
        irAlPaso(actual + 1);
        return;
      }
      if (paso === "regimen" && r.regimen.length === 0) {
        avisarDelGrupo("abrir.error.elija-regimen", "opciones-regimen");
        return;
      }
      if (paso === "rubro" && r.rubro.length === 0) {
        avisarDelGrupo("abrir.error.elija-rubro", "opciones-rubro");
        return;
      }
      // El texto es opcional; si escribió algo, que tenga el largo mínimo (el minlength del campo).
      if (paso === "rubro" && pideDetalle() && detalleCorto(detalle.value, detalle.minLength)) {
        avisar("abrir.error.detalle-corto", { minimo: String(detalle.minLength) }, detalle);
        detalle.focus();
        return;
      }
      if (paso !== "local") {
        irAlPaso(actual + 1);
        return;
      }
      if (local.value.trim() === "") {
        avisar("abrir.error.local", {}, local);
        local.focus();
        return;
      }
      void mientras(seguir, "abrir.creando", crear).then(mostrar);
    };

    mostrar();
  }
});
