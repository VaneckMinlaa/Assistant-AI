const { getDefaultConfig } = require('expo/metro-config');
const fs = require('fs');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];
config.resolver.disableHierarchicalLookup = false;

// Do not re-Babel @clerk/clerk-js (prebundled); see clerkBabelTransformer.js
config.transformer.babelTransformerPath = require.resolve(
  './clerkBabelTransformer.js',
);

const reactDomShim = path.resolve(projectRoot, 'src/shims/react-dom.js');
const reactDomClientShim = path.resolve(
  projectRoot,
  'src/shims/react-dom-client.js',
);
const nativeClerkShim = path.resolve(
  projectRoot,
  'src/shims/native-clerk-module.js',
);

function resolveExisting(...candidates) {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

const clerkJsNative = resolveExisting(
  path.resolve(
    workspaceRoot,
    'node_modules/@clerk/clerk-js/dist/clerk.native.js',
  ),
  path.resolve(
    projectRoot,
    'node_modules/@clerk/clerk-js/dist/clerk.native.js',
  ),
);

// Metro confond les imports relatifs *.types / *.props (expo-contacts SDK 57)
const upstreamResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform !== 'web') {
    if (moduleName === '@clerk/clerk-js' && clerkJsNative) {
      return { type: 'sourceFile', filePath: clerkJsNative };
    }
    if (moduleName === 'react-dom') {
      // Always use the RN-safe shim (real react-dom touches DOM APIs).
      return { type: 'sourceFile', filePath: reactDomShim };
    }
    if (moduleName === 'react-dom/client') {
      // Real client build is DOM-only and crashes Hermes.
      return { type: 'sourceFile', filePath: reactDomClientShim };
    }
    // Expo Go has no ClerkExpo native module.
    if (
      typeof moduleName === 'string' &&
      moduleName.includes('NativeClerkModule')
    ) {
      return { type: 'sourceFile', filePath: nativeClerkShim };
    }
  }

  if (
    typeof moduleName === 'string' &&
    (moduleName === './cjs/react-dom.development.js' ||
      moduleName === './cjs/react-dom.production.js')
  ) {
    const fromDir = path.dirname(context.originModulePath);
    const filePath = path.resolve(fromDir, moduleName);
    if (fs.existsSync(filePath)) {
      return { type: 'sourceFile', filePath };
    }
  }

  if (
    typeof moduleName === 'string' &&
    moduleName.startsWith('.') &&
    (moduleName.endsWith('.types') || moduleName.endsWith('.props'))
  ) {
    try {
      return context.resolveRequest(context, `${moduleName}.ts`, platform);
    } catch {
      // fall through
    }
  }

  if (upstreamResolve) {
    return upstreamResolve(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
