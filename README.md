# SPARC Reactor – Smart Contracts

Smart contracts for the Combinder SPARC Reactor on Avalanche C-Chain. Rewards users with SPARCs based on green energy consumption and gaming activity.

---

## Overview

| Component | Description |
|-----------|-------------|
| **CombinderReactor** | ERC20 SPARC token + reward logic |
| **recordGreenEnergy** | Oracle (Combinder backend) pushes green energy data |
| **recordActivity** | Games push user activity (playtime, sessions) |
| **Conversion** | 1 Green kWh = 1,000 SPARCs |

---

## Deployed Addresses

| Network | Contract Address |
|--------|------------------|
| **Fuji (testnet)** | `0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD` |
| Mainnet | TBD |

**Explorer:** [Snowtrace Fuji](https://testnet.snowtrace.io/address/0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD)

---

## Structure

```
├── src/
│   └── CombinderReactor.sol
├── scripts/
│   ├── deploy.js
│   ├── post-deploy.js
│   └── export-abi.js
├── test/
│   └── CombinderReactor.test.js
├── abi/
│   └── CombinderReactor.json
├── hardhat.config.js
└── package.json
```

---

## Setup

```bash
npm install
```

---

## Commands

| Command | Description |
|---------|----------------|
| `npm run compile` | Compile contracts |
| `npm run build` | Compile + export ABI |
| `npm run deploy:testnet` | Deploy to Avalanche Fuji |
| `npm run deploy:mainnet` | Deploy to Avalanche C-Chain |
| `npm run post-deploy` | Run setCombinder/addGame on existing contract |
| `npm test` | Run unit tests |

---

## Deployment

### 1. Configure `.env`

```bash
PRIVATE_KEY=0x...              # Deployer wallet (needs AVAX for gas)
BACKEND_WALLET=0x...           # Oracle wallet (gets COMBINDER_ROLE)
# GAME_ADDRESSES=0x...,0x...  # Optional: comma-separated game addresses
```

### 2. Deploy

```bash
npm run deploy:testnet
```

The deploy script automatically:
- Deploys CombinderReactor
- Calls `setCombinder(BACKEND_WALLET)` (defaults to deployer if unset)
- Calls `addGame` for each address in `GAME_ADDRESSES`

### 3. Backend config

```bash
COMBINDER_CONTRACT_ADDRESS=0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD
AVALANCHE_BACKEND_PRIVATE_KEY=...  # Wallet with COMBINDER_ROLE
```

### 4. Post-deploy (optional)

```bash
CONTRACT_ADDRESS=0x... BACKEND_WALLET=0x... GAME_ADDRESSES=0x1,0x2 npm run post-deploy
```

---

## Data Format

| Field | Format | Example |
|-------|--------|---------|
| `greenKwhScaled` | 3 decimals | 1500 = 1.5 kWh |
| `deviceId` | `keccak256(deviceUuid)` | bytes32 |
| `userWallet` | EVM address | `0x...` |

---

## Contract Interface

### Oracle (Combinder)

```solidity
function recordGreenEnergy(
    address userWallet,
    bytes32 deviceId,
    uint256 greenKwhScaled  // 1500 = 1.5 kWh
) external;
```

### Games

```solidity
function recordActivity(
    address userWallet,
    uint256 activityAmount,  // e.g. minutes played
    bytes32 activityType     // e.g. keccak256("game_session")
) external;
```

### Views

```solidity
function balanceOf(address account) external view returns (uint256);
function getGreenEnergyTotal(address user) external view returns (uint256);
```

### Admin

```solidity
function setCombinder(address combinder) external;
function revokeCombinder(address combinder) external;
function addGame(address game) external;
function removeGame(address game) external;
```

---

## Verification

Verify on Snowtrace:

```bash
# Add SNOWTRACE_API_KEY to .env (get free at https://snowtrace.io/apis)
npx hardhat verify --network avalancheTestnet 0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD
```

---

## Game Developer Guide

Complete documentation for game developers integrating with the SPARC Reactor.

### 1. Registering Your Game

To call `recordActivity` on the contract, your game wallet must have `GAME_ROLE`.

**Step 1: Create a dedicated wallet**

- Create an Avalanche C-Chain wallet (EVM address) for your game
- This wallet will sign transactions when recording player activity
- **Never use a player wallet** – use a server-side game wallet

**Step 2: Request registration**

- Contact Combinder (e.g. via [Combinder](https://combinder.com) or your integration contact)
- Provide:
  - Your game’s **Avalanche wallet address** (0x + 40 hex chars)
  - Game name, website, and any listing info

**Step 3: On-chain registration**

- The contract owner calls `addGame(YOUR_GAME_WALLET_ADDRESS)` on the CombinderReactor contract
- After that, your wallet can call `recordActivity`

**Revocation:** The owner can call `removeGame(game)` to revoke access at any time.

---

### 2. Activity Data – What to Send

When a user plays your game, call `recordActivity` with:

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `userWallet` | `address` | Player’s Avalanche wallet (EVM) | `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb` |
| `activityAmount` | `uint256` | Activity units (e.g. minutes played) | `60` (60 minutes) |
| `activityType` | `bytes32` | Hash of activity type string | `keccak256("game_session")` |

**Activity amount:**

- **Recommended:** Playtime in **minutes** (integer)
- Example: 45 minutes → `activityAmount = 45`
- You can use other units (e.g. sessions, rounds) if you document them consistently
- Must be ≥ 1; avoid 0

**Activity type:**

- Use `keccak256` of a UTF-8 string to categorize activity
- Common values:
  - `keccak256("game_session")` – general play session
  - `keccak256("match")` – completed match
  - `keccak256("quest")` – quest completion
- Use the same string for the same type across calls

**User wallet:**

- Must be the same Avalanche address the user has linked in Combinder
- Users link their wallet in Combinder or in your game; use that address consistently

---

### 3. What Combinder Sends (Green Energy)

Combinder backend (oracle) pushes green energy via `recordGreenEnergy`:

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `userWallet` | `address` | User’s Avalanche wallet | `0x...` |
| `deviceId` | `bytes32` | `keccak256(deviceUuid)` | bytes32 |
| `greenKwhScaled` | `uint256` | Green kWh × 1000 (3 decimals) | 1500 = 1.5 kWh |

**Format:** `greenKwhScaled` uses 3 decimals: 1500 = 1.5 kWh, 1000 = 1 kWh.

---

### 4. Reward Calculation (On-Chain)

**A. Green energy rewards**

- **Formula:** `sparcsToMint = greenKwhScaled × 1e18`
- **Conversion:** 1 Green kWh = 1,000 SPARCs (18 decimals)
- **Example:** 1.5 kWh (1500 scaled) → 1,500 SPARCs minted

```
greenKwhScaled = 1500  (1.5 kWh)
sparcsToMint = 1500 × 1e18 = 1,500 SPARCs (raw: 1500e18)
```

- Minting happens when `recordGreenEnergy` is called.

**B. Activity rewards (no bonus by default)**

- `recordActivity` **does not mint SPARCs** when `activityBonusBps == 0` (default)
- It only updates `activityTotal` for the user
- Activity is used for analytics and optional bonus logic

**C. Activity bonus (when enabled)**

- Owner can set `activityBonusBps` via `setActivityBonusBps(bps)`
- If `activityBonusBps > 0` and the user has `greenKwhTotal > 0`, the contract mints bonus SPARCs:

```
bonus = (activityAmount × greenKwhTotal[user] × activityBonusBps) / (10000 × 1000)
minted = bonus × 1e18  (SPARCs with 18 decimals)
```

- `activityBonusBps` is in basis points (100 = 1%, 1000 = 10%)
- `greenKwhTotal` is in scaled units (3 decimals)
- Example: `activityAmount=60`, `greenKwhTotal=1500`, `activityBonusBps=100`:
  - `bonus = (60 × 1500 × 100) / 10000000 = 0.9`
  - Mints 0.9 SPARCs (0.9 × 1e18 raw)

---

### 5. Integration Example (ethers v6)

```javascript
const { ethers } = require("ethers");

const CONTRACT_ADDRESS = "0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD";
const RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";

const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(process.env.GAME_PRIVATE_KEY, provider);

const abi = ["function recordActivity(address,uint256,bytes32) external"];
const reactor = new ethers.Contract(CONTRACT_ADDRESS, abi, wallet);

async function recordPlaySession(userWallet, minutesPlayed) {
  const activityType = ethers.keccak256(ethers.toUtf8Bytes("game_session"));
  const tx = await reactor.recordActivity(userWallet, minutesPlayed, activityType);
  await tx.wait();
  console.log("Activity recorded:", tx.hash);
}

// Example: user played 45 minutes
await recordPlaySession("0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb", 45);
```

---

### 6. Environment Variables (Game Backend)

```bash
AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc   # Fuji
# AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc      # Mainnet
AVALANCHE_CHAIN_ID=43113   # 43114 for mainnet
COMBINDER_CONTRACT_ADDRESS=0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD
GAME_PRIVATE_KEY=0x...     # Wallet with GAME_ROLE (must be added via addGame)
```

---

### 7. Summary

| Flow | Who | Function | Effect |
|------|-----|----------|--------|
| Green energy | Combinder backend | `recordGreenEnergy` | Mints SPARCs: 1 kWh = 1,000 SPARCs |
| Activity | Game | `recordActivity` | Updates activityTotal; optional bonus mint if `activityBonusBps > 0` |
| User balance | Anyone | `balanceOf(user)` | User’s total SPARC balance |

**ABI:** `abi/CombinderReactor.json`

---

## Validate On-Chain

```bash
# With cast (Foundry)
cast call 0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD \
  "greenKwhTotal(address)(uint256)" <WALLET> \
  --rpc-url https://api.avax-test.network/ext/bc/C/rpc

cast call 0x4b6853C500D68cd39B9972CF827e1b6D3a4513dD \
  "balanceOf(address)(uint256)" <WALLET> \
  --rpc-url https://api.avax-test.network/ext/bc/C/rpc
```

---

## License

MIT
