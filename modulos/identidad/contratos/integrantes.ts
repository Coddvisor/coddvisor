// Integrantes v1 (RF-TAL-18, RF-NEG-05, RF-NEG-04): lo que entra y sale al
// invitar, aceptar, cambiar el rol o la situación de un integrante, sumar un
// local y leer los permisos de la cuenta en el negocio activo.
import { z } from "@hono/zod-openapi";
import { FORMA_DEL_CODIGO_DE_INVITACION } from "./valores.ts";

const Texto = z.string().trim().min(1).max(200);
const Codigo = z.string().regex(/^[a-z][a-z_]*$/);

/** Un rol con su clave de texto: la pantalla dice el nombre desde el catálogo. */
export const RolDado = z
  .object({ codigo: Codigo, clave: z.string(), localId: z.uuid().nullable() })
  .openapi("RolDeIntegrante");

/** Los permisos de la cuenta en el negocio activo, para esconder lo que no puede. Quien decide es la base. */
export const MisPermisos = z
  .object({
    membresiaId: z.uuid(),
    principal: z.boolean(),
    permisos: z.array(
      z.object({
        codigo: z.string(),
        /** Vacío (null): en todo el negocio. Si no, los locales donde vale. */
        locales: z.array(z.uuid()).nullable(),
      }),
    ),
    /** Los roles que puede dar al invitar o al cambiar un rol; alcance local pide un local. */
    rolesQueDa: z.array(
      z.object({ codigo: Codigo, clave: z.string(), alcance: z.enum(["negocio", "local"]) }),
    ),
    /** Su segundo paso: si tiene la app de códigos y si lo dio en esta sesión. */
    segundoPaso: z.object({
      situacion: z.enum(["sin_anotar", "pendiente", "activo"]),
      vigente: z.boolean(),
    }),
  })
  .openapi("MisPermisos");
export type MisPermisos = z.infer<typeof MisPermisos>;

export const Integrante = z
  .object({
    id: z.uuid(),
    cuentaId: z.uuid(),
    nombre: z.string(),
    correo: z.string(),
    situacion: z.enum(["activa", "suspendida", "de_baja"]),
    principal: z.boolean(),
    /** Verdadero si es la cuenta que pide: no se cambia a sí misma. */
    esUsted: z.boolean(),
    /** La que se manda al cambiar su rol o su situación. */
    version: z.number().int(),
    roles: z.array(RolDado),
  })
  .openapi("Integrante");

export const InvitacionPendiente = z
  .object({
    id: z.uuid(),
    correo: z.string(),
    rol: RolDado,
    venceEn: z.string(),
  })
  .openapi("InvitacionPendiente");

export const Integrantes = z
  .object({
    integrantes: z.array(Integrante),
    /** Solo en la primera página. */
    invitaciones: z.array(InvitacionPendiente),
    /** El cursor de la página siguiente, o null. */
    siguiente: z.string().nullable(),
  })
  .openapi("Integrantes");
export type Integrantes = z.infer<typeof Integrantes>;

export const PaginaDeIntegrantes = z.object({
  cursor: z.string().max(200).optional(),
  limite: z.coerce.number().int().min(1).max(50).optional(),
});

export const Invitar = z
  .object({
    opId: z.uuid(),
    correo: z.email().max(254),
    rol: Codigo,
    /** El local, si el rol es de un local; vacío si vale en todo el negocio. */
    localId: z.uuid().nullable(),
  })
  .openapi("Invitar");
export type Invitar = z.infer<typeof Invitar>;

export const InvitacionHecha = z
  .object({
    id: z.uuid(),
    /** El enlace para mandar a la persona. Se muestra esta vez: la base guarda solo su resumen. */
    enlace: z.string(),
    venceEn: z.string(),
  })
  .openapi("InvitacionHecha");

export const ConOperacion = z.object({ opId: z.uuid() }).openapi("OperacionDeIdentidad");

/** Lo que va después de «#» en el enlace: el negocio y el token. */
export const CodigoDeInvitacion = z
  .object({ codigo: z.string().regex(FORMA_DEL_CODIGO_DE_INVITACION) })
  .openapi("CodigoDeInvitacion");

/** Aceptar: con la marca de lo que leyó que se retira, si la aplicación se la mostró (RF-TAL-60). */
export const AceptarInvitacion = CodigoDeInvitacion.extend({
  enterado: z.string().max(200).optional(),
}).openapi("AceptarInvitacion");

/** Dónde trabaja la persona, también suspendida, para dejar un negocio (RF-TAL-60). Solo lo suyo. */
export const MisNegocios = z
  .object({
    negocios: z.array(
      z.object({
        id: z.uuid(),
        nombre: z.string(),
        situacion: z.enum(["activa", "suspendida"]),
        /** La dueña principal no lo deja: su negocio no puede quedar sin nadie. */
        principal: z.boolean(),
        /** La que se manda al dejarlo: un pedido atrasado no saca a quien volvió. */
        version: z.number().int(),
        /** Las claves de texto de sus roles. */
        roles: z.array(z.string()),
      }),
    ),
  })
  .openapi("MisNegociosDondeTrabajo");
export type MisNegocios = z.infer<typeof MisNegocios>;

export const InvitacionVista = z
  .object({
    negocio: z.string(),
    rol: z.object({ codigo: Codigo, clave: z.string() }),
    /** El nombre del local, o null si el rol vale en todo el negocio. */
    local: z.string().nullable(),
    venceEn: z.string(),
    /** aceptada: esta misma cuenta ya la aceptó. */
    situacion: z.enum(["pendiente", "aceptada"]),
  })
  .openapi("InvitacionVista");

export const CambiarSituacion = z
  .object({ opId: z.uuid(), version: z.number().int().min(1) })
  .openapi("CambiarSituacion");

export const CambiarRol = z
  .object({
    opId: z.uuid(),
    version: z.number().int().min(1),
    rol: Codigo,
    localId: z.uuid().nullable(),
  })
  .openapi("CambiarRol");

export const IntegranteCambiado = z
  .object({ version: z.number().int() })
  .openapi("IntegranteCambiado");

export const SumarLocal = z
  .object({
    opId: z.uuid(),
    nombre: Texto,
    direccion: Texto,
    distrito: Texto,
    divisionTerritorial: z.string().trim().min(1).max(40).optional(),
    /** La base la revisa (CV038). */
    zonaHoraria: z.string().trim().min(1).max(64),
  })
  .openapi("SumarLocal");

/** Cuántos locales se quedaron sin su nombre, su dirección ni su distrito (RF-TAL-16). */
export const LocalesOlvidados = z
  .object({ locales: z.number().int().min(0) })
  .openapi("LocalesOlvidados");
