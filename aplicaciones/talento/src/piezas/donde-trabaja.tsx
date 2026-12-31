// «Dónde trabaja», en Mi cuenta (RF-TAL-60, RF-TAL-18): el negocio ajeno donde la persona es
// parte del equipo, también si le suspendieron el acceso, y «Dejar este negocio». Pregunta antes,
// porque para volver hace falta otra invitación. La dueña principal no tiene esta fila: su
// negocio no puede quedar sin nadie.
import type { MisNegocios } from "@coddvisor/identidad/contratos";
import { existe } from "@coddvisor/textos";
import { texto } from "@coddvisor/textos/cuenta";
import { Anuncio, Boton, Confirmacion, ListaDeFilas, Parrafo, Tarjeta } from "@coddvisor/ui-web";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { olvidarBorradoresDeAvisos } from "../borradores-de-avisos.ts";
import { olvidarOperacion, operar } from "../cliente.ts";
import { lista } from "../formato.ts";

export type Lugar = MisNegocios["negocios"][number];

export function DondeTrabaja({
  cuenta,
  lugares,
  /** Si ya rige que cada cuenta sea de un solo lado: dejar el último la devuelve a buscar trabajo. */
  unaCuentaPorLado,
}: {
  readonly cuenta: string;
  readonly lugares: readonly Lugar[];
  readonly unaCuentaPorLado: boolean;
}) {
  const router = useRouter();
  const [elegido, setElegido] = useState<Lugar | null>(null);
  const [preguntando, setPreguntando] = useState(false);
  const [dejando, setDejando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dejado, setDejado] = useState<string | null>(null);
  const ajenos = lugares.filter((l) => !l.principal);

  async function dejar(lugar: Lugar) {
    setDejando(true);
    setError(null);
    const clave = `dejar:${lugar.id}`;
    const r = await operar<{ version: number }>(clave, `/api/cuenta/negocios/${lugar.id}/dejar`, {
      cuerpo: { version: lugar.version },
      deLaCuenta: cuenta,
    });
    setDejando(false);
    if (!r.ok) {
      // Cambió desde que lo vio: se vuelve a leer, y lo que confirme después es otro pedido.
      if (r.estado === 409) {
        olvidarOperacion(clave);
        await router.invalidate();
      }
      return setError(texto(r.clave));
    }
    setPreguntando(false);
    setDejado(lugar.nombre);
    // Lo que escribía para ese negocio ya no es suyo.
    olvidarBorradoresDeAvisos();
    await router.invalidate();
  }

  if (ajenos.length === 0 && dejado === null) return null;
  // La fila puede haber cambiado mientras preguntaba: se manda la versión que se ve ahora.
  const actual = ajenos.find((l) => l.id === elegido?.id) ?? elegido;
  return (
    <Tarjeta titulo={texto("talento.donde_trabaja.titulo")}>
      <Anuncio conFoco>
        {dejado === null ? null : (
          <Parrafo>{texto("talento.donde_trabaja.dejado", { negocio: dejado })}</Parrafo>
        )}
      </Anuncio>
      {ajenos.length === 0 ? null : (
        <ListaDeFilas
          nombre={texto("talento.donde_trabaja.titulo")}
          filas={ajenos.map((l) => ({
            id: l.id,
            titulo: l.nombre,
            detalles: [
              ...(l.roles.length > 0
                ? [lista(l.roles.map((clave) => (existe(clave) ? texto(clave) : clave)))]
                : []),
              ...(l.situacion === "suspendida" ? [texto("talento.donde_trabaja.en_pausa")] : []),
            ],
            accion: (
              <Boton
                intent="enlace"
                aria-label={texto("talento.donde_trabaja.dejar_este", { negocio: l.nombre })}
                onClick={() => {
                  setElegido(l);
                  setError(null);
                  setPreguntando(true);
                }}
              >
                {texto("talento.donde_trabaja.dejar")}
              </Boton>
            ),
          }))}
        />
      )}
      {actual ? (
        <Confirmacion
          abierta={preguntando}
          titulo={texto("talento.donde_trabaja.pregunta", { negocio: actual.nombre })}
          confirmar={texto("talento.donde_trabaja.si")}
          volver={texto("talento.donde_trabaja.no")}
          alConfirmar={() => void dejar(actual)}
          alVolver={() => {
            setPreguntando(false);
            setError(null);
          }}
          cargando={dejando}
          error={error ?? undefined}
        >
          <Parrafo>
            {texto(
              actual.situacion === "suspendida"
                ? "talento.donde_trabaja.sale_en_pausa"
                : "talento.donde_trabaja.sale",
            )}
          </Parrafo>
          {unaCuentaPorLado && lugares.length === 1 ? (
            <Parrafo>{texto("talento.donde_trabaja.vuelve_a_buscar")}</Parrafo>
          ) : null}
          <Parrafo>{texto("talento.donde_trabaja.para_volver")}</Parrafo>
        </Confirmacion>
      ) : null}
    </Tarjeta>
  );
}
