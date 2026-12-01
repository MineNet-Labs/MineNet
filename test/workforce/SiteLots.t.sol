// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

import {SiteTeamFixture} from "test/utils/SiteTeamFixture.sol";
import {StaffLib} from "src/workforce/libraries/StaffLib.sol";
import {SiteOpsLib} from "src/workforce/libraries/SiteOpsLib.sol";
import {PassportLib} from "src/traceability/libraries/PassportLib.sol";
import {TraceLib} from "src/traceability/libraries/TraceLib.sol";
import {InspectionLib} from "src/compliance/libraries/InspectionLib.sol";
import {SupplyChainLib} from "src/traceability/libraries/SupplyChainLib.sol";

/**
 * @notice Lots are registered at the mine site by its staff (`REGISTER_LOTS`), cleared through internal QC by the
 * site inspector (`CLEAR_LOTS`, never the registrar), and only then can the owner request an independent
 * inspection.
 */
contract SiteLotsTest is SiteTeamFixture {
    uint128 constant QTY = 50_000; // grams
    uint16 constant GRADE = 6_500; // 65.00%
    uint256 private _nonce;

    function setUp() public virtual override {
        super.setUp();
        vm.startPrank(admin);
        passport.setModule(address(siteOps), true);
        supplyChain.setModule(address(siteOps), true);
        tags.setSealBinder(address(siteOps));
        siteOps.setLotModules(passport, supplyChain, tags);
        inspections.setSiteQc(siteOps);
        vm.stopPrank();
        _extract(site, TIN, 10_000_000);
    }

    /*//////////////////////////////////////////////////////////////
                                 HELPERS
    //////////////////////////////////////////////////////////////*/

    function _seals(uint256 n) internal returns (bytes32[] memory s) {
        s = new bytes32[](n);
        for (uint256 i; i < n; ++i) {
            s[i] = keccak256(abi.encode("seal", ++_nonce));
        }
    }

    function _registerAtSite(address staff) internal returns (uint256 id) {
        vm.prank(staff);
        id = siteOps.registerLotAtSite(miner, keccak256(abi.encode("site-lot", ++_nonce)), TIN, QTY, site, H, _seals(3));
    }

    function _clear(uint256 id, bool cleared) internal {
        vm.prank(inspW);
        siteOps.clearLotAtSite(id, cleared, QTY, GRADE, H, H);
    }

    /*//////////////////////////////////////////////////////////////
                              REGISTRATION
    //////////////////////////////////////////////////////////////*/

    function test_RegisterAtSite_MintsToCompanyAndBindsSeals(uint8 rawSeals) public {
        uint256 n = bound(rawSeals, 1, SiteOpsLib.MAX_SEALS);
        bytes32[] memory seals = _seals(n);
        vm.prank(mgrW);
        uint256 id = siteOps.registerLotAtSite(miner, keccak256("lot-a"), TIN, QTY, site, H, seals);

        assertEq(passport.ownerOf(id), miner);
        assertEq(passport.custodianOf(id), miner);
        assertEq(passport.siteOf(id), site);
        assertEq(siteOps.registrarOf(id), mgrW);
        assertEq(tags.sealCount(id), n);
        assertEq(tags.tagOf(id), seals[0]);
        (uint256 tokenId, bool active,) = tags.verifyTag(seals[n - 1]);
        assertEq(tokenId, id);
        assertTrue(active);
    }

    function test_RevertWhen_NotSiteStaffRegisters(address caller) public {
        vm.assume(caller != mgrW);
        vm.prank(caller);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__NotSiteStaff.selector, caller, site));
        siteOps.registerLotAtSite(miner, keccak256("lot-b"), TIN, QTY, site, H, _seals(1));
    }

    function test_RevertWhen_InspectorRegisters() public {
        // The site inspector holds CLEAR_LOTS, not REGISTER_LOTS.
        vm.prank(inspW);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__NotSiteStaff.selector, inspW, site));
        siteOps.registerLotAtSite(miner, keccak256("lot-c"), TIN, QTY, site, H, _seals(1));
    }

    function test_RevertWhen_CompanyOfAnotherOrganisation() public {
        vm.prank(mgrW);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__WrongCompany.selector, buyer, site));
        siteOps.registerLotAtSite(buyer, keccak256("lot-d"), TIN, QTY, site, H, _seals(1));
    }

    function test_RevertWhen_SealCountOutOfRange(uint16 rawCount) public {
        uint256 n = rawCount % 2 == 0 ? 0 : bound(rawCount, SiteOpsLib.MAX_SEALS + 1, SiteOpsLib.MAX_SEALS + 50);
        bytes32[] memory seals = _seals(n);
        vm.prank(mgrW);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__InvalidSeals.selector, n));
        siteOps.registerLotAtSite(miner, keccak256("lot-e"), TIN, QTY, site, H, seals);
    }

    function test_RevertWhen_SealAlreadyUsed() public {
        bytes32[] memory seals = _seals(2);
        vm.prank(mgrW);
        siteOps.registerLotAtSite(miner, keccak256("lot-f"), TIN, QTY, site, H, seals);
        vm.prank(mgrW);
        vm.expectRevert(abi.encodeWithSelector(TraceLib.LotTagRegistry__TagUsed.selector, seals[0]));
        siteOps.registerLotAtSite(miner, keccak256("lot-g"), TIN, QTY, site, H, seals);
    }

    function test_RevertWhen_ModuleRegisterCalledDirectly(address caller) public {
        vm.assume(!passport.isModule(caller)); // any registered module (siteOps, supply chain, tags...) may call it
        vm.prank(caller);
        vm.expectRevert(abi.encodeWithSelector(PassportLib.LotPassport__NotModule.selector, caller));
        passport.moduleRegister(miner, keccak256("lot-h"), TIN, QTY, site, H);
    }

    /*//////////////////////////////////////////////////////////////
                                 SITE QC
    //////////////////////////////////////////////////////////////*/

    function test_ClearAtSite_RecordsWeighingAndUnlocksInspection() public {
        uint256 id = _registerAtSite(mgrW);
        uint256 before = supplyChain.checkpointCount(id);
        _clear(id, true);

        SiteOpsLib.LotQc memory qc = siteOps.lotQc(id);
        assertEq(uint8(qc.result), uint8(SiteOpsLib.QcResult.Cleared));
        assertEq(qc.inspector, inspW);
        assertEq(qc.scaleQty, QTY);
        assertTrue(siteOps.isClearedAtSite(id));
        assertEq(supplyChain.checkpointCount(id), before + 1);
        assertEq(uint8(supplyChain.getCheckpoint(id, before).cpType), uint8(SupplyChainLib.CheckpointType.Weighing));

        // The owner can now get an independent inspection, and the lot becomes Inspected.
        _assignTo(id, inspector);
        vm.prank(inspector);
        passport.submitInspection(id, true, H);
        assertEq(uint8(passport.getLot(id).status), uint8(PassportLib.LotStatus.Inspected));
    }

    function test_RevertWhen_OwnerRequestsInspectionBeforeQc() public {
        uint256 id = _registerAtSite(mgrW);
        vm.prank(miner);
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__NotClearedAtSite.selector, id));
        inspections.requestInspection(id);
    }

    function test_RegulatorCanInspectUnannouncedBeforeQc() public {
        uint256 id = _registerAtSite(mgrW);
        vm.prank(regulator);
        inspections.requestInspection(id); // does not revert
    }

    function test_RevertWhen_HqRegisteredLotNotCleared() public {
        // A lot the company account registered itself still needs site QC before an owner-requested inspection.
        uint256 id = _register(QTY);
        vm.prank(miner);
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__NotClearedAtSite.selector, id));
        inspections.requestInspection(id);
    }

    function test_HeldThenCleared() public {
        uint256 id = _registerAtSite(mgrW);
        _clear(id, false);
        assertEq(uint8(siteOps.lotQc(id).result), uint8(SiteOpsLib.QcResult.Held));
        assertFalse(siteOps.isClearedAtSite(id));
        _clear(id, true);
        assertTrue(siteOps.isClearedAtSite(id));
    }

    function test_RevertWhen_ClearedTwice() public {
        uint256 id = _registerAtSite(mgrW);
        _clear(id, true);
        vm.prank(inspW);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__QcClosed.selector, id));
        siteOps.clearLotAtSite(id, true, QTY, GRADE, H, H);
    }

    function test_RevertWhen_RegistrarClears() public {
        // A custom role holding both permissions still cannot clear what it registered.
        vm.startPrank(miner);
        workforce.defineRole("TRACE_OFFICER", StaffLib.REGISTER_LOTS | StaffLib.CLEAR_LOTS);
        workforce.assignRole(SUP, "TRACE_OFFICER", false);
        vm.stopPrank();
        uint256 id = _registerAtSite(supW);
        vm.prank(supW);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__RegistrarCannotClear.selector, id, supW));
        siteOps.clearLotAtSite(id, true, QTY, GRADE, H, H);
    }

    function test_RevertWhen_NotSiteInspectorClears(address caller) public {
        vm.assume(caller != inspW);
        uint256 id = _registerAtSite(mgrW);
        vm.prank(caller);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__NotSiteStaff.selector, caller, site));
        siteOps.clearLotAtSite(id, true, QTY, GRADE, H, H);
    }

    function test_RevertWhen_InvalidQc(uint128 scaleQty, uint16 gradeBps, bytes32 reportHash) public {
        vm.assume(scaleQty == 0 || reportHash == bytes32(0) || gradeBps > 10_000);
        uint256 id = _registerAtSite(mgrW);
        vm.prank(inspW);
        vm.expectRevert(SiteOpsLib.SiteOperations__InvalidQc.selector);
        siteOps.clearLotAtSite(id, true, scaleQty, gradeBps, reportHash, H);
    }

    /*//////////////////////////////////////////////////////////////
                                 WIRING
    //////////////////////////////////////////////////////////////*/

    function test_RevertWhen_LotModulesSetTwice() public {
        vm.prank(admin);
        vm.expectRevert(SiteOpsLib.SiteOperations__LotModules.selector);
        siteOps.setLotModules(passport, supplyChain, tags);
    }

    function test_RevertWhen_NonAdminSetsLotModules(address caller) public {
        vm.assume(caller != admin);
        vm.prank(caller);
        vm.expectRevert(abi.encodeWithSelector(SiteOpsLib.SiteOperations__NotAdmin.selector, caller));
        siteOps.setLotModules(passport, supplyChain, tags);
    }
}
