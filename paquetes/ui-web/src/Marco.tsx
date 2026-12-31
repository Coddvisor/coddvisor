// El marco de cada página (RF-TAL-19): arriba, la cabecera oscura, que abre con la línea fija que dice que
// es un servicio privado y sigue con la firma, el nombre completo del producto; bajo ella, la franja de
// la marca; en medio, la página, que pone su propio ancho (Pagina); y abajo, el pie oscuro con los
// enlaces que la ley pide a la vista, como el libro de reclamaciones. Los textos llegan del catálogo: el
// marco no escribe ninguno, ni conoce palabras de un producto. La cabecera y el pie van de lado a lado de la
// pantalla, y la página, centrada (EX-33, R59).
//
// El menú (EX-26): el del lado donde está la persona, que le llega ya armado, con sus pestañas y la que va
// marcada. En la computadora va en la cabecera; en el teléfono, en la barra de abajo, donde siempre hay
// una pestaña marcada y solo una: la de la página o, si la página no tiene la suya, la última, que es la
// cuenta (o la acción, para quien no entró). Si con la letra grande sus nombres no caben («Mis
// postulaciones»), la barra lo dice y la receta deja a la vista solo el de la marcada. A la derecha de la
// cabecera, la campana (RF-TAL-63), que en su página lleva ella la marca; la acción, secundaria (EX-10), y la cuenta, con sus iniciales, que abre su menú. El panel de ese
// menú va justo después de la cabecera, no dentro: así es claro en la página clara (RF-TAL-59).
import { boton, marco } from "@coddvisor/ui-recetas";
import type { ReactNode } from "react";
import { IconoCampana } from "./Iconos.tsx";
import { Iniciales } from "./Iniciales.tsx";
import { ProveedorDeMensajes } from "./MensajePasajero.tsx";
import { BotonDelMenu, type ElementoDelMenu, Menu, PanelDelMenu, useMenu } from "./Menu.tsx";
import { EnlaceDeLaPagina, NavegacionDelCatalogo, type Navegar } from "./navegacion.tsx";
import { Papeles } from "./Papeles.tsx";

export interface EnlaceDelPie {
  readonly texto: string;
  readonly href: string;
  /** Su ícono, decorativo, como el del libro de reclamaciones. */
  readonly icono?: ReactNode;
}

/** Un enlace del pie del Marco: va subrayado, con su ícono o sin él (EX-18, R59). */
export interface EnlaceDelPieDelMarco extends EnlaceDelPie {
  /** Es otra página de esta misma web: cambia sin volver a cargarla, y lo que se estaba escribiendo sigue ahí. */
  readonly deLaMismaWeb?: boolean | undefined;
}

/** Una pestaña del menú del lado. */
export interface PestanaDelMarco {
  readonly texto: string;
  readonly href: string;
  /** El ícono de la barra de abajo. */
  readonly icono?: ReactNode;
  /** La de la página donde está la persona; una sola. */
  readonly marcada?: boolean | undefined;
  /** No va en la barra de abajo: en el celular es una fila del menú de la cuenta, y su página marca esa. */
  readonly soloEnLaComputadora?: boolean | undefined;
}

/** La acción de la cabecera, secundaria: «Publicar» o «Entrar». */
export interface AccionDelMarco {
  readonly texto: string;
  readonly href: string;
  readonly icono?: ReactNode;
}

/** La campana de la cabecera: lleva a lo nuevo y dice cuánto hay. */
export interface CampanaDelMarco {
  readonly href: string;
  /** Su nombre entero, con la cantidad si la hay: «Novedades, 2 pendientes». */
  readonly etiqueta: string;
  /** Lo que se ve en la cifra: «2», «9+». Si falta, la campana va sola. */
  readonly cifra?: string | undefined;
  /** Si la persona está en esa página: en el teléfono, la barra de abajo no marca nada. */
  readonly marcada?: boolean | undefined;
}

/** La cuenta de quien entró: sus iniciales en la cabecera y la última pestaña del teléfono. */
export interface CuentaDelMarco {
  /** El nombre de la persona: sus iniciales y el título de su menú. */
  readonly nombre: string;
  /** El nombre del botón de la cabecera, para quien no lo ve: «Su cuenta». */
  readonly etiqueta: string;
  /** El nombre de su pestaña en el teléfono: «Cuenta». */
  readonly pestana: string;
  readonly icono?: ReactNode;
  readonly grupos: readonly (readonly ElementoDelMenu[])[];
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
  /** Lo que mide el archivo del logotipo: con eso guarda su sitio mientras llega, y el menú no se corre. */
  readonly medidasDelLogotipo?: { readonly width: number; readonly height: number } | undefined;
  readonly hrefInicio: string;
  /** Qué es el producto y de quién es parte, en una frase, al comienzo del pie. */
  readonly fraseDelPie?: ReactNode;
  readonly enlacesDelPie: readonly EnlaceDelPieDelMarco[];
  /** El nombre del menú para quien no lo ve: «Menú». */
  readonly nombreDelMenu?: string | undefined;
  /** El menú del lado donde está la persona. */
  readonly pestanas?: readonly PestanaDelMarco[] | undefined;
  /** Quién mira: si cambia, el mensaje pasajero que estaba a la vista se va. */
  readonly mensajesDe?: string | undefined;
  readonly campana?: CampanaDelMarco | undefined;
  readonly accion?: AccionDelMarco | undefined;
  readonly cuenta?: CuentaDelMarco | undefined;
  /**
   * Cuántos sitios guarda la barra de abajo, al final, para lo que todavía no se sabe (si la persona entró o
   * no). Van vacíos y quien usa lector de pantalla no los oye: al llegar lo suyo, nada cambia de lugar.
   */
  readonly porLlegar?: number | undefined;
  /** La página ya se ve y todavía le falta lo que empuja el pie: no se muestra hasta saber dónde va, y no salta. */
  readonly pieEnCamino?: boolean | undefined;
  /**
   * La firma y los enlaces del pie se abren en otra pestaña: para una página que guarda lo escrito solo en su
   * memoria, donde salir en la misma lo borraría (el CV a toques, RF-TAL-29). Tampoco dicen de qué paso vienen.
   */
  readonly salidasAparte?: boolean | undefined;
  /** Cambia de página sin volver a cargar la web; sin esto, los enlaces cargan la página entera. */
  readonly alNavegar?: Navegar | undefined;
  readonly children: ReactNode;
}

/**
 * Las letras que caben en la barra de abajo en el teléfono más angosto (320 px) con la letra al doble. De cada
 * nombre cuenta su palabra más larga, que es lo menos que mide su pestaña: el resto baja a otra línea.
 */
const LETRAS_QUE_CABEN = 21;
const palabraMasLarga = (nombre: string) => Math.max(...nombre.split(" ").map((p) => p.length));

export function Marco({
  nombre,
  producto,
  lineaPrivada,
  textoSaltar,
  logo,
  logotipo,
  medidasDelLogotipo,
  hrefInicio,
  fraseDelPie,
  enlacesDelPie,
  nombreDelMenu,
  pestanas = [],
  campana,
  accion,
  cuenta,
  porLlegar = 0,
  pieEnCamino = false,
  salidasAparte,
  alNavegar,
  mensajesDe,
  children,
}: PropsDelMarco) {
  const deLaCuenta = useMenu({ separado: true });
  const conLogotipo = Boolean(logotipo && producto);
  const conBarra = pestanas.length > 0 || cuenta !== undefined || accion !== undefined;
  const s = marco({ conLogotipo, conBarra, pieEnCamino });
  // Una sola marcada: la de la página; en el teléfono, si no hay, la campana o la última.
  const marcada = pestanas.findIndex((p) => p.marcada);
  // La barra lleva sus propias pestañas, y su marca se busca entre ellas.
  const deLaBarra = pestanas.filter((p) => !p.soloEnLaComputadora);
  const marcadaEnLaBarra = deLaBarra.findIndex((p) => p.marcada);
  const ultimaMarcada = marcadaEnLaBarra === -1 && !campana?.marcada;
  const enLaBarra = [...deLaBarra.map((p) => p.texto), cuenta?.pestana ?? accion?.texto ?? ""];
  const letras = enLaBarra.reduce((suma, n) => suma + palabraMasLarga(n), 0);
  const salida = salidasAparte ? { target: "_blank", rel: "noreferrer" } : undefined;
  return (
    <NavegacionDelCatalogo.Provider value={alNavegar}>
      <ProveedorDeMensajes de={mensajesDe}>
        <div data-marco="" className={s.raiz()}>
          <a href="#contenido" className={s.saltar()}>
            {textoSaltar}
          </a>
          <header data-tema="oscuro" className={s.cabecera()}>
            <div className={s.privada()}>
              <p className={s.lineaPrivada()}>{lineaPrivada}</p>
            </div>
            <div className={s.cabeceraDentro()}>
              <EnlaceDeLaPagina
                {...salida}
                href={hrefInicio}
                aria-label={nombre}
                className={s.firma()}
              >
                {conLogotipo ? (
                  <img src={logotipo} {...medidasDelLogotipo} alt="" className={s.logotipo()} />
                ) : null}
                {logo ? <img src={logo} alt="" className={s.isotipo()} /> : null}
                {conLogotipo ? <span aria-hidden="true" className={s.divisor()} /> : null}
                <span className={s.nombre()}>{nombre}</span>
                {conLogotipo ? <span className={s.producto()}>{producto}</span> : null}
              </EnlaceDeLaPagina>
              {pestanas.length > 0 ? (
                <nav aria-label={nombreDelMenu} className={s.menu()}>
                  {pestanas.map((p, i) => (
                    <EnlaceDeLaPagina
                      key={p.href}
                      href={p.href}
                      aria-current={i === marcada ? "page" : undefined}
                      className={s.enlaceDelMenu()}
                    >
                      {p.texto}
                    </EnlaceDeLaPagina>
                  ))}
                </nav>
              ) : null}
              {campana || accion || cuenta ? (
                <div className={s.fin()}>
                  {campana ? (
                    <EnlaceDeLaPagina
                      href={campana.href}
                      aria-label={campana.etiqueta}
                      aria-current={campana.marcada ? "page" : undefined}
                      className={s.campana()}
                    >
                      <IconoCampana />
                      {campana.cifra ? (
                        <span aria-hidden="true" className={s.cifraDeLaCampana()}>
                          {campana.cifra}
                        </span>
                      ) : null}
                    </EnlaceDeLaPagina>
                  ) : null}
                  {accion ? (
                    <EnlaceDeLaPagina
                      href={accion.href}
                      className={boton({ intent: "secundario", class: s.accion() })}
                    >
                      {accion.icono}
                      <span className={s.textoDeLaAccion()}>{accion.texto}</span>
                    </EnlaceDeLaPagina>
                  ) : null}
                  {cuenta ? (
                    <BotonDelMenu
                      control={deLaCuenta}
                      etiqueta={cuenta.etiqueta}
                      boton={<Iniciales nombre={cuenta.nombre} />}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
            <div aria-hidden="true" className={s.franja()}>
              <Papeles />
            </div>
          </header>
          {cuenta ? (
            <PanelDelMenu
              control={deLaCuenta}
              region={cuenta.etiqueta}
              titulo={cuenta.nombre}
              grupos={cuenta.grupos}
            />
          ) : null}
          <main id="contenido" tabIndex={-1} className={s.contenido()}>
            {children}
          </main>
          <footer data-tema="oscuro" className={s.pie()}>
            <div className={s.pieDentro()}>
              {fraseDelPie ? <p className={s.frase()}>{fraseDelPie}</p> : null}
              <ul className={s.enlacesDelPie()}>
                {enlacesDelPie.map((e) => {
                  const ElEnlace = e.deLaMismaWeb ? EnlaceDeLaPagina : "a";
                  return (
                    <li key={e.href}>
                      <ElEnlace {...salida} href={e.href} className={s.enlaceDelPie()}>
                        {e.icono}
                        {e.texto}
                      </ElEnlace>
                    </li>
                  );
                })}
              </ul>
            </div>
          </footer>
          {conBarra ? (
            <nav
              aria-label={nombreDelMenu}
              data-barra-de-abajo=""
              data-cuatro={enLaBarra.length > 3 ? "" : undefined}
              data-nombres-largos={letras > LETRAS_QUE_CABEN ? "" : undefined}
              className={s.barra()}
            >
              {deLaBarra.map((p, i) => (
                <EnlaceDeLaPagina
                  key={p.href}
                  href={p.href}
                  aria-current={i === marcadaEnLaBarra ? "page" : undefined}
                  className={s.pestana()}
                >
                  {p.icono}
                  <span>{p.texto}</span>
                </EnlaceDeLaPagina>
              ))}
              {cuenta ? (
                <Menu
                  forma="pestana"
                  marcado={ultimaMarcada}
                  titulo={cuenta.nombre}
                  boton={
                    <>
                      {cuenta.icono}
                      <span>{cuenta.pestana}</span>
                    </>
                  }
                  grupos={cuenta.grupos}
                />
              ) : accion ? (
                <EnlaceDeLaPagina
                  href={accion.href}
                  aria-current={ultimaMarcada ? "page" : undefined}
                  className={s.pestana()}
                >
                  {accion.icono}
                  <span>{accion.texto}</span>
                </EnlaceDeLaPagina>
              ) : null}
              {Array.from({ length: porLlegar }, (_, i) => (
                <span key={i} aria-hidden="true" className={s.porLlegar()} />
              ))}
            </nav>
          ) : null}
        </div>
      </ProveedorDeMensajes>
    </NavegacionDelCatalogo.Provider>
  );
}
