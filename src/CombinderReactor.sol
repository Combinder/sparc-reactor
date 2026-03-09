// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title CombinderReactor
 * @notice Rewards users with SPARCs based on green energy consumption and gaming activity.
 * - Combinder backend pushes green energy data via recordGreenEnergy()
 * - Game developers push user activity via recordActivity()
 * - Contract mints SPARCs to users based on green kWh + activity
 *
 * Conversion: 1 Green kWh = 1,000 SPARCs (integer)
 */
contract CombinderReactor is ERC20, Ownable, AccessControl {
    bytes32 public constant COMBINDER_ROLE = keccak256("COMBINDER_ROLE");
    bytes32 public constant GAME_ROLE = keccak256("GAME_ROLE");

    // 1 Green kWh = 1000 SPARCs (18 decimals: 1e21 per kWh)
    uint256 public constant SPARCS_PER_KWH = 1000 * 1e18;

    // green kWh stored per user (scaled: 3 decimals, e.g. 1500 = 1.5 kWh)
    mapping(address => uint256) public greenKwhTotal;

    // activity units per user (e.g. playtime minutes)
    mapping(address => uint256) public activityTotal;

    // Optional: activity bonus multiplier (e.g. 100 = 1%, 150 = 1.5x)
    uint256 public activityBonusBps = 0; // basis points

    event GreenEnergyRecorded(address indexed user, bytes32 deviceId, uint256 greenKwhScaled);
    event ActivityRecorded(address indexed user, uint256 amount, bytes32 activityType);

    constructor() ERC20("SPARC", "SPARC") Ownable(msg.sender) {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /**
     * @notice Combinder backend records green energy for a user.
     * @param userWallet User's Avalanche wallet address
     * @param deviceId Device identifier (e.g. keccak256 of device UUID)
     * @param greenKwhScaled Green kWh with 3 decimals (1500 = 1.5 kWh)
     */
    function recordGreenEnergy(
        address userWallet,
        bytes32 deviceId,
        uint256 greenKwhScaled
    ) external onlyRole(COMBINDER_ROLE) {
        require(userWallet != address(0), "Invalid wallet");
        greenKwhTotal[userWallet] += greenKwhScaled;

        // Mint SPARCs: greenKwhScaled is in 1/1000 kWh, so 1 unit = 0.001 kWh = 1 SPARC
        uint256 sparcsToMint = greenKwhScaled * 1e18; // 18 decimals for ERC20
        _mint(userWallet, sparcsToMint);

        emit GreenEnergyRecorded(userWallet, deviceId, greenKwhScaled);
    }

    /**
     * @notice Game developer records user activity (e.g. playtime).
     * Rewards can be boosted based on activity + existing green energy.
     * @param userWallet User's Avalanche wallet address
     * @param activityAmount Activity units (e.g. minutes played)
     * @param activityType Type of activity (e.g. keccak256("game_session"))
     */
    function recordActivity(
        address userWallet,
        uint256 activityAmount,
        bytes32 activityType
    ) external onlyRole(GAME_ROLE) {
        require(userWallet != address(0), "Invalid wallet");
        activityTotal[userWallet] += activityAmount;

        // Optional: mint bonus SPARCs for activity during green periods
        // For MVP: no extra mint here; green energy already minted via recordGreenEnergy
        // Games can implement custom logic (e.g. activity * greenKwhTotal * multiplier)
        if (activityBonusBps > 0 && greenKwhTotal[userWallet] > 0) {
            uint256 bonus = (activityAmount * greenKwhTotal[userWallet] * activityBonusBps) / (10000 * 1000);
            if (bonus > 0) {
                _mint(userWallet, bonus * 1e18);
            }
        }

        emit ActivityRecorded(userWallet, activityAmount, activityType);
    }

    /**
     * @notice Get user's total green kWh (scaled, 3 decimals)
     */
    function getGreenEnergyTotal(address user) external view returns (uint256) {
        return greenKwhTotal[user];
    }

    /**
     * @notice Set activity bonus in basis points (100 = 1%)
     */
    function setActivityBonusBps(uint256 bps) external onlyOwner {
        activityBonusBps = bps;
    }

    /**
     * @notice Grant Combinder backend permission to call recordGreenEnergy
     */
    function setCombinder(address combinder) external onlyOwner {
        require(combinder != address(0), "Invalid combinder");
        grantRole(COMBINDER_ROLE, combinder);
    }

    /**
     * @notice Revoke Combinder backend permission
     */
    function revokeCombinder(address combinder) external onlyOwner {
        revokeRole(COMBINDER_ROLE, combinder);
    }

    /**
     * @notice Grant game permission to call recordActivity
     */
    function addGame(address game) external onlyOwner {
        require(game != address(0), "Invalid game");
        grantRole(GAME_ROLE, game);
    }

    /**
     * @notice Revoke game permission to call recordActivity
     */
    function removeGame(address game) external onlyOwner {
        revokeRole(GAME_ROLE, game);
    }
}
