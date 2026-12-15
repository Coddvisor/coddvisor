// Lo que rodea a la lista de pagos (EX-14, RF-CAJ-09): las cifras, el mosaico, el
// aviso flotante, la tarjeta del consejero, los pagos pendientes, la pantalla
// vacía y la ventana de anular (la Confirmacion del catálogo, con su motivo). Los
// nombres y los montos son de ejemplo.
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { AvisoFlotante } from "./AvisoFlotante.tsx";
import { Boton } from "./Boton.tsx";
import { AreaDeTexto } from "./Campos.tsx";
import { Cifra, Cifras, Mosaico } from "./Cifras.tsx";
import { Confirmacion } from "./Confirmacion.tsx";
import { IconoBolsa, IconoCerrar, IconoRecibo } from "./Iconos.tsx";
import { Consejero, PagoPendiente, PagosPendientes, PantallaVacia } from "./PagosYConsejero.tsx";

const meta: Meta = { title: "Pagos/Avisos y resúmenes" };
export default meta;
type Historia = StoryObj;

export const CifrasConPagos: Historia = {
  render: () => (
    <Cifras nombre="Resumen de este mes">
      <Cifra
        etiqueta="Total pagado este mes"
        valor="S/ 1,240.00"
        nota="12 pagos, sin contar 1 anulado."
      />
      <Cifra etiqueta="Compras" valor="S/ 650.00" nota="5 compras." />
      <Cifra etiqueta="Gastos" valor="S/ 590.00" nota="7 gastos." />
    </Cifras>
  ),
};
export const CifrasSinPagos: Historia = {
  render: () => (
    <Cifras nombre="Resumen de este mes">
      <Cifra
        etiqueta="Total pagado este mes"
        valor={null}
        sinValor="Todavía sin pagos"
        nota="Sin pagos este mes."
      />
      <Cifra etiqueta="Compras" valor={null} sinValor="Todavía sin compras" nota="Sin compras." />
      <Cifra etiqueta="Gastos" valor={null} sinValor="Todavía sin gastos" nota="Sin gastos." />
    </Cifras>
  ),
};

export const MosaicosDelTipo: Historia = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem" }}>
      <Mosaico tono="neutro">
        <IconoRecibo />
      </Mosaico>
      <Mosaico tono="destacado">
        <IconoBolsa />
      </Mosaico>
    </div>
  ),
};

export const AvisoFlotanteAbierto: Historia = {
  render: function Aviso() {
    const [texto, setTexto] = useState<string | null>("Se anuló Luz y agua de S/ 85.00");
    return (
      <>
        <Boton onClick={() => setTexto("Se omitió Alquiler este mes.")}>Mostrar otro aviso</Boton>
        <AvisoFlotante
          texto={texto}
          cerrar="Cerrar aviso"
          alCerrar={() => setTexto(null)}
          duracion={600_000}
        />
      </>
    );
  },
};

/** El mismo aviso, pero se va en 4 segundos: para ver que no se va con el puntero encima. */
export const AvisoDeCortaDuracion: Historia = {
  render: function Corto() {
    const [texto, setTexto] = useState<string | null>("Se omitió Alquiler este mes.");
    return (
      <AvisoFlotante
        texto={texto}
        cerrar="Cerrar aviso"
        alCerrar={() => setTexto(null)}
        duracion={4000}
      />
    );
  },
};

export const TarjetaDelConsejero: Historia = {
  render: function Tarjeta() {
    const [abierta, setAbierta] = useState(true);
    return abierta ? (
      <Consejero
        titulo="Gasto registrado: Luz y agua, S/ 85.00"
        cerrar="Cerrar"
        alCerrar={() => setAbierta(false)}
      >
        <Cifras nombre="Su mes">
          <Cifra forma="plana" etiqueta="Ventas del mes" valor="S/ 3,100.00" />
          <Cifra forma="plana" etiqueta="Gastos del mes" valor="S/ 590.00" />
          <Cifra forma="plana" etiqueta="Le queda en el mes" valor="S/ 2,510.00" />
        </Cifras>
        <p>
          Este cálculo aún no descuenta el costo de la mercadería vendida. Para conocer su ganancia,
          registre el costo de sus productos.
        </p>
      </Consejero>
    ) : (
      <p>La tarjeta se cerró.</p>
    );
  },
};

const sinHacer = { alTocar: () => {} };
export const PagosPendientesDelMes: Historia = {
  render: () => (
    <PagosPendientes titulo="Pagos pendientes">
      <PagoPendiente
        titulo="Alquiler del local, S/ 600.00"
        detalle="Vence hoy. Medio de pago habitual: Yape."
        acciones={{
          registrar: { texto: "Registrar pago", ...sinHacer },
          otroMonto: { texto: "Registrar otro monto", ...sinHacer },
          omitir: { texto: "Omitir este mes", ...sinHacer },
        }}
      />
      <PagoPendiente
        titulo="Internet, S/ 90.00"
        detalle="Venció el 10/12/2026. Medio de pago habitual: Efectivo."
        acciones={{
          registrar: { texto: "Registrar pago", ...sinHacer },
          otroMonto: { texto: "Registrar otro monto", ...sinHacer },
          omitir: { texto: "Omitir este mes", ...sinHacer },
        }}
      />
    </PagosPendientes>
  ),
};

export const PantallaVaciaSinPagos: Historia = {
  render: () => (
    <PantallaVacia
      titulo="Aún no hay pagos registrados"
      texto="Registre aquí los pagos de su negocio: servicios, alquiler, insumos y la mercadería que compra para vender. Así sabrá cuánto le queda de lo que vende."
    >
      <Boton intent="principal">Registrar gasto</Boton>
      <Boton>Registrar compra</Boton>
    </PantallaVacia>
  ),
};

export const VentanaParaAnular: Historia = {
  render: function Ventana() {
    const [abierta, setAbierta] = useState(false);
    const [motivo, setMotivo] = useState("");
    const [intento, setIntento] = useState(false);
    const [anulado, setAnulado] = useState(false);
    const falta = intento && motivo.trim() === "";
    return (
      <>
        <Boton onClick={() => setAbierta(true)}>Anular gasto</Boton>
        {anulado ? <p>El pago quedó anulado.</p> : null}
        <Confirmacion
          abierta={abierta}
          titulo="¿Anular este gasto?"
          confirmar="Anular gasto"
          volver="Volver"
          alVolver={() => {
            setAbierta(false);
            setIntento(false);
          }}
          alConfirmar={() => {
            setIntento(true);
            if (motivo.trim() === "") return;
            setAnulado(true);
            setAbierta(false);
          }}
        >
          <p>
            El pago dejará de contar en sus cuentas. No se elimina: queda guardado como anulado, con
            su motivo.
          </p>
          <AreaDeTexto
            etiqueta="Motivo de la anulación"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            error={falta ? "Indique el motivo." : undefined}
          />
        </Confirmacion>
      </>
    );
  },
};

/** El ícono con que se cierran el aviso flotante y la tarjeta del consejero. */
export const IconoParaCerrar: Historia = {
  render: () => (
    <span style={{ display: "inline-flex", width: "1.5rem" }}>
      <IconoCerrar />
    </span>
  ),
};
