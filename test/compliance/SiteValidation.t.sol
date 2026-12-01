// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

import {MineNetFixture} from "test/utils/MineNetFixture.sol";
import {SiteLib} from "src/compliance/libraries/SiteLib.sol";

/**
 * @notice Conflict-risk validation (ICGLR / OECD joint validation missions): once required, only a site with a
 * current Green or Yellow validation can produce lots.
 */
contract SiteValidationTest is MineNetFixture {
    function setUp() public virtual override {
        super.setUp();
        vm.prank(admin);
        sites.setValidationRequired(true);
    }

    function _validate(SiteLib.Validation status, uint64 term) internal {
        vm.prank(regulator);
        sites.validateSite(site, status, uint64(block.timestamp) + term, H);
    }

    function test_UnvalidatedSiteCannotProduce() public view {
        assertFalse(sites.isValidated(site));
        assertFalse(sites.canProduce(site, miner));
    }

    function test_GreenOrYellowSiteProducesWithinTerm(bool green, uint32 rawTerm) public {
        uint64 term = uint64(bound(rawTerm, 1 days, 365 days));
        _validate(green ? SiteLib.Validation.Green : SiteLib.Validation.Yellow, term);
        assertTrue(sites.canProduce(site, miner));

        vm.warp(block.timestamp + term);
        assertFalse(sites.canProduce(site, miner), "expired validation");
    }

    function test_RedSiteCannotProduce() public {
        _validate(SiteLib.Validation.Green, 180 days);
        _validate(SiteLib.Validation.Red, 180 days);
        assertFalse(sites.canProduce(site, miner));
    }

    function test_NotRequiredByDefaultPolicyOff() public {
        vm.prank(admin);
        sites.setValidationRequired(false);
        assertTrue(sites.canProduce(site, miner));
    }

    function test_RevertWhen_NonRegulatorValidates(address caller) public {
        vm.assume(caller != regulator);
        vm.prank(caller);
        vm.expectRevert(abi.encodeWithSelector(SiteLib.MineSiteRegistry__NotRegulator.selector, caller));
        sites.validateSite(site, SiteLib.Validation.Green, uint64(block.timestamp + 1 days), H);
    }

    function test_RevertWhen_InvalidValidation(uint8 rawStatus, uint64 validUntil, bytes32 reportHash) public {
        SiteLib.Validation status = SiteLib.Validation(bound(rawStatus, 0, 3));
        vm.assume(status == SiteLib.Validation.Unvalidated || validUntil <= block.timestamp || reportHash == 0);
        vm.prank(regulator);
        vm.expectRevert(SiteLib.MineSiteRegistry__InvalidValidation.selector);
        sites.validateSite(site, status, validUntil, reportHash);
    }

    function test_RevertWhen_NonAdminSetsPolicy(address caller) public {
        vm.assume(caller != admin);
        vm.prank(caller);
        vm.expectRevert();
        sites.setValidationRequired(false);
    }
}
