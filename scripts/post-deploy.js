/**
 * Post-deploy: setCombinder and addGame on an existing contract.
 * Usage: CONTRACT_ADDRESS=0x... BACKEND_WALLET=0x... GAME_ADDRESSES=0x1,0x2 npx hardhat run scripts/post-deploy.js --network avalancheTestnet
 */
const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.CONTRACT_ADDRESS || process.env.COMBINDER_CONTRACT_ADDRESS;
  if (!contractAddress) {
    console.error("Set CONTRACT_ADDRESS or COMBINDER_CONTRACT_ADDRESS in .env");
    process.exit(1);
  }

  const signers = await hre.ethers.getSigners();
  const owner = signers[0];
  if (!owner) {
    console.error("No owner account. Set PRIVATE_KEY in contracts/.env");
    process.exit(1);
  }

  const fs = require("fs");
  const artifactPath = require("path").join(__dirname, "../artifacts/src/CombinderReactor.sol/CombinderReactor.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  const reactor = new hre.ethers.Contract(contractAddress, artifact.abi, owner);

  const backendWallet = process.env.BACKEND_WALLET;
  if (backendWallet) {
    const tx = await reactor.setCombinder(backendWallet);
    await tx.wait();
    console.log("setCombinder(", backendWallet, ")");
  }

  const gameAddresses = process.env.GAME_ADDRESSES ? process.env.GAME_ADDRESSES.split(",").map((a) => a.trim()).filter(Boolean) : [];
  for (const addr of gameAddresses) {
    const tx = await reactor.addGame(addr);
    await tx.wait();
    console.log("addGame(", addr, ")");
  }

  if (!backendWallet && gameAddresses.length === 0) {
    console.log("Set BACKEND_WALLET and/or GAME_ADDRESSES (comma-separated) in .env");
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
