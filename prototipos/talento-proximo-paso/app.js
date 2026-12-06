// Talento, concepto «Su próximo paso, con pruebas». Prototipo para mirar y tocar:
// datos de ejemplo, negocios inventados, nada se guarda. Los importes van como texto,
// ya formateados: aquí no se calcula dinero.
"use strict";

const avisos = [
  {
    id: "lenio",
    negocio: "Pollería El Buen Leño",
    distrito: "Los Olivos",
    buscan: 3,
    puesto: "Ayudante de cocina",
    horario: "Tiempo completo, de 2 p. m. a 10 p. m., descansa los martes",
    sueldo: "S/ 1,350", periodo: "al mes",
    masQueAntes: "S/ 220 más",
    orden: { ganar: 2, crecer: 1, horario: 3, primero: 1 },
    pasoComprobado: "Aquí 2 personas pasaron a cocinero de línea este año",
    senalLibreta: "Pagó a tiempo los últimos 12 meses",
    escalera: [
      { nombre: "Ayudante de cocina", sueldo: "S/ 1,350", detalle: "Aquí entra usted" },
      { nombre: "Cocinero de línea", sueldo: "S/ 1,700", detalle: "Quienes llegaron tardaron 7 y 10 meses" },
      { nombre: "Jefe de cocina", sueldo: "S/ 2,300", detalle: "Hoy lo ocupa alguien que entró como ayudante" },
    ],
    responde: "A más tardar en 3 días",
    respondioA: "Respondió a las 41 personas que postularon en noviembre",
    llevaCasa: [
      ["Sueldo", "S/ 1,350.00"],
      ["Descuento de pensión (ONP)", "− S/ 175.50"],
      ["Le depositan", "S/ 1,174.50"],
      ["Cuándo y cómo", "Cada quincena, por Yape o a su cuenta"],
      ["Además", "Almuerzo en el local"],
    ],
    gente: [
      ["Pagó a tiempo", "12 de 12 meses"],
      ["Siguen después de un año", "4 de 5 personas"],
      ["En planilla", "Desde el primer día"],
    ],
    dia: "Entra a las 2 p. m., prepara la línea con el cocinero y a las 6 p. m. empieza lo fuerte. Cena en el local. Sale a las 10 p. m.",
    piden: ["No hace falta experiencia: le enseñan", "Carné de sanidad (le dicen dónde sacarlo)", "Puntualidad"],
    yaTiene: [0, 2],
  },
  {
    id: "aurelio",
    negocio: "Ferretería Don Aurelio",
    distrito: "San Juan de Lurigancho",
    buscan: 1,
    puesto: "Vendedor de mostrador",
    horario: "Tiempo completo, de lunes a sábado, de 8 a. m. a 5 p. m.",
    sueldo: "S/ 1,400", periodo: "al mes",
    masQueAntes: "S/ 270 más",
    orden: { ganar: 1, crecer: 2, horario: 2, primero: 3 },
    pasoComprobado: "Aquí 1 persona pasó a encargada de tienda este año",
    senalLibreta: "Contesta en 2 días",
    escalera: [
      { nombre: "Vendedor de mostrador", sueldo: "S/ 1,400", detalle: "Aquí entra usted" },
      { nombre: "Encargado de tienda", sueldo: "S/ 1,900", detalle: "Quien llegó tardó 14 meses" },
    ],
    responde: "A más tardar en 2 días",
    respondioA: "Respondió a las 18 personas que postularon en noviembre",
    llevaCasa: [
      ["Sueldo", "S/ 1,400.00"],
      ["Descuento de pensión (ONP)", "− S/ 182.00"],
      ["Le depositan", "S/ 1,218.00"],
      ["Cuándo y cómo", "Fin de mes, a su cuenta"],
    ],
    gente: [
      ["Pagó a tiempo", "12 de 12 meses"],
      ["Siguen después de un año", "3 de 3 personas"],
      ["En planilla", "Desde el primer día"],
    ],
    dia: "Abre la tienda con el encargado, atiende el mostrador y ordena lo que llega del proveedor los jueves.",
    piden: ["Secundaria completa", "Que le guste atender", "Saber sumar rápido (se lo enseñan con la caja)"],
    yaTiene: [0, 1],
  },
  {
    id: "vida",
    negocio: "Botica Vida Plena",
    distrito: "Comas",
    buscan: 2,
    puesto: "Auxiliar de botica",
    horario: "Medio tiempo, de lunes a sábado, de 7 p. m. a 11 p. m.",
    sueldo: "S/ 5.50", periodo: "la hora",
    parcial: "Es medio tiempo: se paga por hora. Con 4 horas de lunes a sábado son unos S/ 572 al mes.",
    orden: { ganar: 3, crecer: 3, horario: 1, primero: 2 },
    pasoComprobado: null,
    senalLibreta: "4 de 5 personas siguen después de un año",
    escalera: [
      { nombre: "Auxiliar de botica", sueldo: "S/ 5.50 la hora", detalle: "Aquí entra usted" },
    ],
    responde: "A más tardar en 3 días",
    respondioA: "Respondió a las 9 personas que postularon en noviembre",
    llevaCasa: [
      ["Por hora", "S/ 5.50"],
      ["Al mes, con 4 horas diarias", "S/ 572.00 aprox."],
      ["Cuándo y cómo", "Cada quincena, por Yape"],
    ],
    gente: [
      ["Pagó a tiempo", "11 de 12 meses"],
      ["Siguen después de un año", "4 de 5 personas"],
      ["En planilla", "Desde el primer día"],
    ],
    dia: "Atiende el mostrador de la noche, repone los estantes y cierra la caja con la química farmacéutica.",
    piden: ["Estar estudiando o haber terminado la secundaria", "Trato amable", "Puntualidad"],
    yaTiene: [0, 1, 2],
  },
];

const preguntas = [
  ["ganar", "Un mejor sueldo"],
  ["crecer", "Crecer en un oficio"],
  ["horario", "Un horario que me acomode"],
  ["primero", "Mi primer trabajo"],
];

const estado = { busca: "crecer", aviso: null };
const $ = (s) => document.querySelector(s);
const caso = (id) => $("#" + id).checked;
const pantalla = $("#pantalla");
const buscanTexto = (n) => n === 1
  ? "Buscan una persona para el equipo."
  : `Buscan ${n} personas para el equipo.`;

function tarjeta(a) {
  const conPerfil = caso("con-perfil");
  const conAscensos = caso("con-ascensos");
  const paso = conAscensos && a.pasoComprobado
    ? `<span class="marca" aria-hidden="true">↑</span><span><b>${a.pasoComprobado}</b></span>`
    : `<span class="marca" aria-hidden="true">✓</span><span>${a.senalLibreta}</span>`;
  const diferencia = a.parcial
    ? `<div class="claro">${a.parcial}</div>`
    : conPerfil
      ? `<div class="diferencia"><span>▲ ${a.masQueAntes} que su sueldo anterior</span><span class="solo-usted">(solo usted lo ve)</span></div>`
      : "";
  return `
    <button type="button" class="tarjeta" data-aviso="${a.id}">
      <div class="sueldo">${a.sueldo} <small>${a.periodo}</small></div>
      ${diferencia}
      <div class="puesto">${a.puesto}</div>
      <div class="negocio">Sea parte de ${a.negocio}</div>
      <div class="suave">${a.distrito}. ${a.horario}</div>
      <div class="suave">${buscanTexto(a.buscan)}</div>
      <div class="paso">${paso}</div>
    </button>`;
}

function inicio() {
  const lista = [...avisos].sort((x, y) => x.orden[estado.busca] - y.orden[estado.busca]);
  pantalla.innerHTML = `
    <section class="pregunta">
      <p class="rotulo">Talento</p>
      <h1>¿Qué busca hoy?</h1>
      <div class="opciones" role="group" aria-label="Qué busca">
        ${preguntas.map(([k, t]) => `<button type="button" class="opcion" data-busca="${k}" aria-pressed="${k === estado.busca}">${t}</button>`).join("")}
      </div>
    </section>
    <p class="rotulo">${lista.length} avisos para usted</p>
    ${lista.map(tarjeta).join("")}
    <p class="suave">Todos los avisos dicen su sueldo. Todas las postulaciones reciben respuesta.</p>`;
}

function aviso(a) {
  const conAscensos = caso("con-ascensos") && a.pasoComprobado;
  const escalones = conAscensos ? a.escalera : a.escalera.slice(0, 1);
  pantalla.innerHTML = `
    <button type="button" class="volver" data-ir="inicio">← Avisos</button>
    <div class="fotos" aria-label="Fotos del local">
      <div class="foto">La cocina, tomada en el local el 2-dic-2026</div>
      <div class="foto">El mostrador</div>
      <div class="foto">El equipo</div>
    </div>
    <h1>${a.puesto}</h1>
    <p class="negocio">Sea parte de ${a.negocio}</p>
    <p class="suave">${a.distrito}. ${buscanTexto(a.buscan)}</p>
    <p><span class="sueldo">${a.sueldo}</span> <span class="suave">${a.periodo}. ${a.horario}</span></p>
    ${a.parcial ? `<div class="claro" style="margin-bottom:var(--espacio-4)">${a.parcial}</div>` : ""}

    <section class="bloque primero">
      <p class="rotulo">1. Su próximo paso aquí</p>
      <ol class="escalera">
        ${escalones.map((e, i) => `
          <li class="escalon ${i === 0 ? "aqui" : i === 1 ? "siguiente" : ""}">
            <span class="punto" aria-hidden="true"></span>
            <div class="nombre">${e.nombre} <span class="cifra">${e.sueldo}</span></div>
            <div class="detalle">${e.detalle}</div>
          </li>`).join("")}
      </ol>
      ${conAscensos
        ? `<div class="prueba"><span aria-hidden="true">✓</span><span>Comprobado con la planilla del negocio en Coddvisor, no es una promesa.</span></div>`
        : `<div class="prueba sin-dato"><span aria-hidden="true">i</span><span>Este negocio todavía no tiene ascensos comprobados. Lo que sí está comprobado: ${a.senalLibreta.toLowerCase()}.</span></div>`}
    </section>

    <section class="bloque">
      <p class="rotulo">2. Cuándo le responden</p>
      <h3>${a.responde}</h3>
      <p class="suave">${a.respondioA}.</p>
    </section>

    <section class="bloque">
      <p class="rotulo">3. Lo que se lleva a casa</p>
      <dl class="filas">${a.llevaCasa.map(([k, v]) => `<div><dt>${k}</dt><dd class="${/^[−S]/.test(v) ? "cifra" : ""}">${/^[−S]/.test(v) ? v.replace(/ /g, "\u00a0") : v}</dd></div>`).join("")}</dl>
      <p class="suave" style="margin:var(--espacio-2) 0 0">Cálculo aproximado. Su boleta dice el monto exacto.</p>
    </section>

    <section class="bloque">
      <p class="rotulo">4. Cómo trata a su gente</p>
      <dl class="filas">${a.gente.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <p class="suave" style="margin:var(--espacio-2) 0 0">Datos de su planilla en Coddvisor. El negocio no los puede editar.</p>
    </section>

    <section class="bloque">
      <p class="rotulo">5. Su día aquí</p>
      <p style="margin:0">${a.dia}</p>
    </section>

    <section class="bloque">
      <p class="rotulo">6. Qué le piden</p>
      ${caso("con-perfil") ? queLePiden(a) : `<ul style="margin:0;padding-left:1.2em">${a.piden.map((p) => `<li>${p}</li>`).join("")}</ul>`}
    </section>

    <button type="button" class="principal" data-postular="${a.id}">Quiero postular</button>
    <p class="suave" style="text-align:center">Postular no le cuesta nada.</p>`;
}

// Nunca «Le falta»: se dice lo que ya tiene y el paso que sigue.
function queLePiden(a) {
  const tiene = a.yaTiene.length;
  const total = a.piden.length;
  const sigue = a.piden.find((_, i) => !a.yaTiene.includes(i));
  const resumen = sigue
    ? `Ya tiene ${tiene} de ${total}. Lo que sigue: ${sigue.charAt(0).toLowerCase()}${sigue.slice(1)}.`
    : (total === 1 ? 'Ya lo tiene.' : `Ya tiene los ${total}.`);
  return `
      <h3>${resumen}</h3>
      <ul class="requisitos">${a.piden.map((p, i) => `<li><span class="marca" aria-hidden="true">${a.yaTiene.includes(i) ? "✓" : "→"}</span>${p}</li>`).join("")}</ul>`;
}

function seguimiento() {
  const a = avisos.find((x) => x.id === (estado.aviso || "lenio"));
  if (caso("lo-eligieron")) {
    pantalla.innerHTML = `
      <section class="celebracion">
        <div class="grande" aria-hidden="true">★</div>
        <h1>Usted quedó en ${a.negocio}.</h1>
        <p>${a.negocio} confirmó que usted es la persona para el puesto de ${a.puesto.toLowerCase()}.</p>
        <div class="primera-semana">
          <p class="rotulo" style="color:#DCE4F5">Su primer día</p>
          <dl class="filas">
            <div><dt>Cuándo</dt><dd>Lunes 14-dic, 2 p. m.</dd></div>
            <div><dt>Pregunte por</dt><dd>Rosa, encargada</dd></div>
            <div><dt>Lleve</dt><dd>DNI y carné de sanidad</dd></div>
            <div><dt>Su sueldo llega</dt><dd>Cada quincena, por Yape</dd></div>
          </dl>
        </div>
      </section>`;
    return;
  }
  pantalla.innerHTML = `
    <p class="rotulo">Mis postulaciones</p>
    <h1>${a.puesto}</h1>
    <p class="suave">${a.negocio}, ${a.distrito}</p>
    <ol class="camino">
      <li class="etapa hecha"><span class="punto" aria-hidden="true">✓</span><div><b>Enviada</b><div class="cuando">Hoy, 10:12 a. m.</div></div></li>
      <li class="etapa hecha"><span class="punto" aria-hidden="true">✓</span><div><b>El negocio la vio</b><div class="cuando">Hoy, 4:30 p. m.</div></div></li>
      <li class="etapa ahora"><span class="punto" aria-hidden="true"></span><div><b>Le responde</b><div class="cuando">A más tardar el martes 8-dic</div></div></li>
      <li class="etapa"><span class="punto" aria-hidden="true"></span><div><b>Entrevista</b><div class="cuando">Si pasa, usted elige la hora</div></div></li>
      <li class="etapa"><span class="punto" aria-hidden="true"></span><div><b>Primer día</b></div></li>
    </ol>
    <div class="promesa">
      <h3>Toda postulación recibe respuesta</h3>
      <p class="suave" style="margin:0">Si el negocio no responde a tiempo, se lo decimos y esa postulación no cuenta en su contra.</p>
    </div>`;
}

function perfil() {
  pantalla.innerHTML = `
    <p class="rotulo">Mi camino</p>
    <h1>Hacia dónde va</h1>
    <section class="bloque primero">
      <p class="rotulo">Hoy</p>
      <h3>Ayudante de cocina <span class="cifra">S/ 1,130</span></h3>
      <p class="rotulo" style="margin-top:var(--espacio-3)">Lo que otros lograron en un año</p>
      <h3>Cocinero de línea <span class="cifra">S/ 1,700</span></h3>
      <p class="suave" style="margin:0">Promedio de quienes empezaron como usted, con datos de planillas en Coddvisor.</p>
    </section>
    <section class="bloque">
      <p class="rotulo">Lo que le acerca</p>
      <p style="margin:0">Curso de manipulación de alimentos: no le cuesta nada, 6 horas, en su celular.</p>
    </section>
    <div class="meta">
      <section class="bloque"><p class="rotulo">Sellos</p><p style="margin:0">Puntual<br>Recomendado</p></section>
      <section class="bloque"><p class="rotulo">Sus datos</p><p style="margin:0">Son suyos. Usted decide quién los ve.</p></section>
    </div>`;
}

function ir(destino) {
  document.querySelectorAll(".barra button").forEach((b) => {
    const activo = b.dataset.ir === destino || (destino === "aviso" && b.dataset.ir === "inicio");
    if (activo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (destino === "inicio") inicio();
  if (destino === "aviso") aviso(avisos.find((x) => x.id === estado.aviso));
  if (destino === "seguimiento") seguimiento();
  if (destino === "perfil") perfil();
  estado.vista = destino;
  window.scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-busca],[data-aviso],[data-ir],[data-postular]");
  if (!t) return;
  if (t.dataset.busca) { estado.busca = t.dataset.busca; ir("inicio"); }
  else if (t.dataset.aviso) { estado.aviso = t.dataset.aviso; ir("aviso"); }
  else if (t.dataset.postular) { estado.aviso = t.dataset.postular; ir("seguimiento"); }
  else ir(t.dataset.ir);
});
document.querySelectorAll(".demo input").forEach((i) => i.addEventListener("change", () => ir(estado.vista)));

ir("inicio");
