// RF-TAL-29, RF-TAL-19: la página del CV: el Marco de Talento, sin menú ni cuenta, y la pregunta donde está. Lo escrito
// vive solo en esta página, así que nada se la lleva: la firma y el libro de reclamaciones se abren en otra pestaña.
import { texto } from "@coddvisor/textos/cv";
import { IconoLibro, Marco, Pagina } from "@coddvisor/ui-web";
import { useState } from "react";
import logo from "../../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";
import logotipo from "../../../../marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg";
import { useElCv } from "./el-cv.ts";
import { useGuardado } from "./guardado.ts";
import { AvisoDelCambio } from "./guardar.tsx";
import { datosDelCv } from "./pais-del-cv.ts";
import { Pantalla } from "./pantallas.tsx";

export function PaginaDelCv() {
  const [datos] = useState(datosDelCv);
  const guardado = useGuardado(datos);
  const el = useElCv(guardado.alCambiar, guardado.alEntrar !== null);
  return (
    <Marco
      nombre={texto("talento.cv.marco.nombre")}
      producto={texto("talento.cv.marco.producto")}
      lineaPrivada={texto("talento.cv.marco.linea_privada")}
      textoSaltar={texto("talento.cv.marco.saltar")}
      logo={logo}
      logotipo={logotipo}
      medidasDelLogotipo={{ width: 445, height: 67 }}
      hrefInicio="/"
      enlacesDelPie={[
        {
          texto: texto("talento.cv.marco.libro"),
          href: texto("talento.cv.marco.libro_direccion"),
          icono: <IconoLibro />,
        },
      ]}
      salidasAparte
      // El único enlace que se queda en la página es «Atrás».
      alNavegar={el.atras}
    >
      <Pagina ancho="entrar">
        <Pantalla el={el} datos={datos} guardado={guardado} />
        <AvisoDelCambio estado={guardado.estado} />
      </Pagina>
    </Marco>
  );
}
