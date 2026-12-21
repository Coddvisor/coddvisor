// El cartel para la puerta del local (RF-TAL-31, R19): «Buscamos gente», el
// puesto, cada sueldo con sus horas, el distrito, el código para escanear, la
// dirección en letras, el nombre público del negocio y las frases del pie. Es el
// dibujo de una hoja: en la pantalla se ve a escala y al imprimir ocupa la hoja
// entera, en el papel que dicen los datos del país (A4 o A5 en el Perú).
//
// Al imprimir sale solo el cartel: su hoja de estilo esconde todo lo que no lo
// contiene (el marco, los botones, el aviso de la casa) y quita la caja de lo que
// sí lo contiene, para que nada empuje una segunda hoja. El sueldo no se puede
// quitar: el cartel no trae controles; los pone la pantalla, fuera de él.
import { cartel } from "@coddvisor/ui-recetas";
import { CodigoQR } from "./CodigoQR.tsx";

/** El papel, en milímetros: un dato del país (`paquetes/paises/<país>/formato.json`). */
export interface PapelDelCartel {
  readonly anchoMm: number;
  readonly altoMm: number;
}

export interface PropsDelCartel {
  /** «Buscamos gente». */
  readonly encabezado: string;
  /** El puesto, o el oficio si el puesto no puede viajar (lo decide el servidor). */
  readonly puesto: string;
  /** Cada opción de pago ya escrita, con su unidad y sus horas. */
  readonly sueldos: readonly string[];
  /** «Distrito, Provincia». Sin él, la línea no sale. */
  readonly distrito?: string | undefined;
  /** El nombre público del negocio. Con RUC de persona natural no llega. */
  readonly nombre?: string | undefined;
  /** La dirección completa que abre el código, con `?de=cartel`. */
  readonly direccion: string;
  /** La dirección en letras, para escribirla a mano: sin `https://` ni `?de=`. */
  readonly direccionALaVista: string;
  readonly etiquetaDelCodigo: string;
  /** «Postule desde su celular». */
  readonly llamado: string;
  /** «Abra la cámara y apunte al código». */
  readonly instruccion: string;
  /** Las frases del pie: que postular no cuesta, que es privado y cómo reconocer la dirección. */
  readonly frases: readonly string[];
  readonly papel: PapelDelCartel;
}

/**
 * La hoja de imprimir: el tamaño del papel sin márgenes, y fuera todo lo que no es el cartel. Lo que
 * lo contiene pierde su caja (`display: contents`) y la página pierde su margen, así ningún relleno ni
 * alto pide otra hoja.
 */
function hojaDeImprimir({ anchoMm, altoMm }: PapelDelCartel): string {
  return `@page { size: ${anchoMm}mm ${altoMm}mm; margin: 0; }
@media print {
  html:has([data-cartel]), body:has([data-cartel]) { margin: 0 !important; padding: 0 !important; }
  body:has([data-cartel]) :not(:has([data-cartel]), [data-cartel], [data-cartel] *) { display: none !important; }
  body :has([data-cartel]) { display: contents !important; }
  [data-cartel] { width: 100vw !important; height: 100vh !important; aspect-ratio: auto !important; break-inside: avoid; }
}`;
}

export function Cartel({
  encabezado,
  puesto,
  sueldos,
  distrito,
  nombre,
  direccion,
  direccionALaVista,
  etiquetaDelCodigo,
  llamado,
  instruccion,
  frases,
  papel,
}: PropsDelCartel) {
  const s = cartel();
  const papeles = [s.papel1, s.papel2, s.papel3, s.papel4, s.papel5, s.papel6, s.papel7];
  return (
    <section
      data-cartel=""
      aria-label={encabezado}
      className={s.raiz()}
      style={{ aspectRatio: `${papel.anchoMm} / ${papel.altoMm}` }}
    >
      <style>{hojaDeImprimir(papel)}</style>
      <div className={s.hoja()}>
        <div className={s.franja()} aria-hidden="true">
          {papeles.map((p) => (
            <span key={p()} className={p()} />
          ))}
        </div>
        <div className={s.cuerpo()}>
          <div>
            <p className={s.encabezado()}>{encabezado}</p>
            <p className={s.puesto()}>{puesto}</p>
            {distrito ? (
              <p data-parte="distrito" className={s.distrito()}>
                {distrito}
              </p>
            ) : null}
          </div>
          <ul className={s.sueldos()}>
            {sueldos.map((sueldo) => (
              <li key={sueldo} className={s.sueldo()}>
                {sueldo}
              </li>
            ))}
          </ul>
          <div className={s.codigo()}>
            <div className={s.cuadro()}>
              <CodigoQR direccion={direccion} etiqueta={etiquetaDelCodigo} />
            </div>
            <div className={s.llamado()}>
              <p className={s.llamadoTitulo()}>{llamado}</p>
              <p className={s.instruccion()}>{instruccion}</p>
            </div>
          </div>
          <p className={s.direccion()}>{direccionALaVista}</p>
          {nombre ? (
            <p data-parte="nombre" className={s.nombre()}>
              {nombre}
            </p>
          ) : null}
          <div className={s.pie()}>
            {frases.map((frase) => (
              <p key={frase}>{frase}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
