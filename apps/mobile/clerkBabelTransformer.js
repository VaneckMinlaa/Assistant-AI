/**
 * @clerk/clerk-js ships a webpack bundle that still contains private class
 * fields (#foo). Leaving them as-is crashes Hermes ("undefined is not a
 * function"). Full babel-preset-expo rewrites inject
 * `require("@babel/runtime/helpers/...").default` which also crash.
 *
 * Fix: only downlevel private/class fields, with helpers INLINED (no runtime).
 */
const babel = require('@babel/core');
const upstreamPath = require.resolve('@expo/metro-config/babel-transformer', {
  paths: [require.resolve('expo/package.json')],
});
const upstream = require(upstreamPath);

function isClerkJs(filename) {
  return /node_modules[\\/]@clerk[\\/]clerk-js[\\/]/.test(filename || '');
}

async function transform(params) {
  if (!isClerkJs(params.filename)) {
    return upstream.transform(params);
  }

  const result = babel.transformSync(params.src, {
    filename: params.filename,
    babelrc: false,
    configFile: false,
    sourceType: 'unambiguous',
    ast: true,
    code: false,
    compact: false,
    // No transform-runtime → helpers are inlined, no `.default` requires.
    presets: [],
    plugins: [
      ['@babel/plugin-transform-class-properties', { loose: true }],
      ['@babel/plugin-transform-private-methods', { loose: true }],
      ['@babel/plugin-transform-private-property-in-object', { loose: true }],
    ],
    parserOpts: {
      sourceType: 'unambiguous',
      allowReturnOutsideFunction: true,
      plugins: [
        'asyncGenerators',
        'bigInt',
        'classPrivateMethods',
        'classPrivateProperties',
        'classProperties',
        'dynamicImport',
        'exportDefaultFrom',
        'exportNamespaceFrom',
        'nullishCoalescingOperator',
        'numericSeparator',
        'objectRestSpread',
        'optionalCatchBinding',
        'optionalChaining',
        'topLevelAwait',
      ],
    },
  });

  return { ast: result.ast, metadata: result.metadata };
}

module.exports = {
  transform,
  getCacheKey: upstream.getCacheKey,
};
