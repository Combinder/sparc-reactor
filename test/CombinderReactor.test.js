const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CombinderReactor", function () {
  let reactor;
  let owner;
  let combinder;
  let game;
  let user;

  beforeEach(async function () {
    [owner, combinder, game, user] = await ethers.getSigners();

    const CombinderReactor = await ethers.getContractFactory("CombinderReactor");
    reactor = await CombinderReactor.deploy();
    await reactor.waitForDeployment();

    await reactor.setCombinder(combinder.address);
    await reactor.addGame(game.address);
  });

  describe("recordGreenEnergy", function () {
    it("should mint SPARCs: 1.5 kWh = 1500 SPARCs", async function () {
      const deviceId = ethers.keccak256(ethers.toUtf8Bytes("device-123"));
      const greenKwhScaled = 1500; // 1.5 kWh

      await reactor.connect(combinder).recordGreenEnergy(user.address, deviceId, greenKwhScaled);

      expect(await reactor.balanceOf(user.address)).to.equal(1500n * 10n ** 18n);
      expect(await reactor.greenKwhTotal(user.address)).to.equal(1500n);
    });

    it("should accumulate green kWh across calls", async function () {
      const deviceId = ethers.keccak256(ethers.toUtf8Bytes("device-123"));

      await reactor.connect(combinder).recordGreenEnergy(user.address, deviceId, 1000);
      await reactor.connect(combinder).recordGreenEnergy(user.address, deviceId, 500);

      expect(await reactor.greenKwhTotal(user.address)).to.equal(1500n);
      expect(await reactor.balanceOf(user.address)).to.equal(1500n * 10n ** 18n);
    });

    it("should reject non-Combinder caller", async function () {
      const deviceId = ethers.keccak256(ethers.toUtf8Bytes("device-123"));
      await expect(
        reactor.connect(user).recordGreenEnergy(user.address, deviceId, 1000)
      ).to.be.revertedWithCustomError(reactor, "AccessControlUnauthorizedAccount");
    });

    it("should reject zero address", async function () {
      const deviceId = ethers.keccak256(ethers.toUtf8Bytes("device-123"));
      await expect(
        reactor.connect(combinder).recordGreenEnergy(ethers.ZeroAddress, deviceId, 1000)
      ).to.be.revertedWith("Invalid wallet");
    });
  });

  describe("recordActivity", function () {
    it("should record activity", async function () {
      const activityType = ethers.keccak256(ethers.toUtf8Bytes("game_session"));

      await reactor.connect(game).recordActivity(user.address, 60, activityType);

      expect(await reactor.activityTotal(user.address)).to.equal(60n);
    });

    it("should reject non-Game caller", async function () {
      const activityType = ethers.keccak256(ethers.toUtf8Bytes("game_session"));
      await expect(
        reactor.connect(user).recordActivity(user.address, 60, activityType)
      ).to.be.revertedWithCustomError(reactor, "AccessControlUnauthorizedAccount");
    });

    it("should reject zero address", async function () {
      const activityType = ethers.keccak256(ethers.toUtf8Bytes("game_session"));
      await expect(
        reactor.connect(game).recordActivity(ethers.ZeroAddress, 60, activityType)
      ).to.be.revertedWith("Invalid wallet");
    });
  });

  describe("getGreenEnergyTotal", function () {
    it("should return stored green kWh", async function () {
      const deviceId = ethers.keccak256(ethers.toUtf8Bytes("device-123"));
      await reactor.connect(combinder).recordGreenEnergy(user.address, deviceId, 2500);

      expect(await reactor.getGreenEnergyTotal(user.address)).to.equal(2500n);
    });
  });

  describe("role management", function () {
    it("should allow owner to revoke combinder", async function () {
      await reactor.revokeCombinder(combinder.address);
      const deviceId = ethers.keccak256(ethers.toUtf8Bytes("device-123"));
      await expect(
        reactor.connect(combinder).recordGreenEnergy(user.address, deviceId, 1000)
      ).to.be.revertedWithCustomError(reactor, "AccessControlUnauthorizedAccount");
    });

    it("should allow owner to remove game", async function () {
      await reactor.removeGame(game.address);
      const activityType = ethers.keccak256(ethers.toUtf8Bytes("game_session"));
      await expect(
        reactor.connect(game).recordActivity(user.address, 60, activityType)
      ).to.be.revertedWithCustomError(reactor, "AccessControlUnauthorizedAccount");
    });
  });
});
