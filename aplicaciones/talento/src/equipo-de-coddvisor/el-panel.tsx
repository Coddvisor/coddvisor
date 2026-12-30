// El panel de «Equipo de Coddvisor» (RF-TAL-52, EX-08): uno solo, que cambia por dentro. Invitar (los datos, la revisión y
// el enlace, una vez), una invitación que espera, y una persona (su nombre, su rol y su acceso). Ningún paso lleva ámbar, y
// el botón que envía va al pie, a la vista. Quien decide es la base: aquí se ofrece lo que se puede y se dice cómo quedó.
import { texto } from "@coddvisor/textos/equipo";
import { Boton, PanelLateral } from "@coddvisor/ui-web";
import { useId, useState } from "react";
import type { DeLaPantalla, DelPaso } from "./comun.tsx";
import { LaInvitacionLista, LaRevision, LosDatos, YaEsta } from "./invitar.tsx";
import { claveDelPaso, type Panel } from "./pasos.ts";
import { EnviarOtraVez, UnaInvitacion } from "./una-invitacion.tsx";
import { DevolverElAcceso, SuNombre, SuRol, UnaPersona } from "./una-persona.tsx";

/** El título de cada paso. Los de una persona o una invitación llevan su nombre. */
function tituloDe(p: Panel): string {
  switch (p.ve) {
    case "datos":
      return texto("talento.integrantes.invitar");
    case "ya_esta":
      return p.titulo;
    case "revision":
      return texto("talento.equipo_de_coddvisor.revise");
    case "lista":
      return texto("talento.equipo_de_coddvisor.lista");
    case "invitacion":
      return p.invitacion.nombre;
    case "reenviar":
      return texto("talento.equipo_de_coddvisor.enviar_otra_vez");
    case "persona":
      return p.persona.nombre;
    // Lo que da un acceso dice a quién: en el teléfono, el panel tapa la lista.
    case "rol":
      return texto("talento.equipo_de_coddvisor.rol_de", { nombre: p.persona.nombre });
    case "nombre":
      return p.persona.esUnoMismo
        ? texto("talento.equipo_de_coddvisor.corregir_mi_nombre")
        : texto("talento.equipo_de_coddvisor.corregir_nombre_de", { nombre: p.persona.nombre });
    case "devolver":
      return texto("talento.equipo_de_coddvisor.devolver_a", { nombre: p.persona.nombre });
  }
}

/** El botón que envía el paso, al pie; los demás no envían nada. */
const ENVIA: Readonly<Partial<Record<Panel["ve"], string>>> = {
  datos: "talento.equipo_de_coddvisor.revisar",
  revision: "talento.equipo_de_coddvisor.enviar",
  reenviar: "talento.equipo_de_coddvisor.enviar_otra_vez",
  rol: "talento.integrantes.guardar_rol",
  nombre: "talento.equipo_de_coddvisor.guardar_nombre",
  devolver: "talento.integrantes.reactivar",
};

function ElPaso({ panel, ...p }: DelPaso & { panel: Panel }) {
  switch (panel.ve) {
    case "datos":
      return <LosDatos {...p} />;
    case "ya_esta":
      return <YaEsta {...p} panel={panel} />;
    case "revision":
      return <LaRevision {...p} />;
    case "lista":
      return <LaInvitacionLista {...p} panel={panel} />;
    case "invitacion":
      return <UnaInvitacion {...p} panel={panel} />;
    case "reenviar":
      return <EnviarOtraVez {...p} panel={panel} />;
    case "persona":
      return <UnaPersona {...p} panel={panel} />;
    case "rol":
      return <SuRol {...p} panel={panel} />;
    case "nombre":
      return <SuNombre {...p} panel={panel} />;
    case "devolver":
      return <DevolverElAcceso {...p} panel={panel} />;
  }
}

export function ElPanel({
  panel,
  alCerrar,
  ...pantalla
}: DeLaPantalla & { readonly panel: Panel; readonly alCerrar: () => void }) {
  const formulario = useId();
  const [ocupado, setOcupado] = useState(false);
  const paso = claveDelPaso(panel);
  const envia = ENVIA[panel.ve];
  return (
    <PanelLateral
      abierto
      paso={paso}
      titulo={tituloDe(panel)}
      cerrar={texto("talento.integrantes.cerrar")}
      alCerrar={alCerrar}
      ocupado={ocupado}
      pie={
        envia ? (
          <Boton
            type="submit"
            form={formulario}
            intent="secundario"
            ancho="completo"
            cargando={ocupado}
          >
            {texto(envia)}
          </Boton>
        ) : null
      }
    >
      <ElPaso
        key={paso}
        {...pantalla}
        panel={panel}
        formulario={formulario}
        alOcupar={setOcupado}
      />
    </PanelLateral>
  );
}
