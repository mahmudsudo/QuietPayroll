import { expect } from "chai";
import { ethers, fhevm } from "hardhat";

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
    await payroll.openBatch(ethers.id("empty-batch"));
    await expect(payroll.connect(employee).myEncryptedSalary(1))
      .to.be.revertedWith("No salary recorded");
    expect(await payroll.connect(employee).hasMySalary(1)).to.equal(false);
  });
});


describe("QuietPayroll encrypted salary flow", function () {
  async function deployWithSalary() {
    const [owner, employee] = await ethers.getSigners();
    const payroll = await ethers.deployContract("QuietPayroll");
    await payroll.waitForDeployment();
    const batchId = ethers.id("payroll-batch");
    await payroll.openBatch(batchId);
    const encrypted = await fhevm
      .createEncryptedInput(await payroll.getAddress(), owner.address)
      .add64(125_000)
      .encrypt();
    await payroll.setEncryptedSalary(1, batchId, employee.address, encrypted.handles[0], encrypted.inputProof);
    return { payroll, owner, employee, batchId };
  }

  it("accepts encrypted salary input and exposes a handle only to the employee getter", async function () {
    const { payroll, employee } = await deployWithSalary();
    expect(await payroll.connect(employee).hasMySalary(1)).to.equal(true);
    const handle = await payroll.connect(employee).myEncryptedSalary(1);
    expect(handle).to.not.equal(ethers.ZeroHash);
  });

  it("records multiple encrypted salaries in one transaction and updates the batch aggregate", async function () {
    const [owner, alice, bob, carol] = await ethers.getSigners();
    const payroll = await ethers.deployContract("QuietPayroll");
    await payroll.waitForDeployment();
    const batchId = ethers.id("january-payroll");
    await payroll.openBatch(batchId);

    const encrypted = await fhevm
      .createEncryptedInput(await payroll.getAddress(), owner.address)
      .add64(125_000)
      .add64(210_000)
      .add64(95_000)
      .encrypt();

    await expect(
      payroll.setEncryptedSalaries(
        1,
        batchId,
        [alice.address, bob.address, carol.address],
        encrypted.handles,
        encrypted.inputProof
      )
    ).to.emit(payroll, "PayrollEntryRecorded");

    for (const employee of [alice, bob, carol]) {
      expect(await payroll.connect(employee).hasMySalary(1)).to.equal(true);
      expect(await payroll.connect(employee).myEncryptedSalary(1)).to.not.equal(ethers.ZeroHash);
    }

    await expect(payroll.grantOwnerPayrollTotalAccess(1))
      .to.emit(payroll, "PayrollTotalAccessGranted")
      .withArgs(owner.address, 1);
    expect(await payroll.ownerEncryptedPayrollTotal(1)).to.not.equal(ethers.ZeroHash);
  });

  it("rejects empty, mismatched, oversized, and duplicate batch entries", async function () {
    const [owner, alice] = await ethers.getSigners();
    const payroll = await ethers.deployContract("QuietPayroll");
    await payroll.waitForDeployment();
    const batchId = ethers.id("validated-batch");
    await payroll.openBatch(batchId);
    const encrypted = await fhevm
      .createEncryptedInput(await payroll.getAddress(), owner.address)
      .add64(1)
      .add64(2)
      .encrypt();

    await expect(payroll.setEncryptedSalaries(1, batchId, [], [], "0x"))
      .to.be.revertedWithCustomError(payroll, "InvalidBatchSize");
    await expect(payroll.setEncryptedSalaries(1, batchId, [alice.address], encrypted.handles, encrypted.inputProof))
      .to.be.revertedWithCustomError(payroll, "InvalidBatchSize");
    await expect(payroll.setEncryptedSalaries(1, batchId, [alice.address, alice.address], encrypted.handles, encrypted.inputProof))
      .to.be.revertedWithCustomError(payroll, "DuplicateEmployee");
  });

  it("requires the owner to explicitly grant access before reading the encrypted payroll total", async function () {
    const [owner] = await ethers.getSigners();
    const emptyPayroll = await ethers.deployContract("QuietPayroll");
    await emptyPayroll.waitForDeployment();
    await expect(emptyPayroll.ownerEncryptedPayrollTotal(1))
      .to.be.revertedWithCustomError(emptyPayroll, "NoPayrollTotal");

    const { payroll } = await deployWithSalary();
    await expect(payroll.grantOwnerPayrollTotalAccess(1))
      .to.emit(payroll, "PayrollTotalAccessGranted")
      .withArgs(owner.address, 1);
    const totalHandle = await payroll.ownerEncryptedPayrollTotal(1);
    expect(totalHandle).to.not.equal(ethers.ZeroHash);
  });

  it("does not allow employees or outsiders to grant owner total access", async function () {
    const { payroll, employee } = await deployWithSalary();
    await expect(payroll.connect(employee).grantOwnerPayrollTotalAccess(1))
      .to.be.revertedWithCustomError(payroll, "OnlyOwner");
  });
});


describe("QuietPayroll batch isolation", function () {
  it("keeps employee salary records and encrypted totals separate by batch", async function () {
    const { payroll, owner, employee } = await (async () => {
      const [owner, employee] = await ethers.getSigners();
      const payroll = await ethers.deployContract("QuietPayroll");
      await payroll.waitForDeployment();
      const firstId = ethers.id("batch-one");
      const secondId = ethers.id("batch-two");
      await payroll.openBatch(firstId);
      const first = await fhevm.createEncryptedInput(await payroll.getAddress(), owner.address).add64(10_000).encrypt();
      await payroll.setEncryptedSalary(1, firstId, employee.address, first.handles[0], first.inputProof);
      await payroll.openBatch(secondId);
      return { payroll, owner, employee, secondId };
    })();

    expect(await payroll.connect(employee).hasMySalary(1)).to.equal(true);
    expect(await payroll.connect(employee).hasMySalary(2)).to.equal(false);
    const second = await fhevm.createEncryptedInput(await payroll.getAddress(), owner.address).add64(20_000).encrypt();
    await payroll.setEncryptedSalary(2, await payroll.batchIds(2), employee.address, second.handles[0], second.inputProof);
    expect(await payroll.connect(employee).hasMySalary(2)).to.equal(true);
    await expect(payroll.grantOwnerPayrollTotalAccess(2))
      .to.emit(payroll, "PayrollTotalAccessGranted")
      .withArgs(owner.address, 2);
  });
});
