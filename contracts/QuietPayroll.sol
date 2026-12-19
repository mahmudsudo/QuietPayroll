// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title QuietPayroll
 * @notice Confidential salary ledger. Employee identities and batch membership
 *         are public; salary values and the aggregate payroll total are encrypted.
 *
 * @dev This contract records confidential payroll values. It does NOT transfer
 *      ERC20/native tokens or prove that an employer has funded the payroll.
 *      It is an unaudited hackathon prototype.
 */
contract QuietPayroll is ZamaEthereumConfig {
    address public immutable owner;
    uint256 public batchCount;

    mapping(address employee => euint64 salary) private _salary;
    mapping(address employee => bool exists) private _hasSalary;
    euint64 private _encryptedPayrollTotal;
    bool private _hasPayrollTotal;

    event PayrollBatchOpened(uint256 indexed batchNumber, bytes32 indexed batchId);
    event PayrollEntryRecorded(
        uint256 indexed batchNumber,
        bytes32 indexed batchId,
        address indexed employee,
        bytes32 encryptedSalaryHandle
    );

    error OnlyOwner();
    error ZeroEmployee();

    modifier onlyOwner() {
        if (msg.sender != owner) revert OnlyOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @notice Start a new public batch. The batch ID is metadata, not a secret.
     */
    function openBatch(bytes32 batchId) external onlyOwner returns (uint256 number) {
        number = ++batchCount;
        emit PayrollBatchOpened(number, batchId);
    }

    /**
     * @notice Record one encrypted salary for an employee.
     * @dev The caller encrypts the uint64 off-chain for this contract and
     *      supplies the FHE input proof. Only the employee and this contract
     *      receive persistent ACL access to the new ciphertext.
     */
    function setEncryptedSalary(
        uint256 batchNumber,
        bytes32 batchId,
        address employee,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) external onlyOwner returns (euint64 salaryHandle) {
        if (employee == address(0)) revert ZeroEmployee();
        if (batchNumber == 0 || batchNumber > batchCount) revert();

        euint64 newSalary = FHE.fromExternal(encryptedAmount, inputProof);
        FHE.allowThis(newSalary);
        FHE.allow(newSalary, employee);

        _salary[employee] = newSalary;
        _hasSalary[employee] = true;

        euint64 previousTotal = _hasPayrollTotal
            ? _encryptedPayrollTotal
            : FHE.asEuint64(0);
        _encryptedPayrollTotal = FHE.add(previousTotal, newSalary);
        _hasPayrollTotal = true;
        FHE.allowThis(_encryptedPayrollTotal);

        emit PayrollEntryRecorded(batchNumber, batchId, employee, euint64.unwrap(newSalary));
        return newSalary;
    }

    /**
     * @notice Return the caller's encrypted salary handle, never plaintext.
     */
    function myEncryptedSalary() external view returns (euint64) {
        require(_hasSalary[msg.sender], "No salary recorded");
        return _salary[msg.sender];
    }

    /**
     * @notice Return whether the caller has a salary entry.
     */
    function hasMySalary() external view returns (bool) {
        return _hasSalary[msg.sender];
    }
}
