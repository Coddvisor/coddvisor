// Revisión de T12 (RF-TAL-24): navegadores comunes en el Perú que no deben
// contarse como robot. Debe pasar. Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, comoRol, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const esRobot = (navegador: string) =>
  enTransaccion(db, async () => {
    await comoRol(db, "coddvisor_app");
    return (
      await db.query<{ r: boolean }>(
        `select exists (select 1 from empleo.patron_de_robot p
           where p.estado = 'activo' and p.vigente_desde <= now() and (p.vigente_hasta is null or now() < p.vigente_hasta)
             and strpos(lower($1), p.texto) > 0) as r`,
        [navegador],
      )
    ).rows[0]?.r;
  });

const celulares: Array<[string, string]> = [
  [
    "Samsung, Chrome",
    "Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  ],
  [
    "Samsung Internet",
    "Mozilla/5.0 (Linux; Android 13; SAMSUNG SM-A045M) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36",
  ],
  [
    "Xiaomi, Mi Browser",
    "Mozilla/5.0 (Linux; U; Android 13; es-pe; 23053RN02L Build/TP1A.220624.014) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/112.0.5615.136 Mobile Safari/537.36 XiaoMi/MiuiBrowser/14.10.1-gn",
  ],
  [
    "Motorola",
    "Mozilla/5.0 (Linux; Android 14; moto g54 5G Build/U1TDS34.94-12-9-3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  ],
  [
    "Huawei Browser",
    "Mozilla/5.0 (Linux; Android 12; HarmonyOS; JAD-LX9; HMSCore 6.13.0.302) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.5735.196 HuaweiBrowser/14.0.6.300 Mobile Safari/537.36",
  ],
  [
    "Cubot",
    "Mozilla/5.0 (Linux; Android 13; CUBOT KINGKONG 9 Build/TP1A.220624.014) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  ],
  [
    "Opera Mini",
    "Opera/9.80 (Android; Opera Mini/77.0.2254/191.326; U; es) Presto/2.12.423 Version/12.16",
  ],
  [
    "Facebook, dentro de la app",
    "Mozilla/5.0 (Linux; Android 13; SM-A135M Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.38.109;]",
  ],
  [
    "Facebook Lite",
    "Mozilla/5.0 (Linux; Android 11; TECNO KG5p Build/RP1A.200720.011; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FBAN/EMA;FBLC/es_LA;FBAV/440.0.0.11.109;]",
  ],
  [
    "Instagram, dentro de la app",
    "Mozilla/5.0 (Linux; Android 14; SM-A256E Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 357.0.0.25.101 Android (34/14; 450dpi; 1080x2340; samsung; SM-A256E; a25x; s5e8835; es_PE; 658493458)",
  ],
  [
    "TikTok, dentro de la app",
    "Mozilla/5.0 (Linux; Android 13; 2201117TL Build/TKQ1.221114.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 trill_370104 JsSdk/1.0 NetType/4G Channel/googleplay AppName/trill app_version/37.1.4 ByteLocale/es ByteFullLocale/es Region/PE BytedanceWebview/d8a21c6",
  ],
  [
    "App de Google",
    "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 GSA/15.48.39.29.arm64",
  ],
  [
    "iPhone, Safari",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1",
  ],
  [
    "Windows, Edge",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  ],
  [
    "KaiOS",
    "Mozilla/5.0 (Mobile; LYF/F300B/LYF-F300B-001-01-15-130718-i;Android; rv:48.0) Gecko/48.0 Firefox/48.0 KAIOS/2.5",
  ],
];

describe("RF-TAL-24: un celular común del Perú no es robot", () => {
  for (const [nombre, navegador] of celulares) {
    it(`${nombre} no es robot`, async () => {
      assert.isFalse(await esRobot(navegador), navegador);
    });
  }
});
