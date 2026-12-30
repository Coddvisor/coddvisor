// Cómo está una persona del equipo y cómo va el correo de una invitación (RF-TAL-52): con ícono y texto (EX-18).
import { texto } from "@coddvisor/textos/equipo";
import { Pastilla } from "@coddvisor/ui-web";
import type { Invitacion, Persona } from "./datos.ts";

/** Un correo. Si no entra en su renglón se parte antes de la arroba, no a media palabra; copiarlo no trae nada de más. */
export function Correo({ children: correo }: { readonly children: string }) {
  const arroba = correo.lastIndexOf("@");
  return (
    <>
      {correo.slice(0, arroba)}
      <wbr />
      {correo.slice(arroba)}
    </>
  );
}

export function SuAcceso({ p }: { readonly p: Pick<Persona, "tieneAcceso"> }) {
  return (
    <Pastilla tono={p.tieneAcceso ? "correcto" : "cerrado"}>
      {texto(
        p.tieneAcceso
          ? "talento.integrantes.situacion.activa"
          : "talento.equipo_de_coddvisor.sin_acceso",
      )}
    </Pastilla>
  );
}

/**
 * Si el correo de esta invitación no salió: el servicio está apagado, se rindió, o ya se intentó y espera otra vuelta.
 * El enlace sirve igual, y se manda por otro lado.
 */
export const noSalio = (
  i: Pick<Invitacion, "correoSituacion" | "correoIntentos">,
  encendido: boolean,
): boolean =>
  i.correoSituacion !== "enviado" &&
  (!encendido || i.correoSituacion === "fallido" || (i.correoIntentos ?? 0) > 0);

export function ComoVaElCorreo({
  i,
  encendido,
}: {
  readonly i: Invitacion;
  readonly encendido: boolean;
}) {
  if (i.correoSituacion === "enviado")
    return (
      <Pastilla tono="correcto">{texto("talento.equipo_de_coddvisor.correo.enviado")}</Pastilla>
    );
  return noSalio(i, encendido) ? (
    <Pastilla tono="aviso">{texto("talento.equipo_de_coddvisor.correo.no_salio")}</Pastilla>
  ) : (
    <Pastilla>{texto("talento.equipo_de_coddvisor.correo.en_camino")}</Pastilla>
  );
}
