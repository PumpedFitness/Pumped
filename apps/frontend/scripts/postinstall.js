const fs = require('fs');
const path = require('path');

// Fix Metro 0.84 source map crash on Node 25+.
// metro-source-map throws on full source map objects; skip them instead.
const sourceMapFile = path.join(
  __dirname, '..', 'node_modules', 'metro-source-map', 'src', 'source-map.js',
);
if (fs.existsSync(sourceMapFile)) {
  let content = fs.readFileSync(sourceMapFile, 'utf8');
  const needle = `throw new Error(\n        \`Unexpected module with full source map found: \${mod.path}\`,\n      );`;
  if (content.includes(needle)) {
    content = content.replace(needle, `// Patched: skip modules with full source maps instead of crashing\n        void 0;`);
    fs.writeFileSync(sourceMapFile, content);
    console.log('[postinstall] Patched metro-source-map for Node 25+ compatibility');
  }
}

// expo-sqlite requires sqlite3.c and sqlite3.h to be copied from vendor/ to ios/
// The podspec normally does this, but bun's node_modules handling prevents it.
const expoSqliteDir = path.join(__dirname, '..', 'node_modules', 'expo-sqlite');
const vendorDir = path.join(expoSqliteDir, 'vendor', 'sqlite3');
const iosDir = path.join(expoSqliteDir, 'ios');

if (fs.existsSync(vendorDir) && fs.existsSync(iosDir)) {
  for (const file of ['sqlite3.c', 'sqlite3.h']) {
    const src = path.join(vendorDir, file);
    const dest = path.join(iosDir, file);
    if (fs.existsSync(src) && !fs.existsSync(dest)) {
      fs.copyFileSync(src, dest);
      console.log(`[postinstall] Copied ${file} to expo-sqlite/ios/`);
    }
  }
}

// Xcode 27 requires a direct function reference when converting a Swift
// callback to a C function pointer. Keep Expo's nil setter for read-only hosts.
if (process.platform === 'darwin') {
  const expo = require.resolve('expo/package.json');
  // Patch the JSI copy actually used by Expo, including nested installations.
  const { createRequire } = require('node:module');
  const core = createRequire(expo).resolve('expo-modules-core/package.json');
  const jsi = createRequire(core).resolve('expo-modules-jsi/package.json');
  const runtime = path.join(
    path.dirname(jsi),
    'apple/Sources/ExpoModulesJSI/Runtime/JavaScriptRuntime.swift',
  );
  if (require(jsi).version === '56.0.12') {
    const source = fs.readFileSync(runtime, 'utf8');
    const original = `let callbacks = expo.HostObjectCallbacks(
      context, getter, set == nil ? nil : setter, propertyNamesGetter, deallocate)`;
    const replacement = `let callbacks: expo.HostObjectCallbacks
    if set == nil {
      callbacks = expo.HostObjectCallbacks(context, getter, nil, propertyNamesGetter, deallocate)
    } else {
      callbacks = expo.HostObjectCallbacks(context, getter, setter, propertyNamesGetter, deallocate)
    }`;
    if (source.includes(original)) {
      // Replace the file atomically so a hard-linked package cache stays intact.
      const temporary = runtime + '.pumped-' + process.pid;
      fs.writeFileSync(temporary, source.replace(original, replacement));
      fs.renameSync(temporary, runtime);
    }
  }
}
