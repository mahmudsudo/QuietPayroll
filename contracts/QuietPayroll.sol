// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title QuietPayroll
 * @notice Confidential salary ledger. Employee identities and batch membership
 * are public; salary values and the aggregate payroll total are encrypted.
 * @dev Records encrypted amounts only. It does not transfer tokens or prove
 * payroll funding. Unaudited hackathon prototype.
 */
contract QuietPayroll is ZamaEthereumConfig {
    address public immutable owner;
    uint256 public batchCount;

    mapping(uint256 batchNumber => bytes32 batchId) public batchIds;
    mapping(address employee => euint64 salary) private _salary;
    mapping(address employee => bool exists) private _hasSalary;
    euint64 private _encryptedPayrollTotal;
    bool private _hasPayrollTotal;

    event PayrollBatchOpened(uint256 indexed batchNumber, bytes32 indexed batchId);
    event PayrollTotalAccessGranted(address indexed owner);
    event PayrollEntryRecorded(
        uint256 indexed batchNumber,
        bytes32 indexed batchId,
        address indexed employee,
        bytes32 encryptedSalaryHandle
    );

    error OnlyOwner();
    error ZeroEmployee();
    error InvalidBatch();
    error NoPayrollTotal();

    modifier onlyOwner() {
        if (msg.sender != owner) revert OnlyOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function openBatch(bytes32 batchId) external onlyOwner returns (uint256 number) {
        number = ++batchCount;
        batchIds[number] = batchId;
        emit PayrollBatchOpened(number, batchId);
    }

    /**
     * @notice Replace an employee's encrypted salary and update encrypted total.
     * @dev Input is encrypted off-chain for this contract and accompanied by
     *      its FHE input proof. Only the employee and contract receive ACL access.
     */
    function setEncryptedSalary(
        uint256 batchNumber,
        bytes32 batchId,
        address employee,
        externalEuint64 encryptedAmount,
        bytes calldata inputProof
    ) external onlyOwner returns (euint64 salaryHandle) {
        if (employee == address(0)) revert ZeroEmployee();
        if (batchNumber == 0 || batchNumber > batchCount || batchIds[batchNumber] != batchId) {
            revert InvalidBatch();
        }

        euint64 newSalary = FHE.fromExternal(encryptedAmount, inputProof);
        FHE.allowThis(newSalary);
        FHE.allow(newSalary, employee);

        euint64 total = _hasPayrollTotal ? _encryptedPayrollTotal : FHE.asEuint64(0);
        if (_hasSalary[employee]) {
            total = FHE.sub(total, _salary[employee]);
        }
        _encryptedPayrollTotal = FHE.add(total, newSalary);
        _hasPayrollTotal = true;
        FHE.allowThis(_encryptedPayrollTotal);

        _salary[employee] = newSalary;
        _hasSalary[employee] = true;

        emit PayrollEntryRecorded(batchNumber, batchId, employee, euint64.unwrap(newSalary));
        return newSalary;
    }

    function myEncryptedSalary() external view returns (euint64) {
        require(_hasSalary[msg.sender], "No salary recorded");
        return _salary[msg.sender];
    }

    function hasMySalary() external view returns (bool) {
        return _hasSalary[msg.sender];
    }

    /**
     * @notice Grant the payroll owner ACL access to decrypt the encrypted aggregate.
     * @dev This is an explicit, auditable opt-in. The aggregate remains encrypted on-chain.
     */
    function grantOwnerPayrollTotalAccess() external onlyOwner returns (euint64) {
        if (!_hasPayrollTotal) revert NoPayrollTotal();
        FHE.allow(_encryptedPayrollTotal, msg.sender);
        emit PayrollTotalAccessGranted(msg.sender);
        return _encryptedPayrollTotal;
    }

    function ownerEncryptedPayrollTotal() external view onlyOwner returns (euint64) {
        if (!_hasPayrollTotal) revert NoPayrollTotal();
        return _encryptedPayrollTotal;
    }
}
