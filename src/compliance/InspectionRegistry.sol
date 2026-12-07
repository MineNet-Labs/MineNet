// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {EnumerableSet} from "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";
import {IVRFCoordinatorV2Plus} from "@chainlink/contracts/src/v0.8/vrf/interfaces/IVRFCoordinatorV2Plus.sol";
import {VRFV2PlusClient} from "@chainlink/contracts/src/v0.8/vrf/libraries/VRFV2PlusClient.sol";
import {PassportLib} from "src/traceability/libraries/PassportLib.sol";
import {IMineNetRegistry} from "src/access/interfaces/IMineNetRegistry.sol";
import {IInspectionRegistry} from "src/compliance/interfaces/IInspectionRegistry.sol";
import {ISiteRegistry} from "src/compliance/interfaces/ISiteRegistry.sol";
import {ILotPassport} from "src/traceability/interfaces/ILotPassport.sol";
import {ISupplyChain} from "src/traceability/interfaces/ISupplyChain.sol";
import {Actions} from "src/access/libraries/Actions.sol";
import {Roles} from "src/access/libraries/Roles.sol";
import {InspectionLib} from "src/compliance/libraries/InspectionLib.sol";
import {ISiteOperations} from "src/workforce/interfaces/ISiteOperations.sol";

/**
 * @title InspectionRegistry
 * @author 0xEmmyb2
 * @notice The inspector rosters of the licensing institutions and the platform's assignment of inspectors to lots.
 * Each institution deploys the inspectors that check its own licensees; operators never choose who inspects them.
 * @dev Mirrors how inspection works in Rwanda: the Rwanda Mines, Petroleum and Gas Board (RMB) employs and deploys
 * mine inspectors (mining engineers, geologists, environmental specialists) under Law n° 072/2024 to licensed
 * concessions, processing plants and quarries, on scheduled or unannounced visits; traceability programmes (ITSCI,
 * RCS Global Better Mining) deploy their own field agents to monitor pits and tag minerals. Operators have no say in
 * which inspector checks their site or lot.
 *
 * ## Rosters
 * Every licensing institution keeps its own roster. Its regulators approve inspectorate bodies (a state
 * inspectorate, which may be the institution itself, or a traceability operator) and deploy their vetted inspectors
 * to districts or the {InspectionLib.NATIONAL} pool. An inspectorate approved by one institution, and an inspector
 * deployed by it, can only be changed by that institution. Inspectors set their own availability. Who may inspect
 * at all is the registry's `INSPECT_LOT` action (by default the INSPECTOR role; the admin can add REGULATOR so an
 * institution's own officers inspect).
 *
 * ## Assignment
 * The owner or custodian of a lot, or a regulator (unannounced inspection), requests an inspection. The inspector
 * comes from the roster of the institution that licensed the requester: RMB for a miner or refinery, RRA for a
 * bonded warehouse or customs, RURA for a transporter, the regulator's own institution for an unannounced
 * inspection, and the default inspector authority ({MineNetRegistry-roleAuthority} of INSPECTOR) otherwise. The
 * platform draws at random among that institution's inspectors deployed to the district of the lot's mine site who
 * are available, authorised and independent of the requester and of both the owner's and the custodian's
 * organisation, falling back to its national pool. The inspector has {inspectionWindow} to inspect. It may decline (e.g. a conflict of interest), and once the
 * window has passed the lot can be reassigned; the previous inspector is never drawn again for that round.
 *
 * An assignment closes as soon as the inspector submits its pass / fail result to {LotPassport}: the inspector
 * cannot inspect the lot again, and cannot revise its result. A lot that failed inspection is re-inspected only on
 * a regulator's order, so an operator cannot keep requesting inspections until one passes.
 *
 * {SupplyChain} (inspection checkpoints) and {LotPassport} (pass / fail inspections) only accept the inspector
 * assigned here, and {MineSiteRegistry} only accepts site safety inspections and reserve verifications from
 * inspectors deployed to the site's district.
 *
 * ## Randomness
 * When Chainlink VRF v2.5 is configured ({setVrfConfig}), every draw uses verifiable randomness: a request records a
 * pending draw and the assignment is made when the coordinator fulfils it, so nobody (requester, sequencer or block
 * producer) can predict or steer which inspector is drawn. Without VRF the registry falls back to
 * `block.prevrandao`, which removes the requester's choice but is predictable on a sequencer-ordered L2 such as
 * Base; configure VRF for production.
 */
contract InspectionRegistry is IInspectionRegistry {
    using EnumerableSet for EnumerableSet.AddressSet;

    /*//////////////////////////////////////////////////////////////
                                CONSTANTS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Maximum number of coverage keys (districts) per inspector.
     */
    uint256 public constant MAX_COVERAGE = 30;

    /**
     * @notice Maximum number of inspectors scanned per pool when drawing one (bounds gas).
     */
    uint256 public constant MAX_POOL_SCAN = 200;

    /**
     * @notice Shortest inspection window.
     */
    uint32 public constant MIN_INSPECTION_WINDOW = 1 days;

    /**
     * @notice Longest inspection window.
     */
    uint32 public constant MAX_INSPECTION_WINDOW = 60 days;

    /**
     * @notice Time after which an unfulfilled VRF draw can be replaced by a new request.
     */
    uint64 public constant DRAW_TIMEOUT = 1 days;

    /*//////////////////////////////////////////////////////////////
                                 STORAGE
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Participant, role and permission registry.
     */
    IMineNetRegistry public immutable registry;

    /**
     * @notice Lot passports (owner, custodian, mine site).
     */
    ILotPassport public immutable passport;

    /**
     * @notice Mine sites (district of a lot's origin).
     */
    ISiteRegistry public immutable sites;

    /**
     * @notice Supply-chain ledger, where assigned inspectors record inspection checkpoints.
     */
    ISupplyChain public immutable supplyChain;

    /**
     * @notice Time an assigned inspector has to inspect before the lot can be reassigned.
     */
    uint32 public inspectionWindow = 7 days;

    /**
     * @notice Source of internal site QC ({SiteOperations}). Once set, an owner or custodian can only request the
     * first inspection of a lot that was cleared at its site; regulators can still inspect unannounced.
     */
    ISiteOperations public siteQc;

    /**
     * @notice Approved inspectorate bodies and their kind.
     */
    mapping(bytes32 orgId => InspectionLib.InspectorateKind) public inspectorateOf;

    /**
     * @notice The licensing institution that approved each inspectorate body (zero if not approved).
     */
    mapping(bytes32 orgId => bytes32 authority) public inspectorateAuthority;

    /**
     * @dev Inspector => roster record.
     */
    mapping(address inspector => InspectionLib.Inspector) private _inspectors;

    /**
     * @dev Inspector => coverage keys it is deployed to.
     */
    mapping(address inspector => bytes32[]) private _coverageOf;

    /**
     * @dev Pool key ({InspectionLib-poolKey}: institution and district or national) => inspectors deployed there.
     */
    mapping(bytes32 pool => EnumerableSet.AddressSet) private _pools;

    /**
     * @dev Lot => current inspection assignment.
     */
    mapping(uint256 tokenId => InspectionLib.Assignment) private _assignments;

    /**
     * @notice Chainlink VRF settings (zero coordinator = `block.prevrandao` fallback).
     */
    InspectionLib.VrfConfig public vrfConfig;

    /**
     * @dev Lot => random draw awaiting VRF fulfilment.
     */
    mapping(uint256 tokenId => InspectionLib.PendingDraw) private _pendingDraws;

    /**
     * @dev VRF request id => lot.
     */
    mapping(uint256 requestId => uint256 tokenId) private _drawOf;

    /*//////////////////////////////////////////////////////////////
                               CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    /**
     * @param registry_ Participant, role and permission registry.
     * @param passport_ Lot passport.
     * @param sites_ Mine site registry.
     * @param supplyChain_ Supply-chain ledger.
     */
    constructor(IMineNetRegistry registry_, ILotPassport passport_, ISiteRegistry sites_, ISupplyChain supplyChain_) {
        registry = registry_;
        passport = passport_;
        sites = sites_;
        supplyChain = supplyChain_;
    }

    /*//////////////////////////////////////////////////////////////
                  USER-FACING STATE-CHANGING FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice Approves, changes or removes an inspectorate body (state inspectorate or traceability operator) for the
     * caller's institution. An institution may approve itself so that its own officers inspect.
     * @dev Any authorised regulator, for its own institution. A body approved by another institution can only be
     * changed by it. Removing a body stops its inspectors from being drawn and frees it for another institution.
     * @param orgId The body's organisation id; non-zero.
     * @param kind Its kind (`None` to remove).
     * @custom:emits InspectorateSet
     */
    function setInspectorate(bytes32 orgId, InspectionLib.InspectorateKind kind) external {
        if (orgId == bytes32(0)) revert InspectionLib.InspectionRegistry__InvalidOrg();
        bytes32 authority = _regulatorOrg();
        bytes32 current = inspectorateAuthority[orgId];
        if (current != bytes32(0) && current != authority) {
            revert InspectionLib.InspectionRegistry__NotYourInspectorate(orgId, current);
        }
        inspectorateOf[orgId] = kind;
        inspectorateAuthority[orgId] = kind == InspectionLib.InspectorateKind.None ? bytes32(0) : authority;
        emit InspectionLib.InspectorateSet(orgId, kind, msg.sender);
    }

    /**
     * @notice Enrols a vetted inspector on the caller's institution's roster, or redeploys one, to districts and/or
     * the national pool. The inspector is then drawn for inspections of that institution's licensees.
     * @dev Any authorised regulator, for its own institution. The inspector must be allowed to inspect
     * (`INSPECT_LOT`) and belong to an inspectorate body approved by the same institution; an inspector on another
     * institution's roster cannot be taken over. Replaces any previous deployment; the inspector starts available.
     * @param inspector The inspector's account.
     * @param coverage District keys ({InspectionLib-districtKey}) and/or {InspectionLib.NATIONAL}.
     * @custom:emits InspectorDeployed
     */
    function deployInspector(address inspector, bytes32[] calldata coverage) external {
        if (coverage.length == 0 || coverage.length > MAX_COVERAGE) {
            revert InspectionLib.InspectionRegistry__InvalidCoverage();
        }
        bytes32 authority = _regulatorOrg();
        InspectionLib.Inspector storage ins = _inspectors[inspector];
        if (ins.enrolled && ins.authority != authority) {
            revert InspectionLib.InspectionRegistry__NotYourInspector(inspector, ins.authority);
        }
        bytes32 org = registry.participant(inspector).orgId;
        if (
            !registry.isAuthorized(inspector, Actions.INSPECT_LOT)
                || inspectorateOf[org] == InspectionLib.InspectorateKind.None || inspectorateAuthority[org] != authority
        ) {
            revert InspectionLib.InspectionRegistry__InvalidInspector(inspector);
        }

        _withdrawCoverage(inspector, ins.authority);
        for (uint256 i; i < coverage.length; ++i) {
            if (coverage[i] == bytes32(0)) revert InspectionLib.InspectionRegistry__InvalidCoverage();
            // slither-disable-next-line unused-return (re-adding an existing key is a no-op)
            _pools[InspectionLib.poolKey(authority, coverage[i])].add(inspector);
        }
        _coverageOf[inspector] = coverage;
        ins.enrolled = true;
        ins.available = true;
        ins.inspectorateOrg = org;
        ins.authority = authority;
        emit InspectionLib.InspectorDeployed(inspector, org, coverage, msg.sender);
    }

    /**
     * @notice Removes an inspector from the caller's institution's roster. Its current assignments stay until they
     * are reassigned.
     * @dev Only a regulator of the institution that deployed the inspector.
     * @param inspector The inspector.
     * @param reasonHash Hash of the reason.
     * @custom:emits InspectorRemoved
     */
    function removeInspector(address inspector, bytes32 reasonHash) external {
        bytes32 authority = _regulatorOrg();
        InspectionLib.Inspector storage ins = _inspectors[inspector];
        if (!ins.enrolled) revert InspectionLib.InspectionRegistry__NotEnrolled(inspector);
        if (ins.authority != authority) {
            revert InspectionLib.InspectionRegistry__NotYourInspector(inspector, ins.authority);
        }
        _withdrawCoverage(inspector, authority);
        delete _coverageOf[inspector];
        ins.enrolled = false;
        ins.available = false;
        ins.authority = bytes32(0);
        emit InspectionLib.InspectorRemoved(inspector, msg.sender, reasonHash);
    }

    /**
     * @notice An inspector on the roster sets whether it takes new assignments (leave, workload...).
     * @param available Whether it takes new assignments.
     * @custom:emits AvailabilitySet
     */
    function setAvailability(bool available) external {
        if (!_inspectors[msg.sender].enrolled) revert InspectionLib.InspectionRegistry__NotEnrolled(msg.sender);
        _inspectors[msg.sender].available = available;
        emit InspectionLib.AvailabilitySet(msg.sender, available);
    }

    /**
     * @notice Sets the time an assigned inspector has to inspect (the same for every institution's roster).
     * @dev Only a registry admin.
     * @param window Inspection window, in seconds.
     * @custom:emits InspectionWindowSet
     */
    function setInspectionWindow(uint32 window) external {
        if (!registry.isAdmin(msg.sender)) revert InspectionLib.InspectionRegistry__NotRegistryAdmin(msg.sender);
        if (window < MIN_INSPECTION_WINDOW || window > MAX_INSPECTION_WINDOW) {
            revert InspectionLib.InspectionRegistry__InvalidWindow();
        }
        inspectionWindow = window;
        emit InspectionLib.InspectionWindowSet(window);
    }

    /**
     * @notice Sets the source of internal site QC that gates owner-requested first inspections.
     * @dev Only a registry admin. Zero turns the gate off.
     * @param qc The site QC source ({SiteOperations}).
     * @custom:emits SiteQcSet
     */
    function setSiteQc(ISiteOperations qc) external {
        if (!registry.isAdmin(msg.sender)) revert InspectionLib.InspectionRegistry__NotRegistryAdmin(msg.sender);
        siteQc = qc;
        emit InspectionLib.SiteQcSet(address(qc));
    }

    /**
     * @notice Sets the Chainlink VRF v2.5 settings used to draw inspectors.
     * @dev Only a registry admin. A zero coordinator switches back to the `block.prevrandao` fallback. The registry
     * must be added as a consumer of the subscription.
     * @param config VRF settings.
     * @custom:emits VrfConfigSet
     */
    function setVrfConfig(InspectionLib.VrfConfig calldata config) external {
        if (!registry.isAdmin(msg.sender)) revert InspectionLib.InspectionRegistry__NotRegistryAdmin(msg.sender);
        if (
            config.coordinator != address(0)
                && (config.keyHash == bytes32(0) || config.subId == 0 || config.callbackGasLimit == 0)
        ) revert InspectionLib.InspectionRegistry__InvalidVrfConfig();
        vrfConfig = config;
        emit InspectionLib.VrfConfigSet(config.coordinator, config.keyHash, config.subId);
    }

    /**
     * @notice Requests an inspection of a lot: the platform assigns, at random, an independent inspector from the
     * roster of the institution that licensed the requester.
     * @dev The lot's owner or custodian, or a regulator (unannounced inspection, drawn from its own institution's
     * roster). Not while an assignment is open or a draw is pending. A lot that failed inspection is re-inspected
     * only on a regulator's order. With VRF configured the assignment is made on fulfilment and this returns zero.
     * @param tokenId The lot.
     * @return inspector The assigned inspector (zero while a VRF draw is pending).
     * @custom:emits InspectionAssigned
     * @custom:emits DrawRequested
     */
    function requestInspection(uint256 tokenId) external returns (address inspector) {
        address owner = passport.ownerOf(tokenId);
        address custodian = passport.custodianOf(tokenId);
        bool regulator = registry.isAuthorized(msg.sender, Actions.REGULATE);
        if (msg.sender != owner && msg.sender != custodian && !regulator) {
            revert InspectionLib.InspectionRegistry__NotAllowedToRequest(tokenId, msg.sender);
        }
        PassportLib.LotStatus status = passport.getLot(tokenId).status;
        if (!regulator && status == PassportLib.LotStatus.Rejected) {
            revert InspectionLib.InspectionRegistry__ReinspectionNeedsRegulator(tokenId);
        }
        ISiteOperations qc = siteQc;
        if (
            !regulator && status == PassportLib.LotStatus.Registered && address(qc) != address(0)
                && !qc.isClearedAtSite(tokenId)
        ) revert InspectionLib.InspectionRegistry__NotClearedAtSite(tokenId);
        InspectionLib.Assignment storage current = _assignments[tokenId];
        if (!current.closed && current.inspector != address(0) && block.timestamp <= current.dueBy) {
            revert InspectionLib.InspectionRegistry__AssignmentOpen(tokenId, current.dueBy);
        }
        // A completed round may draw the same inspector again; an expired one may not.
        address excluded = current.completed ? address(0) : current.inspector;
        inspector = _requestDraw(tokenId, excluded, _authorityOf(msg.sender, regulator));
    }

    /**
     * @notice The assigned inspector declines a lot (e.g. a conflict of interest); the lot is reassigned at once,
     * from the same institution's roster.
     * @dev Only the inspector holding the open assignment.
     * @param tokenId The lot.
     * @param reasonHash Hash of the reason.
     * @return inspector The newly assigned inspector (zero while a VRF draw is pending).
     * @custom:emits InspectionDeclined
     * @custom:emits InspectionAssigned
     */
    function declineInspection(uint256 tokenId, bytes32 reasonHash) external returns (address inspector) {
        if (!isAssignmentOpen(tokenId, msg.sender)) {
            revert InspectionLib.InspectionRegistry__NotAssigned(tokenId, msg.sender);
        }
        emit InspectionLib.InspectionDeclined(tokenId, msg.sender, reasonHash);
        inspector = _requestDraw(tokenId, msg.sender, _assignments[tokenId].authority);
    }

    /**
     * @inheritdoc IInspectionRegistry
     */
    function completeInspection(uint256 tokenId, address inspector) external {
        if (msg.sender != address(passport)) revert InspectionLib.InspectionRegistry__NotPassport(msg.sender);
        if (!isAssignmentOpen(tokenId, inspector)) {
            revert InspectionLib.InspectionRegistry__NotAssigned(tokenId, inspector);
        }
        InspectionLib.Assignment storage a = _assignments[tokenId];
        a.completed = true;
        emit InspectionLib.InspectionCompleted(tokenId, inspector, a.round);
        _closeCurrent(tokenId);
    }

    /**
     * @notice Receives verifiable randomness from the Chainlink VRF coordinator and makes the pending assignment.
     * @dev Only the configured coordinator. Never reverts on a missing inspector (VRF does not retry): the draw is
     * cleared and the lot can be requested again.
     * @param requestId VRF request id.
     * @param randomWords Random words (the first is used).
     * @custom:emits InspectionAssigned
     * @custom:emits DrawFailed
     */
    function rawFulfillRandomWords(uint256 requestId, uint256[] calldata randomWords) external {
        if (msg.sender != vrfConfig.coordinator) revert InspectionLib.InspectionRegistry__NotCoordinator(msg.sender);
        uint256 tokenId = _drawOf[requestId];
        InspectionLib.PendingDraw memory p = _pendingDraws[tokenId];
        delete _drawOf[requestId];
        if (p.requestId != requestId || requestId == 0) return; // superseded by a newer request
        delete _pendingDraws[tokenId];
        if (_assign(tokenId, randomWords[0], p.excluded, p.requestedBy, p.authority) == address(0)) {
            emit InspectionLib.DrawFailed(tokenId, requestId);
        }
    }

    /*//////////////////////////////////////////////////////////////
                     USER-FACING READ-ONLY FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @notice The inspector last assigned to a lot.
     * @param tokenId The lot.
     * @return inspector The inspector (zero if never assigned); see {isAssignmentOpen} for whether it may inspect.
     */
    function assignedInspector(uint256 tokenId) external view returns (address inspector) {
        inspector = _assignments[tokenId].inspector;
    }

    /**
     * @inheritdoc IInspectionRegistry
     */
    function isAssignmentOpen(uint256 tokenId, address inspector) public view returns (bool) {
        InspectionLib.Assignment storage a = _assignments[tokenId];
        return inspector != address(0) && a.inspector == inspector && !a.closed && block.timestamp <= a.dueBy;
    }

    /**
     * @notice Returns the random draw of a lot still awaiting VRF fulfilment.
     * @param tokenId The lot.
     * @return The pending draw (zero request id if none).
     */
    function pendingDraw(uint256 tokenId) external view returns (InspectionLib.PendingDraw memory) {
        return _pendingDraws[tokenId];
    }

    /**
     * @inheritdoc IInspectionRegistry
     */
    function coversSite(address inspector, uint256 siteId) external view returns (bool) {
        InspectionLib.Inspector storage ins = _inspectors[inspector];
        if (!ins.enrolled) return false;
        bytes32 authority = ins.authority;
        if (_pools[InspectionLib.poolKey(authority, InspectionLib.NATIONAL)].contains(inspector)) return true;
        bytes32 district = InspectionLib.districtKey(sites.getSiteLocation(siteId).district);
        return _pools[InspectionLib.poolKey(authority, district)].contains(inspector);
    }

    /**
     * @notice Returns a lot's current inspection assignment.
     * @param tokenId The lot.
     * @return The assignment (zero inspector if none).
     */
    function getAssignment(uint256 tokenId) external view returns (InspectionLib.Assignment memory) {
        return _assignments[tokenId];
    }

    /**
     * @notice Returns an inspector's roster record.
     * @param inspector The inspector.
     * @return The record.
     */
    function getInspector(address inspector) external view returns (InspectionLib.Inspector memory) {
        return _inspectors[inspector];
    }

    /**
     * @notice Returns the coverage keys an inspector is deployed to.
     * @param inspector The inspector.
     * @return Coverage keys.
     */
    function coverageOf(address inspector) external view returns (bytes32[] memory) {
        return _coverageOf[inspector];
    }

    /**
     * @notice Returns one institution's inspectors deployed to a coverage key (district or national).
     * @param authority Licensing institution (organisation id).
     * @param coverage Coverage key.
     * @return Inspector accounts.
     */
    function inspectorsIn(bytes32 authority, bytes32 coverage) external view returns (address[] memory) {
        return _pools[InspectionLib.poolKey(authority, coverage)].values();
    }

    /**
     * @notice The institution whose roster an inspection requested by `account` is drawn from.
     * @param account Requesting account.
     * @return authority The licensing institution (organisation id).
     */
    function authorityFor(address account) external view returns (bytes32 authority) {
        authority = _authorityOf(account, registry.isAuthorized(account, Actions.REGULATE));
    }

    /*//////////////////////////////////////////////////////////////
                    INTERNAL STATE-CHANGING FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Starts a draw for a lot: requests VRF randomness when configured (the assignment follows on
     * fulfilment), otherwise draws at once with the `block.prevrandao` fallback and reverts if nobody is eligible.
     * @param tokenId The lot.
     * @param excluded Inspector that may not be drawn.
     * @param authority Licensing institution whose roster the inspector is drawn from.
     * @return inspector The assigned inspector, or zero while a VRF draw is pending.
     */
    function _requestDraw(uint256 tokenId, address excluded, bytes32 authority) private returns (address inspector) {
        InspectionLib.PendingDraw storage pending = _pendingDraws[tokenId];
        if (pending.requestId != 0 && block.timestamp <= pending.requestedAt + DRAW_TIMEOUT) {
            revert InspectionLib.InspectionRegistry__DrawPending(tokenId);
        }
        InspectionLib.VrfConfig memory c = vrfConfig;
        if (c.coordinator == address(0)) {
            // slither-disable-next-line weak-prng (documented fallback; production uses Chainlink VRF)
            uint256 seed =
                uint256(keccak256(abi.encode(block.prevrandao, block.timestamp, tokenId, _assignments[tokenId].round)));
            inspector = _assign(tokenId, seed, excluded, msg.sender, authority);
            if (inspector == address(0)) revert InspectionLib.InspectionRegistry__NoInspectorAvailable(tokenId);
            return inspector;
        }
        _closeCurrent(tokenId);
        uint256 requestId = IVRFCoordinatorV2Plus(c.coordinator)
            .requestRandomWords(
                VRFV2PlusClient.RandomWordsRequest({
                    keyHash: c.keyHash,
                    subId: c.subId,
                    requestConfirmations: c.confirmations,
                    callbackGasLimit: c.callbackGasLimit,
                    numWords: 1,
                    extraArgs: VRFV2PlusClient._argsToBytes(
                        VRFV2PlusClient.ExtraArgsV1({nativePayment: c.nativePayment})
                    )
                })
            );
        _pendingDraws[tokenId] = InspectionLib.PendingDraw({
            requestId: requestId,
            requestedBy: msg.sender,
            requestedAt: uint64(block.timestamp),
            excluded: excluded,
            authority: authority
        });
        _drawOf[requestId] = tokenId;
        emit InspectionLib.DrawRequested(tokenId, requestId, msg.sender);
    }

    /**
     * @dev Draws an eligible inspector from `authority`'s roster (district pool first, then national), excluding
     * `excluded` and the requester, and records the assignment, moving the checkpoint right in {SupplyChain} from
     * the previous inspector to the new one. Owner and custodian are read at draw time, so a VRF fulfilment uses the
     * lot's current parties.
     * @param tokenId The lot.
     * @param seed Randomness.
     * @param excluded Inspector that may not be drawn.
     * @param requestedBy Account that requested the inspection.
     * @param authority Licensing institution whose roster the inspector is drawn from.
     * @return inspector The assigned inspector, or zero if nobody is eligible (nothing changes then).
     */
    function _assign(uint256 tokenId, uint256 seed, address excluded, address requestedBy, bytes32 authority)
        private
        returns (address inspector)
    {
        InspectionLib.DrawParties memory parties = InspectionLib.DrawParties({
            authority: authority,
            excluded: excluded,
            requester: requestedBy,
            ownerOrg: registry.participant(passport.ownerOf(tokenId)).orgId,
            custodianOrg: registry.participant(passport.custodianOf(tokenId)).orgId
        });
        uint256 siteId = passport.siteOf(tokenId);
        bytes32 coverage =
            siteId == 0 ? InspectionLib.NATIONAL : InspectionLib.districtKey(sites.getSiteLocation(siteId).district);
        inspector = _draw(coverage, seed, parties);
        if (inspector == address(0) && coverage != InspectionLib.NATIONAL) {
            coverage = InspectionLib.NATIONAL;
            inspector = _draw(coverage, seed, parties);
        }
        if (inspector == address(0)) return address(0);

        _closeCurrent(tokenId);
        InspectionLib.Assignment storage a = _assignments[tokenId];
        _inspectors[inspector].activeAssignments += 1;
        uint64 dueBy = uint64(block.timestamp) + inspectionWindow;
        uint32 round = a.round + 1;
        a.inspector = inspector;
        a.requestedBy = requestedBy;
        a.assignedAt = uint64(block.timestamp);
        a.dueBy = dueBy;
        a.round = round;
        a.coverage = coverage;
        a.completed = false;
        a.closed = false;
        a.authority = authority;
        emit InspectionLib.InspectionAssigned(tokenId, inspector, requestedBy, coverage, dueBy, round);

        supplyChain.assignInspector(tokenId, inspector);
    }

    /**
     * @dev Ends the lot's current assignment if it is still open (declined or lapsed): frees the inspector's slot
     * and withdraws its checkpoint right in {SupplyChain}.
     * @param tokenId The lot.
     */
    function _closeCurrent(uint256 tokenId) private {
        InspectionLib.Assignment storage a = _assignments[tokenId];
        address previous = a.inspector;
        if (previous == address(0) || a.closed) return;
        a.closed = true;
        if (_inspectors[previous].activeAssignments != 0) _inspectors[previous].activeAssignments -= 1;
        supplyChain.unassignInspector(tokenId, previous);
    }

    /**
     * @dev Removes an inspector from every pool of `authority`'s roster it is deployed to.
     * @param inspector The inspector.
     * @param authority The institution whose roster it is on (zero if never deployed: nothing to remove).
     */
    function _withdrawCoverage(address inspector, bytes32 authority) private {
        bytes32[] storage coverage = _coverageOf[inspector];
        for (uint256 i; i < coverage.length; ++i) {
            // slither-disable-next-line unused-return (removing an absent key is a no-op)
            _pools[InspectionLib.poolKey(authority, coverage[i])].remove(inspector);
        }
    }

    /*//////////////////////////////////////////////////////////////
                      INTERNAL READ-ONLY FUNCTIONS
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Draws an eligible inspector from one institution's pool, uniformly at random among the eligible ones: on
     * the roster, available, authorised to inspect, still with an inspectorate approved by that institution, neither
     * `excluded` nor the requester, and outside both the owner's and the custodian's organisation.
     * @param coverage District key or national.
     * @param seed Randomness seed.
     * @param p The institution and the parties the inspector must be independent of.
     * @return The drawn inspector, or zero if none is eligible.
     */
    function _draw(bytes32 coverage, uint256 seed, InspectionLib.DrawParties memory p) private view returns (address) {
        EnumerableSet.AddressSet storage pool = _pools[InspectionLib.poolKey(p.authority, coverage)];
        uint256 n = pool.length();
        if (n > MAX_POOL_SCAN) n = MAX_POOL_SCAN;
        address[] memory eligible = new address[](n);
        uint256 count;
        for (uint256 i; i < n; ++i) {
            address candidate = pool.at(i);
            if (candidate == p.excluded || candidate == p.requester || !_inspectors[candidate].available) continue;
            bytes32 org = registry.participant(candidate).orgId;
            if (org == p.ownerOrg || org == p.custodianOrg) continue;
            if (!registry.isAuthorized(candidate, Actions.INSPECT_LOT)) continue;
            if (inspectorateOf[org] == InspectionLib.InspectorateKind.None || inspectorateAuthority[org] != p.authority)
            {
                continue;
            }
            eligible[count++] = candidate;
        }
        // slither-disable-next-line weak-prng (the seed is VRF output when configured)
        return count == 0 ? address(0) : eligible[seed % count];
    }

    /**
     * @dev The caller's institution; reverts unless the caller is an authorised regulator.
     * @return authority The caller's organisation id.
     */
    function _regulatorOrg() private view returns (bytes32 authority) {
        if (!registry.isAuthorized(msg.sender, Actions.REGULATE)) {
            revert InspectionLib.InspectionRegistry__NotRegulator(msg.sender);
        }
        authority = registry.participant(msg.sender).orgId;
    }

    /**
     * @dev The institution whose roster serves `account`: its own institution for a regulator, otherwise the
     * institution that licensed the first licensed role it holds (miners, refineries, processors, buyers, warehouses,
     * customs, transporters), otherwise the default inspector authority. Reverts if none is set.
     * @param account Requesting account.
     * @param regulator Whether `account` is an authorised regulator.
     * @return authority The licensing institution.
     */
    function _authorityOf(address account, bool regulator) private view returns (bytes32 authority) {
        if (regulator) return registry.participant(account).orgId;
        bytes32[7] memory licensed = [
            Roles.MINER, Roles.REFINERY, Roles.PROCESSOR, Roles.BUYER, Roles.WAREHOUSE, Roles.CUSTOMS, Roles.TRANSPORTER
        ];
        for (uint256 i; i < licensed.length; ++i) {
            if (!registry.isActive(account, licensed[i])) continue;
            authority = registry.roleAuthority(licensed[i]);
            if (authority != bytes32(0)) return authority;
        }
        authority = registry.roleAuthority(Roles.INSPECTOR);
        if (authority == bytes32(0)) revert InspectionLib.InspectionRegistry__NoLicensingAuthority(account);
    }
}
