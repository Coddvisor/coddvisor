// La ficha de una persona (RF-TAL-53, RF-TAL-10): una sola, para «Así le ven los negocios», para lo que lee el
// negocio y para «Lo que envió». Con el mismo orden y las mismas palabras, así la persona sabe qué se lee de
// ella. Sale solo de la copia: nunca trae el correo, el celular ni la fecha de nacimiento, no compara nada con
// el aviso ni puntúa (RF-TAL-21). Lo que no se llenó no se menciona: una raya la señalaría como incompleta.
import type { Catalogos, Copia } from "@coddvisor/empleo/contratos";
import { IDIOMA, texto } from "@coddvisor/textos";
import { ConIniciales, Etiquetas, ListaDeDatos, Parrafo, Titulo } from "@coddvisor/ui-web";
import type { ReactNode } from "react";
import { nombre } from "../catalogos.ts";

/** Dentro de una frase, el nombre de una opción empieza con minúscula. */
const enFrase = (t: string) => t.charAt(0).toLocaleLowerCase(IDIOMA) + t.slice(1);
/** En una línea: «Mañanas, madrugadas». */
const seguidos = (l: readonly string[] | undefined) =>
  l && l.length > 0 ? l.map((t, i) => (i > 0 ? enFrase(t) : t)).join(", ") : null;
const renglones = (l: readonly string[] | undefined) => (l && l.length > 0 ? l.join("\n") : null);

/** Quién es: sus iniciales, su nombre, dónde vive, sus estudios y su experiencia. */
export function QuienEs({
  copia,
  comoTitulo = false,
  children,
}: {
  readonly copia: Copia;
  /** Si el nombre es el título de lo que sigue, como en la ficha del negocio. */
  readonly comoTitulo?: boolean;
  readonly children?: ReactNode;
}) {
  const lineas = [
    copia.distrito,
    copia.estudios,
    // «Sin experiencia» ya se entiende solo. La copia guarda el nombre de la opción, no su código.
    copia.aniosDeExperiencia && copia.aniosDeExperiencia !== texto("talento.copia.sin_experiencia")
      ? texto("talento.copia.anios", { tiempo: enFrase(copia.aniosDeExperiencia) })
      : copia.aniosDeExperiencia,
  ].filter((l): l is string => Boolean(l));
  return (
    <ConIniciales nombre={copia.nombre ?? ""} tamano="grande">
      {copia.nombre && comoTitulo ? <Titulo nivel={2}>{copia.nombre}</Titulo> : null}
      {copia.nombre && !comoTitulo ? <Parrafo tono="destacado">{copia.nombre}</Parrafo> : null}
      {lineas.length > 0 ? (
        <Parrafo tono="suave">{lineas.map((l) => `${l}.`).join(" ")}</Parrafo>
      ) : null}
      {children}
    </ConIniciales>
  );
}

/** Lo demás que cuenta: los trabajos que busca, cuándo y dónde puede, y lo que sabe hacer. */
export function LoQueCuenta({
  copia,
  cat,
  enviada,
}: {
  readonly copia: Copia;
  readonly cat: Catalogos;
  /** Si es lo que se envió: la copia no cambia y el tiempo pasa, así que «ya» fue ese día. */
  readonly enviada: boolean;
}) {
  const oficio = (o: string) => nombre(cat.oficios, o);
  const datos = [
    {
      etiqueta: texto("talento.copia.empezar_ya"),
      valor: copia.puedeEmpezarYa
        ? texto(enviada ? "talento.copia.podia_empezar_ya" : "talento.copia.puede_empezar_ya")
        : null,
    },
    { etiqueta: texto("talento.copia.horarios"), valor: seguidos(copia.horarios) },
    { etiqueta: texto("talento.copia.jornadas"), valor: seguidos(copia.jornadas) },
    { etiqueta: texto("talento.copia.puede_ir"), valor: renglones(copia.distritosDondePuede) },
    {
      etiqueta: texto("talento.copia.donde_trabajo"),
      valor: renglones(
        copia.trabajosAnteriores?.map((t) =>
          texto("talento.copia.trabajo", {
            oficio: oficio(t.oficio),
            negocio: enFrase(t.negocio),
            tiempo: enFrase(t.tiempo),
          }),
        ),
      ),
    },
    { etiqueta: texto("talento.copia.escribio"), valor: copia.experiencia },
    { etiqueta: texto("talento.copia.sabe_hacer"), valor: renglones(copia.sabeHacer) },
    { etiqueta: texto("talento.copia.presentacion"), valor: copia.presentacion },
  ].filter((d) => Boolean(d.valor));
  return (
    <>
      {copia.oficios.length > 0 ? (
        <Etiquetas
          nombre={texto("talento.copia.oficios")}
          etiquetas={copia.oficios.map((o) => ({ valor: o, texto: oficio(o) }))}
        />
      ) : null}
      {datos.length > 0 ? <ListaDeDatos datos={datos} conLineas /> : null}
    </>
  );
}

export function FichaDeLaPersona(props: {
  readonly copia: Copia;
  readonly cat: Catalogos;
  readonly enviada: boolean;
}) {
  return (
    <>
      <QuienEs copia={props.copia} />
      <LoQueCuenta {...props} />
    </>
  );
}
