// Lo que Vite entrega como dirección de un archivo: el logo de Google, que va aparte para que nadie lo
// recoloree.
declare module "*.svg" {
  const direccion: string;
  export default direccion;
}
