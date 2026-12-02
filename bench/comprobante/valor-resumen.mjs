// ¿Puede la caja, sin red y sin la llave del certificado, calcular el «valor
// resumen» que pide el código QR de la boleta?
//
// El valor resumen es el DigestValue de la firma XMLDSig (firma digital en XML)
// que pide SUNAT: transformación «enveloped», forma canónica C14N 1.0 y SHA-1
// (manual del programador del SEE-Del contribuyente, v2.1, mayo de 2021).
// Ese resumen se saca del documento sin la firma, así que no depende de la llave.
//
// La prueba:
//   1. La «caja» arma 100 boletas con una plantilla que ya sale en forma
//      canónica y saca el SHA-1 del texto. No usa ninguna librería de XML.
//   2. El «servidor» firma cada boleta con xml-crypto y una llave de prueba.
//   3. Se compara el resumen de la caja con el DigestValue de la firma.
//   4. Se cambia el XML como lo haría un intermediario que lo reescribe, y se ve
//      qué cambios rompen el resumen.
//   5. Se mide el código QR con el texto que pide el anexo B.
//
// Los datos son inventados. La boleta se parece a la de UBL 2.1 de SUNAT, pero
// no se validó contra SUNAT: eso pide su servicio de pruebas.
import { createHash, generateKeyPairSync, randomInt } from "node:crypto";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DOMParser } from "@xmldom/xmldom";
import { SignedXml } from "xml-crypto";
import QRCode from "qrcode";

const C14N = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
const ENVELOPED = "http://www.w3.org/2000/09/xmldsig#enveloped-signature";
const SHA1 = "http://www.w3.org/2000/09/xmldsig#sha1";
const RSA_SHA1 = "http://www.w3.org/2000/09/xmldsig#rsa-sha1";

const soles = (c) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Plantilla en forma canónica: sin declaración XML, espacios de nombres en orden
// (el de omisión primero, luego por prefijo), atributos en orden y elementos
// vacíos abiertos y cerrados. Así, el texto que sale es el mismo que C14N.
function boleta(d) {
  const lineas = d.items
    .map(
      (it, i) =>
        `<cac:InvoiceLine><cbc:ID>${i + 1}</cbc:ID>` +
        `<cbc:InvoicedQuantity unitCode="NIU">${it.cantidad}</cbc:InvoicedQuantity>` +
        `<cbc:LineExtensionAmount currencyID="PEN">${soles(it.base)}</cbc:LineExtensionAmount>` +
        `<cac:PricingReference><cac:AlternativeConditionPrice><cbc:PriceAmount currencyID="PEN">${soles(it.precio)}</cbc:PriceAmount><cbc:PriceTypeCode>01</cbc:PriceTypeCode></cac:AlternativeConditionPrice></cac:PricingReference>` +
        `<cac:TaxTotal><cbc:TaxAmount currencyID="PEN">${soles(it.igv)}</cbc:TaxAmount><cac:TaxSubtotal><cbc:TaxableAmount currencyID="PEN">${soles(it.base)}</cbc:TaxableAmount><cbc:TaxAmount currencyID="PEN">${soles(it.igv)}</cbc:TaxAmount><cac:TaxCategory><cbc:Percent>18</cbc:Percent><cbc:TaxExemptionReasonCode>10</cbc:TaxExemptionReasonCode><cac:TaxScheme><cbc:ID>1000</cbc:ID><cbc:Name>IGV</cbc:Name><cbc:TaxTypeCode>VAT</cbc:TaxTypeCode></cac:TaxScheme></cac:TaxCategory></cac:TaxSubtotal></cac:TaxTotal>` +
        `<cac:Item><cbc:Description>${esc(it.nombre)}</cbc:Description><cac:CommodityClassification><cbc:ItemClassificationCode>${it.codigoSunat}</cbc:ItemClassificationCode></cac:CommodityClassification></cac:Item>` +
        `<cac:Price><cbc:PriceAmount currencyID="PEN">${soles(Math.round(it.base / it.cantidad))}</cbc:PriceAmount></cac:Price></cac:InvoiceLine>`,
    )
    .join("");
  return (
    `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2">` +
    `<ext:UBLExtensions><ext:UBLExtension><ext:ExtensionContent></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>` +
    `<cbc:UBLVersionID>2.1</cbc:UBLVersionID><cbc:CustomizationID>2.0</cbc:CustomizationID>` +
    `<cbc:ID>${d.serie}-${d.numero}</cbc:ID><cbc:IssueDate>${d.fecha}</cbc:IssueDate><cbc:IssueTime>${d.hora}</cbc:IssueTime>` +
    `<cbc:InvoiceTypeCode listID="0101">03</cbc:InvoiceTypeCode><cbc:DocumentCurrencyCode>PEN</cbc:DocumentCurrencyCode>` +
    `<cac:Signature><cbc:ID>${d.ruc}</cbc:ID><cac:SignatoryParty><cac:PartyIdentification><cbc:ID>${d.ruc}</cbc:ID></cac:PartyIdentification></cac:SignatoryParty><cac:DigitalSignatureAttachment><cac:ExternalReference><cbc:URI>#SignSUNAT</cbc:URI></cac:ExternalReference></cac:DigitalSignatureAttachment></cac:Signature>` +
    `<cac:AccountingSupplierParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="6">${d.ruc}</cbc:ID></cac:PartyIdentification><cac:PartyLegalEntity><cbc:RegistrationName>${esc(d.razonSocial)}</cbc:RegistrationName></cac:PartyLegalEntity></cac:Party></cac:AccountingSupplierParty>` +
    `<cac:AccountingCustomerParty><cac:Party><cac:PartyIdentification><cbc:ID schemeID="1">${d.dni}</cbc:ID></cac:PartyIdentification></cac:Party></cac:AccountingCustomerParty>` +
    `<cac:TaxTotal><cbc:TaxAmount currencyID="PEN">${soles(d.igv)}</cbc:TaxAmount></cac:TaxTotal>` +
    `<cac:LegalMonetaryTotal><cbc:LineExtensionAmount currencyID="PEN">${soles(d.base)}</cbc:LineExtensionAmount><cbc:TaxInclusiveAmount currencyID="PEN">${soles(d.total)}</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="PEN">${soles(d.total)}</cbc:PayableAmount></cac:LegalMonetaryTotal>` +
    lineas +
    `</Invoice>`
  );
}

// Datos inventados. Cada ítem lleva precio con IGV; base e IGV salen en céntimos.
const productos = ["Polo algodón talla M", "Jean azul 32", "Casaca «Ñandú» negra", "Medias x3 & más", "Zapatilla 40"];
function datos(numero) {
  const items = Array.from({ length: randomInt(1, 6) }, () => {
    const cantidad = randomInt(1, 4);
    const precio = randomInt(500, 25000); // S/ 5.00 a S/ 250.00 con IGV
    const conIgv = precio * cantidad;
    const base = Math.round((conIgv * 100) / 118);
    return { nombre: productos[randomInt(productos.length)], cantidad, precio, base, igv: conIgv - base, codigoSunat: "53101600" };
  });
  const base = items.reduce((a, it) => a + it.base, 0);
  const igv = items.reduce((a, it) => a + it.igv, 0);
  return {
    ruc: "20000000001",
    razonSocial: "Tienda de Prueba S.A.C.",
    serie: "B001",
    numero,
    fecha: "2026-12-02",
    hora: "10:15:00",
    dni: String(randomInt(10000000, 99999999)),
    items,
    base,
    igv,
    total: base + igv,
  };
}

const llaveA = generateKeyPairSync("rsa", { modulusLength: 2048 });
const llaveB = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = (k, tipo) => k.export({ type: tipo === "privada" ? "pkcs8" : "spki", format: "pem" });

function firmar(xml, llave) {
  const sig = new SignedXml({
    privateKey: pem(llave.privateKey, "privada"),
    canonicalizationAlgorithm: C14N,
    signatureAlgorithm: RSA_SHA1,
  });
  sig.addReference({ xpath: "/*", digestAlgorithm: SHA1, transforms: [ENVELOPED], isEmptyUri: true });
  sig.computeSignature(xml, {
    prefix: "ds",
    attrs: { Id: "SignSUNAT" },
    location: { reference: "//*[local-name(.)='ExtensionContent']", action: "append" },
  });
  return sig.getSignedXml();
}

function verificar(xmlFirmado, llave) {
  const doc = new DOMParser().parseFromString(xmlFirmado, "text/xml");
  const nodo = doc.getElementsByTagNameNS("http://www.w3.org/2000/09/xmldsig#", "Signature")[0];
  const sig = new SignedXml({ publicCert: pem(llave.publicKey, "publica"), getCertFromKeyInfo: () => null });
  sig.loadSignature(nodo);
  return sig.checkSignature(xmlFirmado);
}

const digestDe = (xmlFirmado) => xmlFirmado.match(/<ds:DigestValue>([^<]+)<\/ds:DigestValue>/)[1];
const sha1b64 = (texto) => createHash("sha1").update(texto, "utf8").digest("base64");

// 1 a 3. Cien boletas: resumen en la caja frente a DigestValue de la firma.
const N = 100;
let iguales = 0;
let firmasValidas = 0;
let msCaja = 0;
let msFirma = 0;
let ejemplo;
for (let i = 1; i <= N; i++) {
  const d = datos(i);
  let t = performance.now();
  const xml = boleta(d);
  const resumenCaja = sha1b64(xml);
  msCaja += performance.now() - t;

  t = performance.now();
  const firmado = firmar(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}`, llaveA);
  msFirma += performance.now() - t;

  if (digestDe(firmado) === resumenCaja) iguales++;
  if (verificar(firmado, llaveA)) firmasValidas++;
  if (i === 1) ejemplo = { datos: d, xml, resumenCaja, firmado };
}

// 4. Qué cambios de un intermediario rompen el resumen. Se aplica cada cambio al
// XML antes de firmar y se compara con el resumen que imprimió la caja.
const base = ejemplo.xml;
const resumenImpreso = ejemplo.resumenCaja;
const cambios = {
  "misma boleta, firmada con otra llave": base,
  "con declaración XML y salto de línea": `<?xml version="1.0" encoding="UTF-8"?>\n${base}`,
  "atributos con comillas simples": base.replaceAll('currencyID="PEN"', "currencyID='PEN'"),
  "elemento vacío escrito como <x/>": base.replace("<ext:ExtensionContent></ext:ExtensionContent>", "<ext:ExtensionContent/>"),
  "espacios de nombres en otro orden": base.replace(
    'xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"',
    'xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"',
  ),
  "con sangría (un salto de línea entre elementos)": base.replaceAll("><", ">\n<"),
  "importe escrito 18.0 en vez de 18": base.replace("<cbc:Percent>18</cbc:Percent>", "<cbc:Percent>18.0</cbc:Percent>"),
  "otro prefijo para cbc (ns2)": base.replaceAll("cbc:", "ns2:").replace("xmlns:cbc=", "xmlns:ns2="),
  "un ítem más corto (sin CommodityClassification)": base.replace(/<cac:CommodityClassification>.*?<\/cac:CommodityClassification>/, ""),
};
const fragilidad = {};
for (const [nombre, xml] of Object.entries(cambios)) {
  const llave = nombre.startsWith("misma boleta") ? llaveB : llaveA;
  const firmado = firmar(xml.startsWith("<?xml") ? xml : `<?xml version="1.0" encoding="UTF-8"?>\n${xml}`, llave);
  fragilidad[nombre] = { resumen_igual_al_impreso: digestDe(firmado) === resumenImpreso, firma_valida: verificar(firmado, llave) };
}

// 5. El código QR con el texto del anexo B (separado por «|»), nivel de corrección Q.
const d = ejemplo.datos;
const textoQr = [d.ruc, "03", d.serie, d.numero, soles(d.igv), soles(d.total), d.fecha, "1", d.dni, resumenImpreso].join("|");
const textoQrSinResumen = [d.ruc, "03", d.serie, d.numero, soles(d.igv), soles(d.total), d.fecha, "1", d.dni].join("|");
const qr = (texto) => {
  const q = QRCode.create(texto, { errorCorrectionLevel: "Q" });
  const modulos = q.modules.size;
  // Ancho mínimo de un módulo según el anexo: 0.190 mm. Zona en blanco: 1 mm por lado.
  return { caracteres: texto.length, version: q.version, modulos, lado_minimo_mm: +(modulos * 0.19 + 2).toFixed(1) };
};

const salida = {
  fecha: new Date().toISOString(),
  node: process.version,
  librerias: { "xml-crypto": "6.4.0", "@xmldom/xmldom": "0.9.12", qrcode: "1.5.4" },
  boletas: N,
  resumen_caja_igual_a_digest_de_la_firma: `${iguales} de ${N}`,
  firmas_validas: `${firmasValidas} de ${N}`,
  ms_por_boleta_en_la_caja_plantilla_y_sha1: +(msCaja / N).toFixed(3),
  ms_por_boleta_al_firmar_con_xml_crypto: +(msFirma / N).toFixed(3),
  bytes_xml_ejemplo: Buffer.byteLength(ejemplo.xml),
  fragilidad,
  qr: { con_resumen: qr(textoQr), sin_resumen: qr(textoQrSinResumen), texto_ejemplo: textoQr },
};
console.log(JSON.stringify(salida, null, 2));
writeFileSync(fileURLToPath(new URL("../resultados/valor-resumen.json", import.meta.url)), JSON.stringify(salida, null, 2));
