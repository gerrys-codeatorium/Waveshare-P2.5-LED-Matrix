// Copies the license texts of the design template and the brand from the installed
// packages into licenses/, so they always match the versions built into the app.
// Runs by itself after every npm install ("postinstall" in package.json).
// The font licenses (OFL) are not in the packages, they stay in licenses/ as they are.

import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const target = path.join(import.meta.dirname, "..", "licenses");
const packages = ["codeatorium-ui", "codeatorium-brand"];

mkdirSync(target, { recursive: true });
for (const name of packages) {
    const folder = path.dirname(require.resolve(`${name}/package.json`));
    copyFileSync(path.join(folder, "LICENSE"), path.join(target, `${name}.txt`));
    console.log(`License of ${name} copied to licenses/${name}.txt`);
}
