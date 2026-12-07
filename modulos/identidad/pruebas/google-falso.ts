// Un servidor OIDC falso, local, que hace de Google (sale del ensayo de Better
// Auth 1.7.29). Nunca se usa una credencial real. Atiende /token y
// /oauth2/v3/certs; /o/oauth2/v2/auth no se visita: la prueba arma el código.
// Las pruebas cambian fetch para que lo que va a los dominios de Google llegue
// aquí. Es solo para las pruebas: ningún código de producción lo importa.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

export interface Perfil {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
}

export interface GoogleFalso {
  url: string;
  /** Lo que recibió el endpoint /token, para revisar PKCE. */
  pedidosDeToken: URLSearchParams[];
  /** Prepara un código de un solo uso que devuelve este perfil. */
  codigoPara(perfil: Perfil): string;
  /** Hace que /token falle, como si Google no respondiera. */
  caido: boolean;
  cerrar(): Promise<void>;
  /** Un fetch que manda los dominios de Google a este servidor. */
  fetch: typeof fetch;
}

export const CLIENTE = "cliente-de-prueba.apps.example";

export async function iniciarGoogleFalso(): Promise<GoogleFalso> {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "llave-1", alg: "RS256", use: "sig" };
  const codigos = new Map<string, Perfil>();
  const pedidosDeToken: URLSearchParams[] = [];
  const estado = { caido: false };

  const servidor: Server = createServer(async (req, res) => {
    const u = new URL(req.url ?? "/", "http://x");
    if (u.pathname === "/oauth2/v3/certs") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ keys: [jwk] }));
      return;
    }
    if (u.pathname === "/token" && req.method === "POST") {
      if (estado.caido) {
        res.statusCode = 503;
        res.end();
        return;
      }
      let cuerpo = "";
      for await (const parte of req) cuerpo += parte;
      const p = new URLSearchParams(cuerpo);
      pedidosDeToken.push(p);
      const perfil = codigos.get(p.get("code") ?? "");
      codigos.delete(p.get("code") ?? "");
      if (!perfil) {
        res.statusCode = 400;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ error: "invalid_grant" }));
        return;
      }
      const idToken = await new SignJWT({ ...perfil, picture: "https://example.invalid/foto.png" })
        .setProtectedHeader({ alg: "RS256", kid: "llave-1" })
        .setIssuer("https://accounts.google.com")
        .setAudience(CLIENTE)
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(privateKey);
      res.setHeader("content-type", "application/json");
      // Devuelve también un refresh_token para comprobar que no se guarda.
      res.end(
        JSON.stringify({
          access_token: `acceso-${crypto.randomUUID()}`,
          refresh_token: `renovacion-${crypto.randomUUID()}`,
          id_token: idToken,
          expires_in: 3599,
          token_type: "Bearer",
          scope:
            "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile",
        }),
      );
      return;
    }
    res.statusCode = 404;
    res.end();
  });
  await new Promise<void>((r) => servidor.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;

  const fetchReal = globalThis.fetch;
  const fetchFalso: typeof fetch = (entrada, init) => {
    const original = entrada instanceof Request ? entrada.url : String(entrada);
    const u = new URL(original);
    if (
      u.hostname === "oauth2.googleapis.com" ||
      u.hostname === "www.googleapis.com" ||
      u.hostname === "accounts.google.com"
    ) {
      const destino = `${url}${u.pathname}${u.search}`;
      return entrada instanceof Request
        ? fetchReal(new Request(destino, entrada), init)
        : fetchReal(destino, init);
    }
    return fetchReal(entrada, init);
  };

  return {
    url,
    pedidosDeToken,
    codigoPara(perfil) {
      const c = `codigo-${crypto.randomUUID()}`;
      codigos.set(c, perfil);
      return c;
    },
    get caido() {
      return estado.caido;
    },
    set caido(v: boolean) {
      estado.caido = v;
    },
    cerrar: () => new Promise((r) => servidor.close(() => r())),
    fetch: fetchFalso,
  };
}
