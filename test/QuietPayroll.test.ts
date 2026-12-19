import { expect } from "chai";
import { ethers } from "hardhat";

describe("QuietPayroll", function () {
  async function deploy() {
    const [owner, employee, outsider] = await ethers.getSigners();
    const payroll = await ethers.deployContract("QuietPayroll");
    await payroll.waitForDeployment();
    return { payroll, owner, employee, outsider };
  }

  it("assigns ownership to the deployer and starts with no batches", async function () {
    const { payroll, owner } = await deploy();
    expect(await payroll.owner()).to.equal(owner.address);
    expect(await payroll.batchCount()).to.equal(0n);
  });

  it("opens public metadata batches without exposing payroll values", async function () {
    const { payroll } = await deploy();
    const batchId = ethers.id("december-2026");
    await expect(payroll.openBatch(batchId))
      .to.emit(payroll, "PayrollBatchOpened")
      .withArgs(1n, batchId);
    expect(await payroll.batchCount()).to.equal(1n);
    expect(await payroll.batchIds(1)).to.equal(batchId);
  });

  it("restricts batch creation to the owner", async function () {
    const { payroll, outsider } = await deploy();
    await expect(payroll.connect(outsider).openBatch(ethers.id("unauthorized")))
      .to.be.revertedWithCustomError(payroll, "OnlyOwner");
  });

  it("rejects a mismatched batch identifier before parsing encrypted input", async function () {
    const { payroll, employee } = await deploy();
    const batchId = ethers.id("approved-batch");
    await payroll.openBatch(batchId);
    await expect(
      payroll.setEncryptedSalary(1, ethers.id("wrong-batch"), employee.address, ethers.ZeroHash, "0x")
    ).to.be.revertedWithCustomError(payroll, "InvalidBatch");
  });

  it("rejects the zero address as an employee", async function () {
    const { payroll } = await deploy();
    const batchId = ethers.id("approved-batch");
    await payroll.openBatch(batchId);
    await expect(
      payroll.setEncryptedSalary(1, batchId, ethers.ZeroAddress, ethers.ZeroHash, "0x")
    ).to.be.revertedWithCustomError(payroll, "ZeroEmployee");
  });

  it("does not expose another employee's salary handle through the caller getter", async function () {
    const { payroll, employee } = await deploy();
    await expect(payroll.connect(employee).myEncryptedSalary())
      .to.be.revertedWith("No salary recorded");
    expect(await payroll.connect(employee).hasMySalary()).to.equal(false);
  });
});
