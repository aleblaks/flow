module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Richiesto da react-native-reanimated, DEVE essere l'ultimo plugin
      'react-native-reanimated/plugin',
    ],
  };
};
