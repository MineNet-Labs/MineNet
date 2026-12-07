// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

import {MineNetFixture} from "test/utils/MineNetFixture.sol";
import {InspectionLib} from "src/compliance/libraries/InspectionLib.sol";
import {PassportLib} from "src/traceability/libraries/PassportLib.sol";
import {SiteLib} from "src/compliance/libraries/SiteLib.sol";
import {Roles} from "src/access/libraries/Roles.sol";
import {Actions} from "src/access/libraries/Actions.sol";

/**
 * @title InspectionsTest
 * @notice The inspector rosters and platform assignment: each licensing institution deploys the inspectors that check
 * its own licensees, and operators never choose who inspects their lots or sites.
 */
contract InspectionsTest is MineNetFixture {
    address itsciAgent = makeAddr("itsciAgent"); // traceability field agent (ITSCI)
    address huyeInspector = makeAddr("huyeInspector"); // RMB inspector deployed to another district
    address inHouse = makeAddr("inHouseInspector"); // an inspector employed by the miner itself
    address rraRegulator = makeAddr("rraRegulator"); // Rwanda Revenue Authority: licenses warehouses and customs
    address rraInspector = makeAddr("rraInspector"); // inspector of an inspection body RRA approved
    address rraInspector2 = makeAddr("rraInspector2");

    function setUp() public override {
        super.setUp();
        vm.startPrank(admin);
        registry.onboard(itsciAgent, Roles.INSPECTOR, "org-itsci", H, 0);
        registry.onboard(huyeInspector, Roles.INSPECTOR, "org-inspect", H, 0);
        registry.onboard(inHouse, Roles.INSPECTOR, "org-miner", H, 0);
        registry.onboard(rraRegulator, Roles.REGULATOR, "org-rra", H, 0);
        registry.onboard(rraInspector, Roles.INSPECTOR, "org-rra-insp", H, 0);
        registry.onboard(rraInspector2, Roles.INSPECTOR, "org-rra-insp", H, 0);
        registry.setRoleAuthority(Roles.MINER, "org-rmb");
        registry.setRoleAuthority(Roles.WAREHOUSE, "org-rra");
        vm.stopPrank();
        vm.prank(regulator);
        inspections.setInspectorate("org-itsci", InspectionLib.InspectorateKind.TraceabilityOperator);
        vm.prank(rraRegulator);
        inspections.setInspectorate("org-rra-insp", InspectionLib.InspectorateKind.StateInspectorate);
        _deployTo(rraRegulator, rraInspector, "Rutsiro");
    }

    function _deployTo(address by, address who, string memory district) internal {
        bytes32[] memory coverage = new bytes32[](1);
        coverage[0] = InspectionLib.districtKey(district);
        vm.prank(by);
        inspections.deployInspector(who, coverage);
    }

    // ---------------------------------------------------------------- roster

    function test_Roster_OnlyRegulators() public {
        bytes32[] memory coverage = new bytes32[](1);
        coverage[0] = InspectionLib.NATIONAL;
        vm.prank(miner);
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__NotRegulator.selector, miner));
        inspections.deployInspector(itsciAgent, coverage);

        vm.prank(regulator); // an inspector of an unapproved organisation cannot be deployed
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__InvalidInspector.selector, inHouse));
        inspections.deployInspector(inHouse, coverage);

        vm.prank(regulator); // nor a non-inspector
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__InvalidInspector.selector, buyer));
        inspections.deployInspector(buyer, coverage);

        vm.prank(regulator);
        inspections.deployInspector(itsciAgent, coverage);
        assertTrue(inspections.getInspector(itsciAgent).enrolled);
        assertEq(inspections.inspectorsIn("org-rmb", InspectionLib.NATIONAL).length, 2);
        assertEq(inspections.inspectorsIn("org-rra", InspectionLib.NATIONAL).length, 0);
        assertEq(inspections.getInspector(itsciAgent).authority, bytes32("org-rmb"));
    }

    function test_Roster_EachInstitutionKeepsItsOwn() public {
        vm.prank(regulator); // RMB cannot change an inspection body RRA approved
        vm.expectRevert(
            abi.encodeWithSelector(
                InspectionLib.InspectionRegistry__NotYourInspectorate.selector,
                bytes32("org-rra-insp"),
                bytes32("org-rra")
            )
        );
        inspections.setInspectorate("org-rra-insp", InspectionLib.InspectorateKind.None);

        bytes32[] memory coverage = new bytes32[](1);
        coverage[0] = InspectionLib.NATIONAL;
        vm.prank(regulator); // nor take over, redeploy or remove RRA's inspectors
        vm.expectRevert(
            abi.encodeWithSelector(
                InspectionLib.InspectionRegistry__NotYourInspector.selector, rraInspector, bytes32("org-rra")
            )
        );
        inspections.deployInspector(rraInspector, coverage);
        vm.prank(regulator);
        vm.expectRevert(
            abi.encodeWithSelector(
                InspectionLib.InspectionRegistry__NotYourInspector.selector, rraInspector, bytes32("org-rra")
            )
        );
        inspections.removeInspector(rraInspector, H);

        vm.prank(regulator); // and cannot deploy an inspector of a body it did not approve
        vm.expectRevert(
            abi.encodeWithSelector(InspectionLib.InspectionRegistry__InvalidInspector.selector, rraInspector2)
        );
        inspections.deployInspector(rraInspector2, coverage);

        vm.prank(rraRegulator);
        inspections.removeInspector(rraInspector, H);
        assertFalse(inspections.getInspector(rraInspector).enrolled);
        assertEq(inspections.inspectorsIn("org-rra", InspectionLib.districtKey("Rutsiro")).length, 0);
    }

    function test_InspectionWindow_OnlyTheAdmin() public {
        vm.prank(regulator);
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__NotRegistryAdmin.selector, regulator));
        inspections.setInspectionWindow(3 days);
        vm.prank(admin);
        inspections.setInspectionWindow(3 days);
        assertEq(inspections.inspectionWindow(), 3 days);
    }

    // ---------------------------------------------------------------- licensing institution

    function test_Assignment_FollowsTheRequestersLicensingInstitution() public {
        assertEq(inspections.authorityFor(miner), bytes32("org-rmb"));
        assertEq(inspections.authorityFor(warehouse), bytes32("org-rra"));
        assertEq(inspections.authorityFor(rraRegulator), bytes32("org-rra"));
        assertEq(inspections.authorityFor(transporter), bytes32("org-rmb")); // no transport authority set: default

        uint256 mined = _register(1_000);
        vm.prank(miner); // a miner, licensed by RMB, gets an RMB inspector
        assertEq(inspections.requestInspection(mined), inspector);
        assertEq(inspections.getAssignment(mined).authority, bytes32("org-rmb"));

        uint256 stored = _register(1_000);
        _moveCustody(stored, miner, warehouse);
        vm.prank(warehouse); // a bonded warehouse, licensed by RRA, gets an RRA inspector
        assertEq(inspections.requestInspection(stored), rraInspector);
        assertEq(inspections.getAssignment(stored).authority, bytes32("org-rra"));

        vm.prank(rraInspector);
        passport.submitInspection(stored, true, H);
        assertEq(uint8(passport.getLot(stored).status), uint8(PassportLib.LotStatus.Inspected));
    }

    function test_Assignment_DeclineStaysWithTheSameInstitution() public {
        _deployTo(rraRegulator, rraInspector2, "Rutsiro");
        uint256 id = _register(1_000);
        _moveCustody(id, miner, warehouse);
        vm.prank(warehouse);
        address first = inspections.requestInspection(id);
        vm.prank(first);
        address second = inspections.declineInspection(id, keccak256("conflict"));
        assertTrue(second == rraInspector || second == rraInspector2);
        assertTrue(second != first);
        assertEq(inspections.getAssignment(id).authority, bytes32("org-rra"));
    }

    function test_Assignment_OfficersInspectButNeverTheirOwnOrder() public {
        vm.prank(rraRegulator); // RRA approves itself as a state inspectorate
        inspections.setInspectorate("org-rra", InspectionLib.InspectorateKind.StateInspectorate);
        bytes32[] memory coverage = new bytes32[](1);
        coverage[0] = InspectionLib.districtKey("Rutsiro");
        vm.prank(rraRegulator); // officers cannot be deployed until the admin lets regulators inspect
        vm.expectRevert(
            abi.encodeWithSelector(InspectionLib.InspectionRegistry__InvalidInspector.selector, rraRegulator)
        );
        inspections.deployInspector(rraRegulator, coverage);

        bytes32[] memory inspecting = new bytes32[](2);
        inspecting[0] = Roles.INSPECTOR;
        inspecting[1] = Roles.REGULATOR;
        vm.prank(admin);
        registry.setActionRoles(Actions.INSPECT_LOT, inspecting);
        vm.prank(rraRegulator);
        inspections.deployInspector(rraRegulator, coverage);
        vm.prank(rraRegulator);
        inspections.removeInspector(rraInspector, H);

        uint256 id = _register(1_000);
        vm.prank(rraRegulator); // the only RRA inspector in Rutsiro is the officer who ordered it
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__NoInspectorAvailable.selector, id));
        inspections.requestInspection(id);

        _deployTo(rraRegulator, rraInspector, "Rutsiro");
        vm.prank(rraRegulator);
        assertEq(inspections.requestInspection(id), rraInspector);
    }

    /**
     * @notice Whatever the randomness, the inspector always comes from the roster of the requester's licensing
     * institution.
     * @param randomness Seed for the draw.
     */
    function testFuzz_Assignment_FromTheRequestersRoster(uint256 randomness) public {
        _deployTo(rraRegulator, rraInspector2, "Rutsiro");
        _deployTo(regulator, itsciAgent, "Rutsiro");
        vm.prevrandao(bytes32(randomness));

        uint256 mined = _register(1_000);
        vm.prank(miner);
        address a = inspections.requestInspection(mined);
        assertEq(inspections.getInspector(a).authority, bytes32("org-rmb"));

        uint256 stored = _register(1_000);
        _moveCustody(stored, miner, warehouse);
        vm.prank(warehouse);
        address b = inspections.requestInspection(stored);
        assertEq(inspections.getInspector(b).authority, bytes32("org-rra"));
    }

    // ---------------------------------------------------------------- assignment

    function test_Assignment_PlatformPicksAndOnlyItMayInspect() public {
        _deployTo(regulator, huyeInspector, "Huye"); // covers another district: never drawn for a Rutsiro lot
        uint256 id = _register(1_000);
        vm.prank(miner);
        address assigned = inspections.requestInspection(id);
        assertEq(assigned, inspector);
        assertEq(inspections.getAssignment(id).coverage, InspectionLib.districtKey("Rutsiro"));
        assertTrue(supplyChain.isAssigned(id, inspector));

        vm.prank(huyeInspector); // any other inspector is refused by the passport
        vm.expectRevert(
            abi.encodeWithSelector(PassportLib.LotPassport__NotAssignedInspector.selector, id, huyeInspector)
        );
        passport.submitInspection(id, true, H);

        vm.prank(inspector);
        passport.submitInspection(id, true, H);
        assertEq(uint8(passport.getLot(id).status), uint8(PassportLib.LotStatus.Inspected));
    }

    function test_Assignment_FallsBackToNationalPool() public {
        vm.prank(regulator);
        inspections.removeInspector(inspector, H);
        bytes32[] memory national = new bytes32[](1);
        national[0] = InspectionLib.NATIONAL;
        vm.prank(regulator);
        inspections.deployInspector(itsciAgent, national);

        uint256 id = _register(1_000);
        vm.prank(miner);
        assertEq(inspections.requestInspection(id), itsciAgent);
        assertEq(inspections.getAssignment(id).coverage, InspectionLib.NATIONAL);
    }

    function test_Assignment_NoInspectorAvailable() public {
        vm.prank(inspector);
        inspections.setAvailability(false);
        uint256 id = _register(1_000);
        vm.prank(miner);
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__NoInspectorAvailable.selector, id));
        inspections.requestInspection(id);
    }

    function test_Assignment_WhoMayRequest() public {
        uint256 id = _register(1_000);
        vm.prank(buyer);
        vm.expectRevert(
            abi.encodeWithSelector(InspectionLib.InspectionRegistry__NotAllowedToRequest.selector, id, buyer)
        );
        inspections.requestInspection(id);

        vm.prank(regulator); // an unannounced inspection ordered by RMB
        inspections.requestInspection(id);
        assertEq(inspections.getAssignment(id).requestedBy, regulator);
    }

    function test_Assignment_DeclineAndExpiryReassignToAnotherInspector() public {
        _deployTo(regulator, itsciAgent, "Rutsiro");
        uint256 id = _register(1_000);
        vm.prank(miner);
        address first = inspections.requestInspection(id);

        uint64 dueBy = inspections.getAssignment(id).dueBy;
        vm.prank(miner);
        vm.expectRevert(abi.encodeWithSelector(InspectionLib.InspectionRegistry__AssignmentOpen.selector, id, dueBy));
        inspections.requestInspection(id);

        vm.prank(first); // conflict of interest: declines, the other inspector is assigned at once
        address second = inspections.declineInspection(id, keccak256("conflict"));
        assertTrue(second != first);
        assertFalse(supplyChain.isAssigned(id, first));
        assertTrue(supplyChain.isAssigned(id, second));

        vm.warp(vm.getBlockTimestamp() + 7 days + 1); // the second never inspected: reassigned after the window
        vm.prank(miner);
        assertEq(inspections.requestInspection(id), first);
        assertEq(inspections.getAssignment(id).round, 3);
    }

    /// Whatever the randomness, the drawn inspector is never from the owner's (or custodian's) organisation.
    function testFuzz_Assignment_NeverFromOwnersOrganisation(uint256 randomness) public {
        vm.prank(regulator);
        inspections.setInspectorate("org-miner", InspectionLib.InspectorateKind.TraceabilityOperator);
        _deployTo(regulator, inHouse, "Rutsiro");
        _deployTo(regulator, itsciAgent, "Rutsiro");

        uint256 id = _register(1_000);
        vm.prevrandao(bytes32(randomness));
        vm.prank(miner);
        address assigned = inspections.requestInspection(id);
        assertTrue(assigned != inHouse);
        assertTrue(assigned == inspector || assigned == itsciAgent);
    }

    // ---------------------------------------------------------------- mine sites

    function test_SiteInspection_OnlyInspectorsDeployedToTheDistrict() public {
        _deployTo(regulator, huyeInspector, "Huye");
        vm.prank(miner);
        sites.declareDormant(site, keccak256("safety-plan"));

        vm.prank(huyeInspector);
        vm.expectRevert(
            abi.encodeWithSelector(SiteLib.MineSiteRegistry__NotDeployedToSite.selector, huyeInspector, site)
        );
        sites.inspectSafety(site, true, H);

        vm.prank(inspector); // deployed to Rutsiro
        sites.inspectSafety(site, true, H);
        assertTrue(sites.getSite(site).safetyPassed);
    }
}
