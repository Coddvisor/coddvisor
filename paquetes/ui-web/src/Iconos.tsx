// Los íconos del catálogo: de línea, con trazo de 2, en el color del texto que
// acompañan (design-taste-frontend). Los trazos son los de Lucide (licencia
// ISC, lucide.dev, versión 1.83.0), copiados aquí para no sumar un paquete. Su licencia
// va completa en LICENCIA-lucide.txt, y cada ícono dice en su comentario cómo se llama
// en Lucide («Lucide: log-in»): una prueba revisa las dos cosas.
// Un ícono acompaña a un texto: es decorativo y no se anuncia. Dentro de un
// botón, el botón le da su tamaño.
import type { ReactNode } from "react";

function Icono({
  nombre,
  clase,
  trazos = [],
  lleno = false,
  children,
}: {
  nombre: string;
  clase?: string | undefined;
  /** Los trazos de Lucide (`path`), uno por texto: escritos así pesan menos en el celular (RF-TAL-27). */
  trazos?: readonly string[];
  /** Relleno del color de su texto, como el corazón y la estrella de las respuestas (R41). */
  lleno?: boolean;
  /** Lo que en Lucide no es un trazo: un círculo, un rectángulo, una línea. */
  children?: ReactNode;
}) {
  return (
    <svg
      data-icono={nombre}
      className={clase}
      viewBox="0 0 24 24"
      fill={lleno ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
      {trazos.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** Lo que llegó y espera respuesta, como los postulantes. Lucide: inbox. */
export function IconoBandeja({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="bandeja"
      clase={clase}
      trazos={[
        "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
      ]}
    >
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
    </Icono>
  );
}

/** Entrar. Lucide: log-in. */
export function IconoEntrar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="entrar" clase={clase} trazos={["M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"]}>
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" x2="3" y1="12" y2="12" />
    </Icono>
  );
}

/** Algo salió mal. Lucide: circle-alert. */
export function IconoAlerta({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="alerta" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </Icono>
  );
}

/** Esperando una respuesta: un reloj de arena quieto, que se entiende sin moverse. Lucide: hourglass. */
export function IconoEspera({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="espera"
      clase={clase}
      trazos={[
        "M5 22h14",
        "M5 2h14",
        "M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22",
        "M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2",
      ]}
    />
  );
}

/** Espera una respuesta. Lucide: clock. */
export function IconoReloj({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="reloj" clase={clase}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </Icono>
  );
}

/** Salió bien. Lucide: circle-check. */
export function IconoCorrecto({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="correcto" clase={clase} trazos={["m9 12 2 2 4-4"]}>
      <circle cx="12" cy="12" r="10" />
    </Icono>
  );
}

/** Un paso ya hecho. Lucide: check. */
export function IconoHecho({ clase }: { clase?: string | undefined }) {
  return <Icono nombre="hecho" clase={clase} trazos={["M20 6 9 17l-5-5"]} />;
}

/** Se cerró. Lucide: circle-x. */
export function IconoCerrado({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="cerrado" clase={clase} trazos={["m15 9-6 6", "m9 9 6 6"]}>
      <circle cx="12" cy="12" r="10" />
    </Icono>
  );
}

/** Un cuidado que conviene tener a la vista: un escudo. Lucide: shield. */
export function IconoEscudo({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="escudo"
      clase={clase}
      trazos={[
        "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      ]}
    />
  );
}

/** Copiar: dos hojas, una sobre otra. Lucide: copy. */
export function IconoCopiar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="copiar"
      clase={clase}
      trazos={["M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"]}
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    </Icono>
  );
}

/** Pasar al modo día. Lucide: sun. */
export function IconoSol({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="sol"
      clase={clase}
      trazos={[
        "M12 2v2",
        "M12 20v2",
        "m4.93 4.93 1.41 1.41",
        "m17.66 17.66 1.41 1.41",
        "M2 12h2",
        "M20 12h2",
        "m6.34 17.66-1.41 1.41",
        "m19.07 4.93-1.41 1.41",
      ]}
    >
      <circle cx="12" cy="12" r="4" />
    </Icono>
  );
}

/** Pasar al modo noche. Lucide: moon. */
export function IconoLuna({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="luna"
      clase={clase}
      trazos={[
        "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",
      ]}
    />
  );
}

/** Detener lo que se mueve. Lucide: pause. */
export function IconoPausa({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="pausa" clase={clase}>
      <rect x="14" y="3" width="5" height="18" rx="1" />
      <rect x="5" y="3" width="5" height="18" rx="1" />
    </Icono>
  );
}

/** Volver a mover lo que se detuvo. Lucide: play. */
export function IconoSeguir({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="seguir"
      clase={clase}
      trazos={[
        "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
      ]}
    />
  );
}

/** Ir a lo que se eligió. Lucide: chevron-right. */
export function IconoIr({ clase }: { clase?: string | undefined }) {
  return <Icono nombre="ir" clase={clase} trazos={["m9 18 6-6-6-6"]} />;
}

/** Una persona, cuando no se sabe su nombre. Lucide: user. */
export function IconoUsuario({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="usuario" clase={clase} trazos={["M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"]}>
      <circle cx="12" cy="7" r="4" />
    </Icono>
  );
}

/** La cuenta y sus ajustes. Lucide: settings. */
export function IconoAjustes({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="ajustes"
      clase={clase}
      trazos={[
        "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
      ]}
    >
      <circle cx="12" cy="12" r="3" />
    </Icono>
  );
}

/** Volver a la página de antes: una flecha, que no se confunde con la de «ir». Lucide: arrow-left. */
export function IconoVolver({ clase }: { clase?: string | undefined }) {
  return <Icono nombre="volver" clase={clase} trazos={["m12 19-7-7 7-7", "M19 12H5"]} />;
}

/** El libro de reclamaciones. Lucide: book-open. */
export function IconoLibro({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="libro"
      clase={clase}
      trazos={[
        "M12 5v16",
        "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z",
      ]}
    />
  );
}

/** Buscar trabajo, los avisos. Lucide: search. */
export function IconoBuscar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="buscar" clase={clase} trazos={["m21 21-4.34-4.34"]}>
      <circle cx="11" cy="11" r="8" />
    </Icono>
  );
}

/** Lo que se envió, las postulaciones. Lucide: send. */
export function IconoEnviar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="enviar"
      clase={clase}
      trazos={[
        "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
        "m21.854 2.147-10.94 10.939",
      ]}
    />
  );
}

/** Un negocio. Lucide: store. */
export function IconoTienda({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="tienda"
      clase={clase}
      trazos={[
        "M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5",
        "M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244",
        "M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05",
      ]}
    />
  );
}

/** El inicio de un lado. Lucide: house. */
export function IconoCasa({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="casa"
      clase={clase}
      trazos={[
        "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
        "M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
      ]}
    />
  );
}

/** Alguien escribió y espera que le contesten. Lucide: message-square. */
export function IconoMensaje({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="mensaje"
      clase={clase}
      trazos={[
        "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",
      ]}
    />
  );
}

/** Lo que publica un negocio, sus avisos. Lucide: briefcase. */
export function IconoMaletin({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="maletin" clase={clase} trazos={["M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"]}>
      <rect width="20" height="14" x="2" y="6" rx="2" />
    </Icono>
  );
}

/** Lo que paga un aviso: un billete. Lucide: banknote. */
export function IconoBillete({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="billete" clase={clase} trazos={["M6 12h.01M18 12h.01"]}>
      <rect width="20" height="12" x="2" y="6" rx="2" />
      <circle cx="12" cy="12" r="2" />
    </Icono>
  );
}

/** Lo que se pide, punto por punto: una lista con sus marcas. Lucide: list-checks. */
export function IconoLista({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="lista"
      clase={clase}
      trazos={["M13 5h8", "M13 12h8", "M13 19h8", "m3 17 2 2 4-4", "m3 7 2 2 4-4"]}
    />
  );
}

/** Un equipo de personas. Lucide: users. */
export function IconoUsuarios({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="usuarios"
      clase={clase}
      trazos={[
        "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
        "M16 3.128a4 4 0 0 1 0 7.744",
        "M22 21v-2a4 4 0 0 0-3-3.87",
      ]}
    >
      <circle cx="9" cy="7" r="4" />
    </Icono>
  );
}

/** Quitar algo de una lista. Lucide: x. */
export function IconoQuitar({ clase }: { clase?: string | undefined }) {
  return <Icono nombre="quitar" clase={clase} trazos={["M18 6 6 18", "m6 6 12 12"]} />;
}

/** Le interesa. Lucide: heart. */
export function IconoCorazon({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="corazon"
      lleno
      clase={clase}
      trazos={[
        "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
      ]}
    />
  );
}

/** Queda para la próxima. Lucide: star. */
export function IconoEstrella({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="estrella"
      lleno
      clase={clase}
      trazos={[
        "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
      ]}
    />
  );
}

/** Ver algo como lo ve otra persona. Lucide: eye. */
export function IconoVer({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="ver"
      clase={clase}
      trazos={[
        "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
        "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
      ]}
    />
  );
}

/** Sumar algo nuevo, como publicar. Lucide: plus. */
export function IconoMas({ clase }: { clase?: string | undefined }) {
  return <Icono nombre="mas" clase={clase} trazos={["M5 12h14", "M12 5v14"]} />;
}

/** Salir de la cuenta. Lucide: log-out. */
export function IconoSalir({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="salir"
      clase={clase}
      trazos={["m16 17 5-5-5-5", "M21 12H9", "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"]}
    />
  );
}

/** Las opciones de una fila. Lucide: ellipsis-vertical. */
export function IconoOpciones({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="opciones" clase={clase}>
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="19" r="1" />
    </Icono>
  );
}

/** Un lugar: el local, el distrito. Lucide: map-pin. */
export function IconoPin({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="pin"
      clase={clase}
      trazos={[
        "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",
      ]}
    >
      <circle cx="12" cy="10" r="3" />
    </Icono>
  );
}

/** Lo que no ve cualquiera. Lucide: lock. */
export function IconoCandado({ clase }: { clase?: string | undefined }) {
  return (
    <Icono nombre="candado" clase={clase} trazos={["M7 11V7a5 5 0 0 1 10 0v4"]}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    </Icono>
  );
}

/** Corregir algo ya escrito. Lucide: pencil. */
export function IconoCorregir({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="corregir"
      clase={clase}
      trazos={[
        "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
        "m15 5 4 4",
      ]}
    />
  );
}

/** Quitar algo que se escribió, como un trabajo del CV. Lucide: trash-2. */
export function IconoBasura({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="basura"
      clase={clase}
      trazos={[
        "M10 11v6",
        "M14 11v6",
        "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
        "M3 6h18",
        "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
      ]}
    />
  );
}

/** Las novedades. Lucide: bell. */
export function IconoCampana({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="campana"
      clase={clase}
      trazos={[
        "M10.268 21a2 2 0 0 0 3.464 0",
        "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326",
      ]}
    />
  );
}

/** Bajar un archivo. Lucide: download. */
export function IconoBajar({ clase }: { clase?: string | undefined }) {
  return (
    <Icono
      nombre="bajar"
      clase={clase}
      trazos={["M12 15V3", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "m7 10 5 5 5-5"]}
    />
  );
}
