// Las personas inventadas de marco-en-todas-las-rutas.e2e.ts (RF-TAL-19). Viven aparte de personas.ts
// mientras se unen las solicitudes abiertas que también lo cambian, para no pelear por el mismo archivo;
// cuando se unan, pasan a personas.ts y este archivo se borra.
//
// El servidor de la prueba (servidor.ts) les da el alta permitida igual que a las de personas.ts.
export const PERSONAS_DE_LAS_RUTAS = {
  // La dueña que registra su negocio y publica el aviso que se recorre.
  duenaDeLasRutas: { correo: "duena-de-las-rutas@example.com", nombre: "Dueña de las Rutas" },
  // Quien del equipo de Coddvisor aprueba ese aviso y abre su caso.
  equipoDeLasRutas: { correo: "equipo-de-las-rutas@example.com", nombre: "Equipo de las Rutas" },
  // Quien busca trabajo y postula a ese aviso.
  personaDeLasRutas: { correo: "persona-de-las-rutas@example.com", nombre: "Persona de las Rutas" },
} as const;
