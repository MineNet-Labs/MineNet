// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

import {Script, console} from "forge-std/Script.sol";
import {MineNetRegistry} from "src/access/MineNetRegistry.sol";
import {LotPassport} from "src/traceability/LotPassport.sol";
import {SupplyChain} from "src/traceability/SupplyChain.sol";
import {MineSiteRegistry} from "src/compliance/MineSiteRegistry.sol";
import {SiteOperations} from "src/workforce/SiteOperations.sol";
import {InspectionRegistry} from "src/compliance/InspectionRegistry.sol";
import {Actions} from "src/access/libraries/Actions.sol";
import {Roles} from "src/access/libraries/Roles.sol";

/**
 * @title UpgradeInspections
 * @author 0xEmmyb2
 * @notice Replaces the deployed {InspectionRegistry} with the per-institution version: every licensing institution
 * (RMB, RRA, RURA, BNR) keeps its own inspector roster, and an inspection is drawn from the roster of the institution
 * that licensed the requester.
 * @dev Reads the live addresses from `deployments/<network>.json` and must be broadcast by the registry admin:
 * 1. deploys the new registry;
 * 2. points {LotPassport}, {MineSiteRegistry} and {SupplyChain} at it and gives it {SiteOperations} as site QC;
 * 3. lets regulators' own officers inspect (`INSPECT_LOT` for INSPECTOR and REGULATOR), so an institution can deploy
 *    its staff as well as approved inspection bodies.
 * The old registry is left unused; it held no inspectors when this upgrade was written. Afterwards, update
 * `deployments/<network>.json` (`InspectionRegistry` address) and the subgraph's InspectionRegistry address and start
 * block. Never use a plaintext key:
 *
 *   forge script script/UpgradeInspections.s.sol --rpc-url base_sepolia --account <keystore> --sender <admin> \
 *     --broadcast --verify
 */
contract UpgradeInspections is Script {
    /**
     * @notice Runs the upgrade against `deployments/base-sepolia.json`.
     * @return inspections The new inspection registry.
     */
    function run() external returns (InspectionRegistry inspections) {
        string memory json = vm.readFile("deployments/base-sepolia.json");
        MineNetRegistry registry = MineNetRegistry(vm.parseJsonAddress(json, ".contracts.MineNetRegistry"));
        LotPassport passport = LotPassport(vm.parseJsonAddress(json, ".contracts.LotPassport"));
        MineSiteRegistry sites = MineSiteRegistry(vm.parseJsonAddress(json, ".contracts.MineSiteRegistry"));
        SupplyChain supplyChain = SupplyChain(vm.parseJsonAddress(json, ".contracts.SupplyChain"));
        SiteOperations siteOps = SiteOperations(vm.parseJsonAddress(json, ".contracts.SiteOperations"));

        bytes32[] memory inspecting = new bytes32[](2);
        inspecting[0] = Roles.INSPECTOR;
        inspecting[1] = Roles.REGULATOR;

        vm.startBroadcast();
        inspections = new InspectionRegistry(registry, passport, sites, supplyChain);
        passport.setInspectionRegistry(inspections);
        sites.setInspectionRegistry(inspections);
        supplyChain.setInspectionAssigner(address(inspections));
        inspections.setSiteQc(siteOps);
        registry.setActionRoles(Actions.INSPECT_LOT, inspecting);
        vm.stopBroadcast();

        console.log("InspectionRegistry:", address(inspections));
        console.log("Update deployments/base-sepolia.json and subgraph/networks.json with this address and the block.");
    }
}
