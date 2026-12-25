// ¿Sirve en el teléfono el tema de la web tal cual (tema.web.css), sin armar
// otro? Compila dos hojas con el transformador de Uniwind para el teléfono y
// mira qué color de tarjeta y qué esquinas quedan en cada modo:
//
//   tema-de-la-web.css           el tema de la web, sin tocarlo
//   tema-de-la-web-con-paso.css  lo mismo, más el --spacing que Uniwind pide
//
// La web escribe sus modos y sus escalas con atributos ([data-tema="oscuro"],
// [data-radio="redondo"]). Aquí se ve cómo los lee Uniwind.
//
// Uso, desde bench/catalogo-movil/:  node medir/tema-de-la-web.cjs
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { compilar, RAIZ } = require("./estilos-del-telefono.cjs");

const tema = JSON.parse(readFileSync(path.join(RAIZ, "tema/tema.movil.json"), "utf8"));

/** Un color de los tokens como lo deja Uniwind en el teléfono: #rrggbb. */
const comoEnElTelefono = ({ canales: [r, g, b] }) =>
  `#${[r, g, b].map((canal) => canal.toString(16).padStart(2, "0")).join("")}`;

/** Lo que el código compilado le entrega a Uniwind al arrancar la app. */
function entregado(codigo) {
  let capturado;
  const requerir = (nombre) => {
    if (nombre !== "uniwind") throw new Error(`La hoja compilada pide ${nombre}`);
    return {
      Uniwind: {
        __reinit: (armar, temas) => {
          capturado = { armar, temas };
        },
      },
    };
  };
  new Function("require", codigo)(requerir);
  // Lo mínimo del aparato que una hoja puede preguntar.
  const aparato = { colorScheme: "light", currentThemeName: "light", screen: { width: 375, height: 812 } };
  return { ...capturado.armar(aparato), temas: capturado.temas };
}

/** El valor que una clase le da a una propiedad en un modo, como lo resuelve Uniwind. */
function valorDe({ vars, scopedVars, stylesheet }, modo, clase, propiedad) {
  const delModo = Object.assign(Object.create(vars), scopedVars[`__uniwind-theme-${modo}`] ?? {});
  const estilos = stylesheet[clase];
  if (!estilos) return "(la clase no existe)";
  for (const estilo of estilos) {
    const entrada = estilo.entries.find(([nombre]) => nombre === propiedad);
    if (entrada) return entrada[1](delModo) ?? "(sin valor)";
  }
  return "(sin esa propiedad)";
}

async function probar(hoja) {
  try {
    const { codigo, avisos } = await compilar(hoja, "ios");
    const datos = entregado(codigo);
    return {
      hoja,
      compila: true,
      avisos,
      porModo: Object.fromEntries(
        tema.modos.map((modo) => [
          modo.nombre,
          {
            fondoDeLaTarjeta: {
              visto: valorDe(datos, modo.uniwind, "bg-card", "backgroundColor"),
              esperado: comoEnElTelefono(tema.valores[modo.nombre]["--color-card"]),
            },
            esquinasDelBoton: {
              visto: valorDe(datos, modo.uniwind, "rounded-button", "borderRadius"),
              esperado: Object.values(tema.escalasDeRadio)[0]["--radius-button"],
            },
          },
        ]),
      ),
    };
  } catch (error) {
    return { hoja, compila: false, error: String(error.message).split("\n")[0] };
  }
}

async function medirElTemaDeLaWeb() {
  return [
    await probar("medir/hojas/tema-de-la-web.css"),
    await probar("medir/hojas/tema-de-la-web-con-paso.css"),
  ];
}

module.exports = { comoEnElTelefono, entregado, medirElTemaDeLaWeb, valorDe };

if (require.main === module) {
  medirElTemaDeLaWeb().then((resultado) => console.log(JSON.stringify(resultado, null, 2)));
}
