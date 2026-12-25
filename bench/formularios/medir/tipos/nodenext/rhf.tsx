// Los tipos de React Hook Form y de su validador de Zod, revisados como
// compila la web del monorepo: con «nodenext», igual que paquetes/ui-web y
// aplicaciones/talento. El resto de la prueba se revisa como la app del
// teléfono («bundler»). No corre: solo se compila.
import { zodResolver } from "@hookform/resolvers/zod";
import { useController, useForm } from "react-hook-form";
import { z } from "zod";

const esquema = z.object({ nombre: z.string().min(1), acepta: z.boolean() });
type Escrito = z.input<typeof esquema>;
type Enviado = z.output<typeof esquema>;

export function Formulario() {
  const { control, handleSubmit } = useForm<Escrito, unknown, Enviado>({
    defaultValues: { nombre: "", acepta: false },
    resolver: zodResolver(esquema),
  });
  const nombre = useController({ name: "nombre", control });
  // @ts-expect-error: «nombree» no es un campo.
  useController({ name: "nombree", control });
  return (
    <form onSubmit={(e) => void handleSubmit((enviado) => enviado.nombre)(e)}>
      <input
        value={nombre.field.value}
        onChange={nombre.field.onChange}
        onBlur={nombre.field.onBlur}
      />
    </form>
  );
}
