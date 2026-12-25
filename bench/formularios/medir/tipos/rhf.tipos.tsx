// Lo que los tipos de React Hook Form atrapan al compilar, con TypeScript 7.
// No corre: solo se compila. Cada «@ts-expect-error» dice que la línea de abajo
// tiene que fallar; si dejara de fallar, el compilador avisa. Las líneas que
// dicen «compila» son lo que los tipos dejan pasar.
import { zodResolver } from "@hookform/resolvers/zod";
import { type FieldPathByValue, useController, useForm } from "react-hook-form";
import { z } from "zod";
import { type Enviado, type Escrito, esquema, VACIO } from "../../comun/esquema.ts";

export function Casos() {
  const { control, handleSubmit, setValue } = useForm<Escrito, unknown, Enviado>({
    defaultValues: VACIO,
    resolver: zodResolver(esquema),
  });

  // 1. Un nombre de campo que no existe no compila.
  // @ts-expect-error: «rucc» no es un campo.
  useController({ name: "rucc", control });

  // 2. El valor de cada campo tiene su tipo.
  const ruc = useController({ name: "ruc", control });
  const acepta = useController({ name: "acepta", control });
  const unTexto: string = ruc.field.value;
  const unSiONo: boolean = acepta.field.value;
  // @ts-expect-error: el valor de «acepta» no es un texto.
  const noEsTexto: string = acepta.field.value;
  // @ts-expect-error: a «ruc» no se le pone un número.
  setValue("ruc", 5);

  // 3. El aviso de cambio del campo acepta cualquier cosa: compila con un número.
  ruc.field.onChange(5);

  // 4. Un componente del registro puede pedir solo los campos de su tipo.
  type CamposDeTexto = FieldPathByValue<Escrito, string>;
  const deTexto: CamposDeTexto = "ruc";
  // @ts-expect-error: «acepta» no es un campo de texto.
  const noDeTexto: CamposDeTexto = "acepta";

  // 5. El envío recibe lo que sale del esquema, ya transformado.
  const conCambio = z.object({ personas: z.string().transform(Number) });
  const otro = useForm<z.input<typeof conCambio>, unknown, z.output<typeof conCambio>>({
    resolver: zodResolver(conCambio),
  });
  void otro.handleSubmit((enviado) => {
    const unNumero: number = enviado.personas;
    // @ts-expect-error: lo enviado ya no es el texto escrito.
    const yaNoEsTexto: string = enviado.personas;
    return [unNumero, yaNoEsTexto];
  });

  // 6. Con z.literal(true), lo escrito tendría que ser siempre «sí»: no deja
  // abrir el formulario con la casilla sin marcar.
  const conLiteral = z.object({ acepta: z.literal(true) });
  // @ts-expect-error: el validador pide que lo escrito ya sea «sí».
  useForm<{ acepta: boolean }>({ resolver: zodResolver(conLiteral) });

  // 7. El error es un texto cualquiera: los tipos no saben que es una clave del catálogo.
  const mensaje: string | undefined = ruc.fieldState.error?.message;

  void handleSubmit((enviado) => enviado.ruc);
  return [unTexto, unSiONo, noEsTexto, deTexto, noDeTexto, mensaje];
}
