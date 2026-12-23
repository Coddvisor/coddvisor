// Los siete papeles de la franja de la marca (EX-17), en orden. Solo decoran: quien la lleva pone la caja,
// con su alto, y la esconde de los lectores de pantalla (`aria-hidden`).
import { papelesDeLaFranja } from "@coddvisor/ui-recetas";

export function Papeles() {
  return papelesDeLaFranja.map((papel) => <span key={papel} className={papel} />);
}
