// La deriva entre las dos fotos (plan del paso 7, D7; prueba 24). Lo que la
// lista de destinos marca común o de las cuentas, y las 9 tablas que esperan
// al paso 11, dice lo mismo en foto/ y en foto-gestion/, salvo una lista
// cerrada con su porqué. Los permisos del rol de Talento, que el retiro quita,
// no cuentan como diferencia. Así, una función común escrita en una sola
// carpeta se nota antes de llegar a una base real.
import { assert, beforeAll, describe, it } from "vitest";
import {
  DERIVA_PERMITIDA,
  derivaEntreLasFotos,
  ROLES_QUE_EL_RETIRO_QUITA,
  unidadesDe,
} from "../deriva.ts";
import { ROLES } from "../destinos.ts";
import { carpetaDeLaFoto, type Foto, leerFoto } from "../foto.ts";

let publica: Foto;
let erp: Foto;
beforeAll(async () => {
  publica = await leerFoto(carpetaDeLaFoto("talento-comunidad"));
  erp = await leerFoto(carpetaDeLaFoto("gestion"));
});

/** Una foto con un texto sumado al final de un esquema. */
const conAlFinal = (foto: Foto, esquema: string, texto: string): Foto =>
  new Map(foto).set(esquema, `${foto.get(esquema) ?? ""}\n${texto}`);

/** Una foto con un reemplazo en el texto de un esquema. */
function cambiada(foto: Foto, esquema: string, de: string, a: string): Foto {
  const texto = foto.get(esquema) ?? "";
  assert.include(texto, de);
  return new Map(foto).set(esquema, texto.replace(de, a));
}

const FUNCION_SOLO_PUBLICA = `-- Una función de las cuentas escrita en una sola carpeta.
-- dueño: coddvisor_puertas_nucleo; la ejecutan: solo su dueño
CREATE OR REPLACE FUNCTION nucleo.solo_en_la_publica()
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$ select 1 $function$;
`;

/** La foto del ERP con un rol de puertas suyo, y el permiso que da sobre nucleo. */
function conUnRolDelErp(foto: Foto): Foto {
  const conRol = conAlFinal(
    foto,
    "roles",
    "-- rol coddvisor_puertas_ventas\ncreate role coddvisor_puertas_ventas nologin inherit nobypassrls;",
  );
  return cambiada(
    conRol,
    "nucleo",
    "coddvisor_puertas_tesoreria: USAGE, coddvisor_trabajos: USAGE",
    "coddvisor_puertas_tesoreria: USAGE, coddvisor_puertas_ventas: USAGE, coddvisor_trabajos: USAGE",
  );
}

describe("BD-14, BD-15: la deriva entre las dos fotos (D7)", () => {
  it("con el retiro de verdad, lo común y lo de las cuentas dice lo mismo en las dos", () => {
    assert.deepStrictEqual(derivaEntreLasFotos(publica, erp), []);
  });

  it("la lista cerrada: rol_de_puertas, lo de la migración de distritos, unida antes del paso 7 (D3), y lo del tope de negocios, corregir el RUC y la razón social (R29 de Talento), la ficha del negocio (R46 de Talento), entrar con un código (R47 de Talento), lo que se abre sin el código (R50 de Talento), olvidar una cuenta, que cierra las sesiones de la app (R16 de Talento, RF-TAL-28), la espera de la app de códigos (RF-NEG-15), las tablas y las puertas de la invitación al equipo (R44 de Talento), el local olvidado y lo que vuelve a cerrar después de restaurar una copia (R21), una cuenta para cada lado (R53), y la cifra que el local olvidado deja de tener (R58); y el rol de las puertas de Talento", () => {
    assert.deepStrictEqual(Object.keys(DERIVA_PERMITIDA), [
      "nucleo.rol_de_puertas",
      "nucleo.division_territorial",
      "nucleo.distrito_de_la_lista",
      "identidad.abrir_negocio",
      "control.correccion_del_identificador",
      "nucleo.anotar_razon_social",
      "identidad.es_la_duena_principal",
      "identidad.cambiar_identificador_tributario",
      "identidad.cambiar_nombre_del_negocio",
      "identidad.sumar_google",
      "identidad.es_correo_de_gmail",
      "identidad.soltar_google",
      "identidad.sesion_de_un_google_que_sigue",
      "control.codigo_de_entrada",
      "identidad.codigo_solo_avanza",
      "identidad.huella_del_correo",
      "identidad.trabar_codigos_de",
      "identidad.pedir_codigo",
      "identidad.segundos_hasta",
      "identidad.anotar_envio_del_codigo",
      "identidad.comprobar_codigo",
      "identidad.resolver_codigo",
      "identidad.anotar_sesion_del_codigo",
      "identidad.olvidar_codigos_de",
      "identidad.limpiar_codigos",
      "identidad.contar_codigos",
      "identidad.numeros_del_codigo",
      "identidad.correo_en_limpio",
      "control.entrada_sin_codigo",
      "identidad.partes_de_la_entrada",
      "identidad.mis_partes_sin_codigo",
      "identidad.olvidar_cuenta",
      "control.prueba_de_quien_es",
      "identidad.anotar_prueba",
      "identidad.app_de",
      "identidad.comprobar_mi_app",
      "identidad.cuidar_la_app",
      "identidad.cuidar_la_prueba",
      "identidad.dio_con_una_app_que_sirve",
      "identidad.empezar_la_espera",
      "identidad.exigir_app_que_vale",
      "identidad.invito_con_una_app_que_sirve",
      "identidad.mi_app",
      "identidad.no_fui_yo",
      "identidad.poner_app_pendiente",
      "identidad.preparar_mi_app",
      "identidad.puede_dar_accesos",
      "identidad.quitar_la_app",
      "identidad.sellar_la_app",
      "control.pedido_de_acceso",
      "control.segundo_paso",
      "identidad.aceptar_invitacion",
      "identidad.anotar_mi_segundo_paso",
      "identidad.codigo_equivocado",
      "identidad.dar_mi_segundo_paso",
      "identidad.decidir_pedido",
      "identidad.exigir_permiso",
      "identidad.mi_codigo_equivocado",
      "identidad.pedir_acceso",
      "identidad.responder_pedido",
      "identidad.ver_invitacion",
      "control.invitacion_al_equipo",
      "control.invitacion_al_equipo_sigue_su_ciclo",
      "control.nombre_del_equipo",
      "control.nombre_del_equipo_solo_se_cierra",
      "control.cambio_del_equipo",
      "control.cambio_solo_vacia_la_persona",
      "control.envio_de_correo",
      "control.envio_de_correo_sale_una_vez",
      "control.equipo_del_panel_coherente",
      "identidad.trabar_invitaciones_de",
      "identidad.invitacion_aceptada_con_su_lugar",
      "identidad.lo_que_cuelga_de_la_invitacion",
      "identidad.recibir_un_lugar_cierra_la_invitacion",
      "identidad.revisar_quien_suma",
      "identidad.exigir_codigo_del_equipo",
      "identidad.enlace_al_equipo",
      "identidad.operacion_del_equipo_hecha",
      "identidad.anotar_operacion_del_equipo",
      "identidad.rol_del_equipo_vigente",
      "identidad.exigir_tope_de_invitaciones",
      "identidad.invitar_al_equipo",
      "identidad.invitacion_que_espera",
      "identidad.enviar_otra_vez_al_equipo",
      "identidad.cancelar_invitacion_al_equipo",
      "identidad.nombre_que_se_muestra",
      "identidad.poner_nombre_del_equipo",
      "identidad.invitacion_al_equipo_da_acceso",
      "identidad.ver_invitacion_al_equipo",
      "identidad.aceptar_invitacion_al_equipo",
      "identidad.nombre_del_equipo_en_limpio",
      "identidad.trabar_a_quien_se_mueve",
      "identidad.corregir_nombre_del_equipo",
      "identidad.ultima_vez_en_el_equipo",
      "identidad.vigentes_del_equipo",
      "identidad.nombres_del_equipo",
      "identidad.lugar_que_se_mueve",
      "identidad.exigir_lugar_abierto",
      "identidad.cambiar_rol_del_equipo",
      "identidad.quitar_del_equipo",
      "identidad.devolver_al_equipo",
      "identidad.filas_de_la_lista",
      "identidad.personas_del_equipo",
      "identidad.invitaciones_al_equipo",
      "identidad.historial_del_equipo",
      "identidad.cuidar_el_equipo",
      "identidad.cancelar_invitaciones_al_equipo",
      "identidad.cancelar_lo_que_mando",
      "identidad.vino_de_un_pedido",
      "identidad.lo_cerrado_no_revive",
      "identidad.tomar_correo_al_equipo",
      "identidad.anotar_correo_al_equipo",
      "identidad.hay_correos_por_mandar",
      "identidad.numeros_del_equipo",
      "identidad.ya_hizo_en_el_equipo",
      "identidad.olvidar_local_de",
      "identidad.olvidar_locales",
      "empleo.al_olvidar_un_local",
      "empleo.olvidar_la_respuesta",
      "control.anotar_acceso_retirado",
      "control.acceso_ya_retirado",
      "identidad.anotar_membresia_retirada",
      "identidad.anotar_rol_retirado",
      "control.anotar_lugar_cerrado",
      "identidad.cerrar_lugar_del_equipo_de",
      "identidad.quitar_acceso_de",
      "identidad.cancelar_invitacion_de",
      "identidad.cancelar_invitacion",
      "identidad.cancelar_invitaciones_pendientes",
      "identidad.cerrar_todas_las_sesiones",
      "empleo.al_sumarse_a_un_negocio",
      "identidad.mis_lugares",
      "identidad.dejar_negocio",
      "identidad.cambiar_situacion",
    ]);
    assert.deepStrictEqual(Object.keys(ROLES_QUE_EL_RETIRO_QUITA), ["coddvisor_puertas_empleo"]);
  });

  it("un rol de una sola base, con su dueño en ROLES de destinos.ts, no es deriva: ni él ni sus permisos", () => {
    assert.deepStrictEqual(
      derivaEntreLasFotos(publica, conUnRolDelErp(erp), [
        ...Object.keys(ROLES),
        "coddvisor_puertas_ventas",
      ]),
      [],
    );
  });

  it("un rol que está en una sola foto, sin dueño en ROLES, dice dónde sumarlo", () => {
    const faltas = derivaEntreLasFotos(
      publica,
      conAlFinal(
        erp,
        "roles",
        "-- rol coddvisor_puertas_ventas\ncreate role coddvisor_puertas_ventas nologin inherit nobypassrls;",
      ),
    );
    assert.include(
      faltas,
      "roles: «create role coddvisor_puertas_ventas nologin inherit nobypassrls;» está en foto-gestion/ y falta en foto/; si el rol es de una sola base, súmelo a ROLES de destinos.ts con su dueño",
    );
  });

  it("el disparador de una función de la lista cerrada no cuenta, y lo demás de su tabla se sigue comparando (el local y el disparador de distritos)", () => {
    const local = (foto: Foto) => unidadesDe(foto).get("tabla nucleo.establecimiento") ?? "";
    assert.include(local(publica), "EXECUTE FUNCTION nucleo.distrito_de_la_lista()");
    assert.notInclude(local(erp), "distrito_de_la_lista");
    assert.notInclude(derivaEntreLasFotos(publica, erp).join("\n"), "tabla nucleo.establecimiento");

    const otraColumna = cambiada(
      erp,
      "nucleo",
      "zona_horaria text not null,  -- La zona horaria IANA del local: de ella sale el día de cada hecho.",
      "zona_horaria text,  -- La zona horaria IANA del local: de ella sale el día de cada hecho.",
    );
    assert.match(
      derivaEntreLasFotos(publica, otraColumna).join("\n"),
      /^tabla nucleo\.establecimiento: dice distinto en foto\/ y en foto-gestion\//m,
    );

    // Un disparador cuya función solo empieza igual no es el de la lista.
    const otroNombre = cambiada(
      erp,
      "nucleo",
      "create table nucleo.establecimiento (",
      "CREATE TRIGGER viejo BEFORE INSERT ON nucleo.establecimiento FOR EACH ROW EXECUTE FUNCTION nucleo.distrito_de_la_lista_vieja();\ncreate table nucleo.establecimiento (",
    );
    assert.match(
      derivaEntreLasFotos(publica, otroNombre).join("\n"),
      /^tabla nucleo\.establecimiento: dice distinto/m,
    );

    // Otra línea que nombra la función de la lista sí cuenta.
    const loNombra = cambiada(
      erp,
      "nucleo",
      "create table nucleo.establecimiento (",
      "create table nucleo.establecimiento (\n  -- lo revisa nucleo.distrito_de_la_lista()",
    );
    assert.match(
      derivaEntreLasFotos(publica, loNombra).join("\n"),
      /^tabla nucleo\.establecimiento: dice distinto/m,
    );
  });

  it("compara de verdad: parte las fotos en sus tablas y sus funciones", () => {
    const deLaPublica = unidadesDe(publica);
    assert.isTrue(deLaPublica.has("tabla control.cuenta"));
    assert.isTrue(deLaPublica.has("funcion nucleo.rol_de_puertas(p_esquema name)"));
    assert.isTrue(deLaPublica.has("tabla tesoreria.medio_de_fabrica"));
    assert.isAbove(unidadesDe(erp).size, 100);
  });

  it("una función común escrita solo en migraciones-talento-comunidad/ la hace fallar", () => {
    assert.deepStrictEqual(
      derivaEntreLasFotos(conAlFinal(publica, "nucleo", FUNCION_SOLO_PUBLICA), erp),
      [
        "funcion nucleo.solo_en_la_publica(): está en foto/ y falta en foto-gestion/; lo de las dos bases va en migraciones-comun/",
      ],
    );
  });

  it("una tabla de las cuentas escrita solo en la pública pide su línea en DERIVA_PERMITIDA, no ir a lo común", () => {
    const tabla = `-- tabla control.solo_en_la_publica (clase control; seguridad por fila: no): Una tabla nueva de las cuentas.
create table control.solo_en_la_publica (
  id uuid not null
);
`;
    assert.deepStrictEqual(derivaEntreLasFotos(conAlFinal(publica, "control", tabla), erp), [
      "tabla control.solo_en_la_publica: está en foto/ y falta en foto-gestion/; lo de las cuentas cambia solo en migraciones-talento-comunidad/ y suma su línea a DERIVA_PERMITIDA, con su porqué (D7)",
    ]);
  });

  it("una función de las cuentas que dice distinto en las dos la hace fallar", () => {
    const otra = cambiada(
      erp,
      "nucleo",
      "CREATE OR REPLACE FUNCTION nucleo.abrir_puerta(p_puerta text)",
      "CREATE OR REPLACE FUNCTION nucleo.abrir_puerta(p_puerta text)\n -- cambió solo en la del ERP",
    );
    const faltas = derivaEntreLasFotos(publica, otra);
    assert.lengthOf(faltas, 1);
    assert.match(
      faltas[0] ?? "",
      /^funcion nucleo\.abrir_puerta\(p_puerta text\): dice distinto en foto\/ y en foto-gestion\//,
    );
  });

  it("una de las 9 tablas que cambia de forma en una sola base la hace fallar", () => {
    const otra = cambiada(
      erp,
      "tesoreria",
      "create table tesoreria.medio_de_fabrica (",
      "create table tesoreria.medio_de_fabrica (\n  nueva text,",
    );
    const faltas = derivaEntreLasFotos(publica, otra);
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /^tabla tesoreria\.medio_de_fabrica: dice distinto/);
  });

  it("los permisos del rol de Talento no cuentan como diferencia", () => {
    const conPermiso = cambiada(
      publica,
      "control",
      "-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE",
      "-- permisos de coddvisor_puertas_identidad: INSERT, SELECT, UPDATE\n-- permisos de coddvisor_puertas_empleo: SELECT",
    );
    assert.deepStrictEqual(derivaEntreLasFotos(conPermiso, erp), []);
  });

  it("lo nuevo del ERP no se compara: una tabla nueva de tesoreria vive solo en su foto", () => {
    const conCaja = conAlFinal(
      erp,
      "tesoreria",
      "-- tabla tesoreria.caja (clase negocio; seguridad por fila: forzada): La caja.\ncreate table tesoreria.caja (\n  id uuid not null\n);\n",
    );
    assert.deepStrictEqual(derivaEntreLasFotos(publica, conCaja), []);
  });

  it("las dos versiones de nucleo.rol_de_puertas coinciden en los esquemas que comparten", () => {
    const pares = (foto: Foto) =>
      new Set(
        [
          ...(unidadesDe(foto).get("funcion nucleo.rol_de_puertas(p_esquema name)") ?? "").matchAll(
            /when '([a-z_]+)' then '([a-z_]+)'/g,
          ),
        ].map((m) => `${m[1]} → ${m[2]}`),
      );
    const deLaPublica = pares(publica);
    const delErp = pares(erp);
    assert.isAbove(delErp.size, 0);
    for (const p of delErp) assert.isTrue(deLaPublica.has(p), p);
    assert.deepStrictEqual(
      [...deLaPublica].filter((p) => !delErp.has(p)),
      ["empleo → coddvisor_puertas_empleo"],
    );
  });
});
