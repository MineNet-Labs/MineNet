// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

import {Test} from "forge-std/Test.sol";
import {MineNetRegistry} from "src/access/MineNetRegistry.sol";
import {LotPassport} from "src/traceability/LotPassport.sol";
import {SupplyChain} from "src/traceability/SupplyChain.sol";
import {MineSiteRegistry} from "src/compliance/MineSiteRegistry.sol";
import {LicenceRegistry} from "src/compliance/LicenceRegistry.sol";
import {WorkforceManager} from "src/workforce/WorkforceManager.sol";
import {SiteOperations} from "src/workforce/SiteOperations.sol";
import {InspectionRegistry} from "src/compliance/InspectionRegistry.sol";
import {InspectionLib} from "src/compliance/libraries/InspectionLib.sol";
import {SiteLib} from "src/compliance/libraries/SiteLib.sol";
import {StaffLib} from "src/workforce/libraries/StaffLib.sol";
import {PassportLib} from "src/traceability/libraries/PassportLib.sol";
import {Actions} from "src/access/libraries/Actions.sol";
import {Roles} from "src/access/libraries/Roles.sol";

/**
 * @title UpgradeInspectionsForkTest
 * @author 0xEmmyb2
 * @notice Runs the {UpgradeInspections} steps against the live Base Sepolia deployment and then a full lot through
 * the real contracts: RMB licenses a miner and an inspection body, the lot is registered and cleared at its site and
 * inspected by RMB\x27s roster; once it sits in a bonded warehouse licensed by RRA, RRA\x27s own officer inspects it.
 * @dev Needs network access: `BASE_SEPOLIA_RPC_URL`, or the public endpoint. Skipped when the fork cannot be created.
 *   forge test --match-path test/fork/UpgradeInspections.fork.t.sol
 */
contract UpgradeInspectionsForkTest is Test {
    MineNetRegistry registry;
    LotPassport passport;
    SupplyChain supplyChain;
    MineSiteRegistry sites;
    LicenceRegistry licences;
    WorkforceManager workforce;
    SiteOperations siteOps;
    InspectionRegistry inspections;
    address admin;

    address rmb = makeAddr("rmbRegulator");
    address rra = makeAddr("rraRegulator");
    address rraOfficer = makeAddr("rraOfficer");
    address miner = makeAddr("minerCo");
    address manager = makeAddr("siteManager");
    address qc = makeAddr("siteInspector");
    address agent = makeAddr("itsciAgent");
    address warehouse = makeAddr("bondedWarehouse");

    bytes32 constant RMB = keccak256("ORG:RMB");
    bytes32 constant RRA = keccak256("ORG:RRA");
    bytes32 constant MINECO = keccak256("ORG:MINECO");
    bytes32 constant ITSCI = keccak256("ORG:ITSCI");
    bytes32 constant WH = keccak256("ORG:WAREHOUSE");
    bytes32 constant TIN = keccak256("CASSITERITE");
    bytes32 constant H = keccak256("evidence");

    bool forked;

    /**
     * @notice Forks Base Sepolia and loads the deployed contracts from `deployments/base-sepolia.json`.
     */
    function setUp() public {
        string memory rpc = vm.envOr("BASE_SEPOLIA_RPC_URL", string("https://sepolia.base.org"));
        try vm.createSelectFork(rpc) {
            forked = true;
        } catch {
            return;
        }
        string memory json = vm.readFile("deployments/base-sepolia.json");
        admin = vm.parseJsonAddress(json, ".admin");
        registry = MineNetRegistry(vm.parseJsonAddress(json, ".contracts.MineNetRegistry"));
        passport = LotPassport(vm.parseJsonAddress(json, ".contracts.LotPassport"));
        supplyChain = SupplyChain(vm.parseJsonAddress(json, ".contracts.SupplyChain"));
        sites = MineSiteRegistry(vm.parseJsonAddress(json, ".contracts.MineSiteRegistry"));
        licences = LicenceRegistry(vm.parseJsonAddress(json, ".contracts.LicenceRegistry"));
        workforce = WorkforceManager(vm.parseJsonAddress(json, ".contracts.WorkforceManager"));
        siteOps = SiteOperations(vm.parseJsonAddress(json, ".contracts.SiteOperations"));
    }

    /**
     * @notice The upgrade wires the new registry in, and inspections follow each institution's licensees.
     */
    function test_Fork_UpgradeThenRmbAndRraInspectTheirOwnLicensees() public {
        if (!forked) return;
        _setUpNetworkAndUpgrade();
        _licenseMinerAndInspectionBody();
        _openSiteWithStaff();
        _registerClearAndInspectByRmb();
        _storeInBondedWarehouseAndInspectByRra();
    }

    /*//////////////////////////////////////////////////////////////
                                  STEPS
    //////////////////////////////////////////////////////////////*/

    uint256 internal concession;
    uint256 internal siteId;
    uint256 internal lot;

    /**
     * @dev The admin onboards RMB and RRA and sets who licenses what, then runs the upgrade exactly as the script.
     */
    function _setUpNetworkAndUpgrade() internal {
        vm.startPrank(admin);
        registry.onboard(rmb, Roles.REGULATOR, RMB, H, 0);
        registry.onboard(rra, Roles.REGULATOR, RRA, H, 0);
        registry.onboard(rraOfficer, Roles.REGULATOR, RRA, H, 0);
        registry.setRoleAuthority(Roles.MINER, RMB);
        registry.setRoleAuthority(Roles.INSPECTOR, RMB);
        registry.setRoleAuthority(Roles.WAREHOUSE, RRA);
        inspections = new InspectionRegistry(registry, passport, sites, supplyChain);
        passport.setInspectionRegistry(inspections);
        sites.setInspectionRegistry(inspections);
        supplyChain.setInspectionAssigner(address(inspections));
        inspections.setSiteQc(siteOps);
        bytes32[] memory inspecting = new bytes32[](2);
        inspecting[0] = Roles.INSPECTOR;
        inspecting[1] = Roles.REGULATOR;
        registry.setActionRoles(Actions.INSPECT_LOT, inspecting);
        vm.stopPrank();
        assertEq(address(passport.inspectionRegistry()), address(inspections));
        assertEq(address(sites.inspections()), address(inspections));
    }

    /**
     * @dev RMB licenses the miner (company, mining licence, concession) and an inspection body on its roster.
     */
    function _licenseMinerAndInspectionBody() internal {
        uint64 exp = uint64(block.timestamp + 365 days);
        vm.startPrank(rmb);
        registry.registerCompany(miner, Roles.MINER, MINECO, H, exp);
        uint256 licence = licences.issueLicence(MINECO, SiteLib.MINING_LICENCE, keccak256("ML-1"), 0, exp, H);
        concession = sites.grantConcession(MINECO, licence, H, H);
        registry.registerCompany(agent, Roles.INSPECTOR, ITSCI, H, exp);
        inspections.setInspectorate(ITSCI, InspectionLib.InspectorateKind.TraceabilityOperator);
        inspections.deployInspector(agent, _rutsiro());
        vm.stopPrank();
    }

    /**
     * @dev The miner opens a site, RMB validates it, production is recorded and staff take the site seats.
     */
    function _openSiteWithStaff() internal {
        vm.prank(miner);
        siteId = sites.registerSite(concession, keccak256("fork-site"), _location(), H);
        vm.prank(rmb);
        sites.validateSite(siteId, SiteLib.Validation.Green, uint64(block.timestamp + 365 days), H);
        vm.startPrank(miner);
        sites.recordExtraction(siteId, TIN, 1_000_000, H);
        workforce.registerWorker(keccak256("w-manager"), manager, siteId);
        workforce.registerWorker(keccak256("w-qc"), qc, siteId);
        workforce.appointSiteSeat(siteId, StaffLib.SiteSeat.Manager, keccak256("w-manager"));
        workforce.appointSiteSeat(siteId, StaffLib.SiteSeat.Inspector, keccak256("w-qc"));
        vm.stopPrank();
    }

    /**
     * @dev The site manager registers the lot, the site inspector clears it, and RMB's roster inspects it.
     */
    function _registerClearAndInspectByRmb() internal {
        bytes32[] memory seals = new bytes32[](1);
        seals[0] = keccak256("SEAL:ITSCI-1");
        vm.prank(manager);
        lot = siteOps.registerLotAtSite(miner, keccak256("fork-lot"), TIN, 500_000, siteId, H, seals);
        vm.prank(qc);
        siteOps.clearLotAtSite(lot, true, 500_000, 6_500, H, H);
        vm.prank(miner);
        assertEq(inspections.requestInspection(lot), agent);
        vm.prank(agent);
        passport.submitInspection(lot, true, H);
        assertEq(uint8(passport.getLot(lot).status), uint8(PassportLib.LotStatus.Inspected));
    }

    /**
     * @dev RRA licenses a bonded warehouse and deploys its own officer; once the warehouse holds the lot, its
     * inspection is drawn from RRA's roster, never RMB's.
     */
    function _storeInBondedWarehouseAndInspectByRra() internal {
        vm.startPrank(rra);
        registry.registerCompany(warehouse, Roles.WAREHOUSE, WH, H, uint64(block.timestamp + 365 days));
        inspections.setInspectorate(RRA, InspectionLib.InspectorateKind.StateInspectorate);
        inspections.deployInspector(rraOfficer, _rutsiro());
        vm.stopPrank();
        vm.prank(miner);
        passport.initiateCustodyTransfer(lot, warehouse, H);
        vm.prank(warehouse);
        passport.confirmCustodyTransfer(lot, H);

        assertEq(inspections.authorityFor(warehouse), RRA);
        vm.prank(warehouse);
        assertEq(inspections.requestInspection(lot), rraOfficer);
        vm.prank(rraOfficer);
        passport.submitInspection(lot, true, H);
        assertEq(inspections.getAssignment(lot).authority, RRA);
    }

    /**
     * @dev Coverage of the Rutsiro district pool.
     * @return coverage One district key.
     */
    function _rutsiro() internal pure returns (bytes32[] memory coverage) {
        coverage = new bytes32[](1);
        coverage[0] = InspectionLib.districtKey("Rutsiro");
    }

    /**
     * @dev An open-pit site in Rutsiro district, Western Province.
     * @return The location.
     */
    function _location() internal pure returns (SiteLib.SiteLocation memory) {
        return SiteLib.SiteLocation({
            latitude: -1_939_100,
            longitude: 29_366_200,
            elevation: 2_150,
            province: "Western Province",
            district: "Rutsiro",
            sector: "Nyabirasi",
            cell: "",
            village: ""
        });
    }
}
