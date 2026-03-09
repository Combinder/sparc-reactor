/**
 * Export CombinderReactor ABI after compile.
 * Run: npm run compile && node scripts/export-abi.js
 */
const fs = require("fs");
const path = require("path");

const artifactPath = path.join(__dirname, "../artifacts/src/CombinderReactor.sol/CombinderReactor.json");
const abiPath = path.join(__dirname, "../abi/CombinderReactor.json");

if (!fs.existsSync(artifactPath)) {
  console.error("Artifact not found. Run: npm run compile");
  process.exit(1);
}

const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
fs.mkdirSync(path.dirname(abiPath), { recursive: true });
fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
console.log("ABI exported to:", abiPath);
