// bump-version.js - Increment the patch version before a release build.
const fs = require('fs');
const path = require('path');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

const pkgPath = path.join(__dirname, 'package.json');
const pkg = readJson(pkgPath);
const oldVersion = pkg.version;

const parts = oldVersion.split('.').map(Number);
if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) {
  throw new Error(`Invalid version in package.json: ${oldVersion}`);
}
parts[2] += 1;
pkg.version = parts.join('.');

fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// Keep the lockfile root version in sync so `npm ci` remains consistent.
const lockPath = path.join(__dirname, 'package-lock.json');
if (fs.existsSync(lockPath)) {
  const lock = readJson(lockPath);
  lock.version = pkg.version;
  if (lock.packages && lock.packages['']) {
    lock.packages[''].version = pkg.version;
  }
  fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`, 'utf8');
}

// MyGo reads its app version from mygo.json.
const mygoConfigPath = path.join(__dirname, 'mygo.json');
if (fs.existsSync(mygoConfigPath)) {
  const mygoConfig = readJson(mygoConfigPath);
  mygoConfig.version = pkg.version;
  fs.writeFileSync(mygoConfigPath, `${JSON.stringify(mygoConfig, null, 2)}\n`, 'utf8');
}

console.log(`Version bumped: ${oldVersion} -> ${pkg.version}`);
