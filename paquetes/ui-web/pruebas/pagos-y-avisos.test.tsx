// EX-14 y RF-CAJ-09: la cifra, el mosaico, el aviso flotante, la tarjeta del
// consejero, el pago pendiente y la pantalla vacía, dibujados como HTML. La
// ventana de anular es la Confirmacion del catálogo, con su campo de motivo.
// Lo que se mide y se hace con el teclado: pruebas-navegador/pagos-y-avisos.e2e.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { assert, describe, it } from "vitest";
import {
  AvisoFlotante,
  Cifra,
  Cifras,
  Consejero,
  IconoRecibo,
  Mosaico,
  PagoPendiente,
  PagosPendientes,
  PantallaVacia,
} from "../src/index.ts";

const html = (nodo: React.ReactNode) => renderToStaticMarkup(nodo);
const noop = () => {};

describe("EX-14: la cifra", () => {
  it("EX-19: sin valor muestra «—», nunca un cero", () => {
    const h = html(<Cifra etiqueta="Compras" valor={null} nota="0 compras." />);
    assert.match(h, /<dt[^>]*>Compras<\/dt>/);
    assert.match(h, /<dd[^>]*>—<\/dd>/);
    assert.notMatch(h, />0</);
  });

  it("EX-14: con valor lo dice, con su nota", () => {
    const h = html(
      <Cifra
        etiqueta="Total pagado este mes"
        valor="S/ 650.00"
        nota="12 pagos, sin contar 1 anulado."
      />,
    );
    assert.match(h, /<dd[^>]*>S\/ 650\.00<\/dd>/);
    assert.include(h, "12 pagos, sin contar 1 anulado.");
  });

  it("EX-14: sin valor, un lector de pantalla oye lo que falta", () => {
    const h = html(<Cifra etiqueta="Gastos" valor={null} sinValor="Todavía sin pagos" />);
    assert.match(h, /<dd[^>]*>—<span[^>]*>Todavía sin pagos<\/span><\/dd>/);
  });

  it("EX-14: las cifras van juntas, cada una con su término", () => {
    const h = html(
      <Cifras nombre="Resumen del mes">
        <Cifra etiqueta="Total" valor="S/ 1.00" />
        <Cifra etiqueta="Compras" valor={null} />
      </Cifras>,
    );
    assert.match(h, /<dl[^>]*aria-label="Resumen del mes"/);
    assert.equal((h.match(/<dt/g) ?? []).length, 2);
  });
});

describe("EX-14: el mosaico", () => {
  it("EX-18: es decorativo: el ícono no se anuncia, y el nombre lo dice el texto de al lado", () => {
    const h = html(
      <Mosaico tono="destacado">
        <IconoRecibo />
      </Mosaico>,
    );
    assert.match(h, /<span[^>]*aria-hidden="true"/);
    assert.match(h, /data-icono="recibo"/);
  });
});

describe("EX-14: el aviso flotante", () => {
  it("EX-14: se lee sin quitarle el foco a nadie (role=status), con su cierre", () => {
    const h = html(
      <AvisoFlotante
        texto="Se anuló Luz de S/ 85.00"
        cerrar="Cerrar aviso"
        alCerrar={noop}
        duracion={6000}
      />,
    );
    assert.match(h, /role="status"/);
    assert.match(h, /aria-live="polite"/);
    assert.include(h, "Se anuló Luz de S/ 85.00");
    assert.match(h, /<button[^>]*aria-label="Cerrar aviso"/);
  });

  it("EX-14: sin texto no dibuja nada", () => {
    assert.equal(
      html(<AvisoFlotante texto={null} cerrar="Cerrar aviso" alCerrar={noop} duracion={6000} />),
      "",
    );
  });
});

describe("EX-14: la tarjeta del consejero", () => {
  it("EX-14: dice qué cambió, con sus cifras, y se cierra", () => {
    const h = html(
      <Consejero titulo="Gasto registrado: Luz y agua, S/ 85.00" cerrar="Cerrar" alCerrar={noop}>
        <Cifras nombre="Su mes">
          <Cifra etiqueta="Ventas del mes" valor="S/ 1,000.00" />
        </Cifras>
      </Consejero>,
    );
    assert.match(h, /role="status"/);
    assert.match(h, /<h2[^>]*>Gasto registrado: Luz y agua, S\/ 85\.00<\/h2>/);
    assert.include(h, "Ventas del mes");
    assert.match(h, /<button[^>]*aria-label="Cerrar"/);
  });
});

describe("RF-CAJ-09: el pago pendiente", () => {
  const acciones = {
    registrar: { texto: "Registrar pago", alTocar: noop },
    otroMonto: { texto: "Registrar otro monto", alTocar: noop },
    omitir: { texto: "Omitir este mes", alTocar: noop },
  };

  it("RF-CAJ-09: trae sus tres acciones, en su orden", () => {
    const h = html(
      <PagoPendiente
        titulo="Alquiler del local, S/ 600.00"
        detalle="Vence hoy. Medio de pago habitual: Yape."
        acciones={acciones}
      />,
    );
    assert.include(h, "Alquiler del local, S/ 600.00");
    assert.include(h, "Vence hoy. Medio de pago habitual: Yape.");
    const botones = [...h.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);
    assert.deepEqual(botones, ["Registrar pago", "Registrar otro monto", "Omitir este mes"]);
  });

  it("RF-CAJ-09: «Registrar pago» no se toca dos veces mientras guarda", () => {
    const h = html(
      <PagoPendiente
        titulo="Alquiler"
        detalle="Vence hoy."
        acciones={{ ...acciones, registrar: { ...acciones.registrar, cargando: true } }}
      />,
    );
    assert.match(h, /<button[^>]*aria-busy="true"[^>]*>.*Registrar pago/s);
  });

  it("RF-CAJ-09: los pendientes son una lista con su título", () => {
    const h = html(
      <PagosPendientes titulo="Pagos pendientes">
        <PagoPendiente titulo="Alquiler" detalle="Vence hoy." acciones={acciones} />
        <PagoPendiente titulo="Internet" detalle="Vence hoy." acciones={acciones} />
      </PagosPendientes>,
    );
    assert.match(h, /<h2[^>]*>Pagos pendientes<\/h2>/);
    assert.equal((h.match(/<li/g) ?? []).length, 2);
  });
});

describe("EX-14: la pantalla vacía enseña", () => {
  it("EX-14: dice qué es, para qué sirve y qué hacer", () => {
    const h = html(
      <PantallaVacia
        titulo="Aún no hay pagos registrados"
        texto="Registre aquí los pagos de su negocio."
      >
        <button type="button">Registrar gasto</button>
      </PantallaVacia>,
    );
    assert.match(h, /<h2[^>]*>Aún no hay pagos registrados<\/h2>/);
    assert.include(h, "Registre aquí los pagos de su negocio.");
    assert.include(h, "Registrar gasto");
  });
});
