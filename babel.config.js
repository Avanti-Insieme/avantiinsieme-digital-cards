// babel.config.js
// Used by Jest (babel-jest) to transform the app's ESM code. next/babel ships with Next.js.
module.exports = {
  presets: [['next/babel', { 'preset-env': { targets: { node: 'current' } } }]],
};
