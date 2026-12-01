// Las personas del equipo: UN solo lugar. La página Nosotros sale de esta lista.
// Para agregar a alguien: su foto en public/personas/ (480 × 600, sin datos de la cámara, y con su
// permiso por escrito: el repositorio es público) y una entrada aquí.
// Las fotos se muestran en círculo. Si se hace un organigrama, esta misma lista sirve: círculo de 72 px
// a la izquierda, nombre y cargo a la derecha, sin la línea (ver el diseño «C» de la maqueta de fotos).
// Regla del CLAUDE.md: aquí no se nombra a ningún otro negocio.
export type Persona = {
  nombre: string;
  /** El cargo, tal como se presenta. */
  cargo: string;
  /** Una línea: qué hace en Coddvisor. */
  linea: string;
  /** Archivo dentro de public/personas/. */
  foto: string;
};

export const personas: Persona[] = [
  { nombre: 'Felipe Alvarez', cargo: 'Gerente General y fundador', linea: 'Lleva a Coddvisor desde la idea y responde por lo que prometemos.', foto: 'felipe-alvarez.webp' },
  { nombre: 'Diego Narro', cargo: 'Director de tecnología', linea: 'Construye el sistema. Ya hizo programas con facturación electrónica ante SUNAT.', foto: 'diego-narro.webp' },
  { nombre: 'Fernanda Espinoza', cargo: 'Subgerente', linea: 'Se centra en producto y experiencia: que todo se entienda a la primera. Atendió en tienda y conoce a quien compra.', foto: 'fernanda-espinoza.webp' },
  { nombre: 'Daniel Ruiz', cargo: 'Infraestructura y plataforma', linea: 'Mantiene el sistema rápido y seguro. Antes automatizó procesos como programador.', foto: 'daniel-ruiz.webp' },
];
