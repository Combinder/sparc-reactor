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

## Game Developer Integration

1. **Get authorized:** Contact Combinder to add your game via `addGame(YOUR_WALLET)`
2. **Record activity:** Call `recordActivity(userWallet, amount, activityType)`
3. **Read balance:** Call `balanceOf(userWallet)` to show SPARC balance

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
