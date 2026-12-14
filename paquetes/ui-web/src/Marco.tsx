// El marco de cada página (RF-TAL-19): arriba, la cabecera oscura, que abre con la línea fija que dice que
// es un servicio privado y sigue con la firma, el nombre completo del producto; bajo ella, la franja de
// la marca; en medio, la página, que pone su propio ancho (Pagina); y abajo, el pie oscuro con los
// enlaces que la ley pide a la vista, como el libro de reclamaciones. Los textos llegan del catálogo: el
// marco no escribe ninguno, ni conoce palabras de un producto.
import { marco } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface EnlaceDelPie {
  readonly texto: string;
  readonly href: string;
  /** Su ícono, decorativo, como el del libro de reclamaciones. */
  readonly icono?: ReactNode;
}

export interface PropsDelMarco {
  /** El nombre completo del producto, siempre entero: el de la firma en el teléfono. */
  readonly nombre: string;
  /** El nombre del producto que va junto al logotipo desde la tableta. Sin logotipo no se usa. */
  readonly producto?: string | undefined;
  /** La línea fija de la cabecera, en su fila delgada. */
  readonly lineaPrivada: string;
  /** El texto del enlace que salta al contenido, para quien usa el teclado. */
  readonly textoSaltar: string;
  /** El logo para fondo oscuro (el gato), decorativo: el nombre ya lo dice. */
  readonly logo?: string | undefined;
  /** El logotipo horizontal para fondo oscuro, que reemplaza al gato y al nombre desde la tableta. */
  readonly logotipo?: string | undefined;
  readonly hrefInicio: string;
  readonly enlacesDelPie: readonly EnlaceDelPie[];
  readonly children: ReactNode;
}

export function Marco({
  nombre,
  producto,
  lineaPrivada,
  textoSaltar,
  logo,
  logotipo,
  hrefInicio,
  enlacesDelPie,
  children,
}: PropsDelMarco) {
  const conLogotipo = Boolean(logotipo && producto);
  const s = marco({ conLogotipo });
  const papeles = [s.papel1, s.papel2, s.papel3, s.papel4, s.papel5, s.papel6, s.papel7];
  return (
    <div className={s.raiz()}>
      <a href="#contenido" className={s.saltar()}>
        {textoSaltar}
      </a>
      <header data-tema="oscuro" className={s.cabecera()}>
        <div className={s.privada()}>
          <p className={s.lineaPrivada()}>{lineaPrivada}</p>
        </div>
        <div className={s.cabeceraDentro()}>
          <a href={hrefInicio} aria-label={nombre} className={s.firma()}>
            {conLogotipo ? <img src={logotipo} alt="" className={s.logotipo()} /> : null}
            {logo ? <img src={logo} alt="" className={s.isotipo()} /> : null}
            {conLogotipo ? <span aria-hidden="true" className={s.divisor()} /> : null}
            <span className={s.nombre()}>{nombre}</span>
            {conLogotipo ? <span className={s.producto()}>{producto}</span> : null}
          </a>
        </div>
        <div aria-hidden="true" className={s.franja()}>
          {papeles.map((papel) => (
            <span key={papel()} className={papel()} />
          ))}
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className={s.contenido()}>
        {children}
      </main>
      <footer data-tema="oscuro" className={s.pie()}>
        <div className={s.pieDentro()}>
          {enlacesDelPie.map((e) => (
            <a key={e.href} href={e.href} className={s.enlacePie()}>
              {e.icono}
              {e.texto}
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}
