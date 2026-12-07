// El marco de cada página: arriba el nombre completo y la línea fija que dice
// que es un servicio privado, en medio el contenido y abajo los enlaces que la
// ley pide a la vista, como el libro de reclamaciones (RF-TAL-19). Los textos
// llegan del catálogo: el marco no escribe ninguno.
import { marco } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";

export interface EnlaceDelPie {
  readonly texto: string;
  readonly href: string;
}

export interface PropsDelMarco {
  /** El nombre completo del producto, siempre entero. */
  readonly nombre: string;
  /** La línea fija bajo el nombre. */
  readonly lineaPrivada: string;
  /** El texto del enlace que salta al contenido, para quien usa el teclado. */
  readonly textoSaltar: string;
  /** El logo, decorativo: el nombre ya lo dice. */
  readonly logo?: string | undefined;
  /** El logo para el modo oscuro, si es otro archivo. */
  readonly logoOscuro?: string | undefined;
  readonly hrefInicio: string;
  readonly enlacesDelPie: readonly EnlaceDelPie[];
  readonly children: ReactNode;
}

export function Marco({
  nombre,
  lineaPrivada,
  textoSaltar,
  logo,
  logoOscuro,
  hrefInicio,
  enlacesDelPie,
  children,
}: PropsDelMarco) {
  const s = marco();
  return (
    <div className={s.raiz()}>
      <a href="#contenido" className={s.saltar()}>
        {textoSaltar}
      </a>
      <header className={s.cabecera()}>
        <div className={s.cabeceraDentro()}>
          <a href={hrefInicio} className={s.marca()}>
            {logo && logoOscuro ? (
              <>
                <img src={logo} alt="" className={s.logoClaro()} />
                <img src={logoOscuro} alt="" className={s.logoOscuro()} />
              </>
            ) : logo ? (
              <img src={logo} alt="" className={s.logo()} />
            ) : null}
            {nombre}
          </a>
          <p className={s.lineaPrivada()}>{lineaPrivada}</p>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className={s.contenido()}>
        {children}
      </main>
      <footer className={s.pie()}>
        <div className={s.pieDentro()}>
          {enlacesDelPie.map((e) => (
            <a key={e.href} href={e.href} className={s.enlacePie()}>
              {e.texto}
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}
