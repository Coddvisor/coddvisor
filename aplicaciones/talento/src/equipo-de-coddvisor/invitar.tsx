// Invitar a alguien al equipo de Coddvisor (RF-TAL-52, EX-04): los datos, la revisión con un código de la app y el enlace,
// una sola vez. A quien ya está se lo dice y ofrece lo que toca: enviarla otra vez, cambiar su rol o devolverle el acceso.
import type { InvitacionAlEquipoHecha } from "@coddvisor/identidad/contratos";
import {
  correoCompleto,
  LARGO_DEL_CORREO,
  LARGO_DEL_NOMBRE,
} from "@coddvisor/identidad/contratos/valores";
import { texto } from "@coddvisor/textos/equipo";
import {
  AvisoFijo,
  Boton,
  CampoDeTexto,
  CopiarEnlace,
  Eleccion,
  Formulario,
  IconoMas,
  ListaDeDatos,
  Parrafo,
} from "@coddvisor/ui-web";
import { type FormEvent, useState } from "react";
import { operar } from "../cliente.ts";
import type { Fallo } from "../fallo.ts";
import { momento } from "../formato.ts";
import { type DelPaso, loMaloDelNombre, paraQuien, siSePerdioElPaso, Volver } from "./comun.tsx";
import { ConCodigo } from "./con-codigo.tsx";
import { buscarPorCorreo, RUTA } from "./datos.ts";
import { type Panel, yaEsDelEquipo, yaInvitada } from "./pasos.ts";
import { nombreDelRol, opcionesDeRol } from "./roles.ts";

/** Quien ya está: lo dice el servidor si la pantalla todavía no la había cargado. */
const YA_ESTA: ReadonlySet<string> = new Set([
  "identidad.errores.ya_es_del_equipo",
  "identidad.errores.equipo_con_invitacion_pendiente",
  "identidad.errores.estuvo_en_el_equipo",
]);

const enlaceDeWhatsApp = (enlace: string) =>
  texto("talento.integrantes.whatsapp_direccion", {
    texto: encodeURIComponent(texto("talento.equipo_de_coddvisor.whatsapp_texto", { enlace })),
  });

export function LosDatos({ formulario, listas, borrador, alEscribir, ir }: DelPaso) {
  const [faltan, setFaltan] = useState<{ nombre?: string; correo?: string }>({});
  const roles = listas.personas.rolesQueSeDan;

  function revisar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nombre = borrador.nombre.trim();
    const correo = correoCompleto(borrador.correo);
    const falta = {
      ...(loMaloDelNombre(nombre) ? { nombre: loMaloDelNombre(nombre) ?? "" } : {}),
      ...(correo === null ? { correo: texto("talento.integrantes.correo_falta") } : {}),
    };
    setFaltan(falta);
    if (correo === null || falta.nombre) return;
    alEscribir({ ...borrador, nombre, correo });
    // Si ya está, se dice antes de pedir el código, con lo que la pantalla ya cargó.
    const invitacion = listas.invitaciones.filas.find((i) => i.correo === correo);
    const persona = listas.personas.filas.find((p) => p.correo === correo);
    if (invitacion) return ir(yaInvitada(invitacion, roles));
    if (persona) return ir(yaEsDelEquipo(persona, roles));
    ir({ ve: "revision" });
  }

  return (
    <Formulario id={formulario} onSubmit={revisar}>
      <CampoDeTexto
        name="nombre"
        etiqueta={texto("talento.equipo_de_coddvisor.nombre")}
        ayuda={texto("talento.equipo_de_coddvisor.nombre_ayuda")}
        error={faltan.nombre}
        autoComplete="off"
        maxLength={LARGO_DEL_NOMBRE}
        value={borrador.nombre}
        onChange={(e) => alEscribir({ ...borrador, nombre: e.target.value })}
      />
      <CampoDeTexto
        name="correo"
        type="email"
        etiqueta={texto("talento.equipo_de_coddvisor.correo_de_google")}
        ayuda={texto("talento.equipo_de_coddvisor.correo_ayuda")}
        error={faltan.correo}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={LARGO_DEL_CORREO}
        value={borrador.correo}
        onChange={(e) => alEscribir({ ...borrador, correo: e.target.value })}
      />
      <Eleccion
        name="rol"
        leyenda={texto("talento.integrantes.rol")}
        opciones={opcionesDeRol(roles)}
        elegida={borrador.rol}
        alElegir={(rol) => alEscribir({ ...borrador, rol })}
      />
    </Formulario>
  );
}

export function YaEsta({
  panel: { dice, ademas, sigue },
  sumaGente,
  ir,
}: DelPaso & { panel: Extract<Panel, { ve: "ya_esta" }> }) {
  return (
    <>
      <Volver alTocar={() => ir({ ve: "datos" })}>
        {texto("talento.equipo_de_coddvisor.corregir")}
      </Volver>
      <AvisoFijo tono="aviso">
        <Parrafo>{dice}</Parrafo>
        {ademas ? <Parrafo>{ademas}</Parrafo> : null}
      </AvisoFijo>
      {sigue && sumaGente ? (
        <Boton intent="secundario" ancho="completo" onClick={() => ir(sigue.panel)}>
          {sigue.boton}
        </Boton>
      ) : null}
    </>
  );
}

export function LaRevision(p: DelPaso) {
  const { formulario, alOcupar, listas, borrador, alResolver, ir, releer } = p;
  const roles = listas.personas.rolesQueSeDan;
  const saleUnCorreo = listas.invitaciones.correoEncendido;

  async function invitar(codigo: string): Promise<Fallo | null> {
    const r = await operar<InvitacionAlEquipoHecha>(
      "equipo:invitar",
      `${RUTA}/invitaciones`,
      // Con su número, tocar otra vez sin respuesta no crea otra: el servidor devuelve la misma.
      { cuerpo: { ...borrador }, aparte: { codigo } },
    );
    if (r.ok) {
      ir({ ve: "lista", hecha: r.datos, para: borrador });
      alResolver(borrador.correo);
      // Sin esperar las listas: el enlace ya está, y el panel se puede cerrar.
      void releer();
      return null;
    }
    if (YA_ESTA.has(r.clave)) {
      const [invitacion, persona] = await Promise.all([
        buscarPorCorreo("invitaciones", borrador.correo),
        buscarPorCorreo("personas", borrador.correo),
      ]);
      await releer();
      ir(
        invitacion
          ? yaInvitada(invitacion, roles)
          : persona
            ? yaEsDelEquipo(persona, roles)
            : {
                ve: "ya_esta",
                titulo: texto("talento.equipo_de_coddvisor.es_del_equipo"),
                dice: texto(r.clave),
              },
      );
      return null;
    }
    return siSePerdioElPaso(r, releer);
  }

  return (
    <>
      <Volver alTocar={() => ir({ ve: "datos" })}>
        {texto("talento.equipo_de_coddvisor.corregir")}
      </Volver>
      <ConCodigo id={formulario} alOcupar={alOcupar} alDar={invitar}>
        <ListaDeDatos
          datos={[
            paraQuien(borrador.correo, saleUnCorreo),
            { etiqueta: texto("talento.equipo_de_coddvisor.nombre"), valor: borrador.nombre },
            {
              etiqueta: texto("talento.equipo_de_coddvisor.rol"),
              valor: nombreDelRol(borrador.rol, roles),
            },
          ]}
        />
        <AvisoFijo>{texto("talento.equipo_de_coddvisor.solo_con_google")}</AvisoFijo>
        {saleUnCorreo ? null : (
          <AvisoFijo tono="aviso">{texto("talento.equipo_de_coddvisor.hoy_sin_correo")}</AvisoFijo>
        )}
      </ConCodigo>
    </>
  );
}

export function LaInvitacionLista({
  panel: { hecha, para },
  listas,
  ir,
}: DelPaso & { panel: Extract<Panel, { ve: "lista" }> }) {
  return (
    <>
      {hecha.enlace ? (
        <>
          <AvisoFijo tono={hecha.correoEncendido ? "correcto" : "aviso"}>
            {hecha.correoEncendido
              ? texto("talento.equipo_de_coddvisor.correo_en_camino", { correo: para.correo })
              : texto("talento.equipo_de_coddvisor.correo_no_salio")}
          </AvisoFijo>
          <CopiarEnlace
            etiqueta={texto("talento.integrantes.enlace")}
            enlace={hecha.enlace}
            copiar={texto("talento.integrantes.copiar")}
            copiado={texto("talento.integrantes.copiado")}
            noSePudo={texto("talento.integrantes.no_se_pudo_copiar")}
            compartir={{
              texto: texto("talento.integrantes.whatsapp"),
              href: enlaceDeWhatsApp(hecha.enlace),
            }}
          />
          <Parrafo>{texto("talento.equipo_de_coddvisor.una_sola_vez")}</Parrafo>
        </>
      ) : (
        <AvisoFijo tono="aviso">
          {texto("talento.equipo_de_coddvisor.enlace_ya_no_se_ve")}
        </AvisoFijo>
      )}
      <ListaDeDatos
        datos={[
          { etiqueta: texto("talento.equipo_de_coddvisor.para"), valor: para.nombre },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.rol"),
            valor: nombreDelRol(para.rol, listas.personas.rolesQueSeDan),
          },
          {
            etiqueta: texto("talento.equipo_de_coddvisor.vale_hasta"),
            valor: texto("talento.equipo_de_coddvisor.vale_hasta_una_vez", {
              cuando: momento(hecha.venceEn),
            }),
          },
        ]}
      />
      <Boton intent="discreto" icono={<IconoMas />} onClick={() => ir({ ve: "datos" })}>
        {texto("talento.integrantes.otra_invitacion")}
      </Boton>
    </>
  );
}
