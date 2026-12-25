// La configuración de Babel que trae Expo, sin cambios.
module.exports = (api) => {
  api.cache(true);
  return { presets: ["babel-preset-expo"] };
};
