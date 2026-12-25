// La configuración de Metro que trae Expo, más una carpeta: el catálogo de
// textos de verdad vive fuera de esta carpeta (paquetes/textos), y Metro solo
// lee lo que está en la suya o en las que se le nombran.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const configuracion = getDefaultConfig(__dirname);
configuracion.watchFolders = [path.resolve(__dirname, "../../paquetes/textos")];

module.exports = configuracion;
