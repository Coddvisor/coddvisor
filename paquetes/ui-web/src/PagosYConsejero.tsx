// Lo que se ve arriba de la lista de pagos: la tarjeta del consejero, que dice
// qué cambió al guardar (brújula, 7.1); los pagos pendientes de lo que se repite
// cada mes (RF-CAJ-09), cada uno con sus tres acciones; y la pantalla vacía, que
// enseña qué hacer (EX-14).
import { consejero, pagosPendientes, pantallaVacia } from "@coddvisor/ui-recetas";
import { type ReactNode, useId } from "react";
import { Boton } from "./Boton.tsx";
import { IconoCerrar } from "./Iconos.tsx";

export function Consejero({
  titulo,
  cerrar,
  alCerrar,
  children,
}: {
  readonly titulo: ReactNode;
  /** El nombre del botón que cierra la tarjeta. */
  readonly cerrar: string;
  readonly alCerrar: () => void;
  /** Sus cifras y su nota. */
  readonly children?: ReactNode;
}) {
  const s = consejero();
  return (
    <section role="status" className={s.raiz()}>
      <div className={s.cabeza()}>
        <h2 className={s.titulo()}>{titulo}</h2>
        <button type="button" aria-label={cerrar} onClick={alCerrar} className={s.cerrar()}>
          <IconoCerrar />
        </button>
      </div>
      {children ? <div className={s.cuerpo()}>{children}</div> : null}
    </section>
  );
}

export interface AccionDePago {
  readonly texto: string;
  readonly alTocar: () => void;
  /** Mientras guarda: queda quieta y no se toca dos veces. */
  readonly cargando?: boolean;
}

export interface PropsDePagoPendiente {
  /** «Alquiler del local, S/ 600.00». */
  readonly titulo: ReactNode;
  /** «Vence hoy. Medio de pago habitual: Yape.». */
  readonly detalle: ReactNode;
  readonly acciones: {
    /** Anota el pago con esos datos y la fecha de hoy. */
    readonly registrar: AccionDePago;
    /** Abre el formulario con todo puesto para cambiar el monto o la fecha. */
    readonly otroMonto: AccionDePago;
    /** Lo descarta para ese mes, sin anotar nada. */
    readonly omitir: AccionDePago;
  };
}

export function PagoPendiente({ titulo, detalle, acciones }: PropsDePagoPendiente) {
  const s = pagosPendientes();
  // Con varios pendientes, los botones se repiten: cada uno dice de cuál es.
  const idTitulo = useId();
  return (
    <li className={s.pago()}>
      <div className={s.cuerpo()}>
        <p id={idTitulo} className={s.nombre()}>
          {titulo}
        </p>
        <p className={s.detalle()}>{detalle}</p>
      </div>
      <div className={s.acciones()}>
        <Boton
          intent="secundario"
          aria-describedby={idTitulo}
          cargando={acciones.registrar.cargando}
          onClick={acciones.registrar.alTocar}
        >
          {acciones.registrar.texto}
        </Boton>
        <Boton
          intent="secundario"
          aria-describedby={idTitulo}
          disabled={acciones.registrar.cargando}
          onClick={acciones.otroMonto.alTocar}
        >
          {acciones.otroMonto.texto}
        </Boton>
        <Boton
          intent="enlace"
          aria-describedby={idTitulo}
          disabled={acciones.registrar.cargando}
          onClick={acciones.omitir.alTocar}
        >
          {acciones.omitir.texto}
        </Boton>
      </div>
    </li>
  );
}

export function PagosPendientes({
  titulo,
  children,
}: {
  readonly titulo: ReactNode;
  /** Uno o más PagoPendiente. */
  readonly children: ReactNode;
}) {
  const s = pagosPendientes();
  return (
    <section className={s.raiz()}>
      <h2 className={s.titulo()}>{titulo}</h2>
      <ul className={s.lista()}>{children}</ul>
    </section>
  );
}

export function PantallaVacia({
  titulo,
  texto,
  children,
}: {
  readonly titulo: ReactNode;
  readonly texto: ReactNode;
  /** Lo que se puede hacer ahora: los botones. */
  readonly children?: ReactNode;
}) {
  const s = pantallaVacia();
  return (
    <section className={s.raiz()}>
      <h2 className={s.titulo()}>{titulo}</h2>
      <p className={s.texto()}>{texto}</p>
      {children ? <div className={s.acciones()}>{children}</div> : null}
    </section>
  );
}
