module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // NativeWind plugin for v2
      'nativewind/babel',
      // Reanimated plugin (must be last)
      'react-native-reanimated/plugin',
    ],
  };
};
