// react-native-worklets/plugin must stay LAST in the plugin list.
// Reanimated 4 moved its Babel plugin into react-native-worklets.
module.exports = function babelConfig(api) {
  api.cache(true)

  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: ['react-native-worklets/plugin'],
  }
}
