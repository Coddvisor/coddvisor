// Lo que se imprime (RF-TAL-31): el cartel y su código para escanear. Va en su
// propia entrada, «@coddvisor/ui-web/para-imprimir», y no en el catálogo de
// index.ts, porque arrastra qrcode-generator. Esa librería no se puede dejar
// fuera de una construcción que no la usa, y trae escrita una dirección data:
// de imagen (su createDataURL, que aquí no se llama). Desde el catálogo, la
// llevaría toda web que importe cualquier componente, y la prueba de
// RF-TAL-19 de Talento (imagenes-a-la-vista.test.ts) la rechaza. Solo la
// pantalla del cartel (R19 T20) la importa.
export { Cartel, type PapelDelCartel, type PropsDelCartel } from "./Cartel.tsx";
export { CodigoQR, type PropsDelCodigoQR } from "./CodigoQR.tsx";
