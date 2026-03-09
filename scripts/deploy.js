const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  if (!deployer) {
    console.error("No deployer account. Set PRIVATE_KEY in contracts/.env (wallet needs AVAX for gas)");
    process.exit(1);
  }
  console.log("Deploying CombinderReactor with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  const CombinderReactor = await hre.ethers.getContractFactory("CombinderReactor");
  const reactor = await CombinderReactor.deploy();
  await reactor.waitForDeployment();

  const address = await reactor.getAddress();
  console.log("CombinderReactor deployed to:", address);

  // Export ABI for backend
  const artifactPath = path.join(__dirname, "../artifacts/src/CombinderReactor.sol/CombinderReactor.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  const abiPath = path.join(__dirname, "../abi/CombinderReactor.json");
  fs.mkdirSync(path.dirname(abiPath), { recursive: true });
  fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
  console.log("ABI exported to:", abiPath);

  // setCombinder: grant oracle role to backend (default: deployer for dev)
  const backendWallet = process.env.BACKEND_WALLET || deployer.address;
  const tx1 = await reactor.setCombinder(backendWallet);
  await tx1.wait();
  console.log("setCombinder(", backendWallet, ")");

  // addGame: grant game role to each address
  const gameAddresses = process.env.GAME_ADDRESSES ? process.env.GAME_ADDRESSES.split(",").map((a) => a.trim()).filter(Boolean) : [];
  for (const gameAddr of gameAddresses) {
    const tx = await reactor.addGame(gameAddr);
    await tx.wait();
    console.log("addGame(", gameAddr, ")");
  }

  // Deployment summary
  const summary = {
    network: hre.network.name,
    chainId: (await hre.ethers.provider.getNetwork()).chainId.toString(),
    contractAddress: address,
    deployer: deployer.address,
    combinderWallet: backendWallet,
    gameAddresses,
    deployedAt: new Date().toISOString(),
  };
  const summaryPath = path.join(__dirname, "../deployments/latest.json");
  fs.mkdirSync(path.dirname(summaryPath), { recursive: true });
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log("Deployment summary:", summaryPath);

  console.log("\nBackend .env:");
  console.log("COMBINDER_CONTRACT_ADDRESS=" + address);
  console.log("AVALANCHE_BACKEND_PRIVATE_KEY=<wallet with address " + backendWallet + ">");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
