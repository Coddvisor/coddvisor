// Las personas inventadas del ensayo, y qué negocios tiene cada una. Ninguna
// existe: sus correos son de example.com.

export interface PersonaDelEnsayo {
  readonly nombre: string;
  readonly correo: string;
  /** Falso: Google la conoce y Coddvisor no. */
  readonly tieneCuenta: boolean;
  /** Los negocios donde es la dueña, y si el equipo ya les dio el sistema. */
  readonly negocios: readonly { readonly nombre: string; readonly conElSistema: boolean }[];
}

export const PERSONAS = {
  rosa: {
    nombre: "Rosa Quispe",
    correo: "rosa@example.com",
    tieneCuenta: true,
    negocios: [{ nombre: "Tienda Mery", conElSistema: true }],
  },
  carmen: {
    nombre: "Carmen Flores",
    correo: "carmen@example.com",
    tieneCuenta: true,
    negocios: [
      { nombre: "Zapatería Flores", conElSistema: true },
      { nombre: "Boutique Flores", conElSistema: true },
    ],
  },
  pedro: {
    nombre: "Pedro Rojas",
    correo: "pedro@example.com",
    tieneCuenta: true,
    negocios: [{ nombre: "Bodega Rojas", conElSistema: false }],
  },
  lucia: {
    nombre: "Lucía Ramos",
    correo: "lucia@example.com",
    tieneCuenta: false,
    negocios: [],
  },
} as const satisfies Readonly<Record<string, PersonaDelEnsayo>>;

export type ClaveDePersona = keyof typeof PERSONAS;
