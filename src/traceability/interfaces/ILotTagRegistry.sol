// SPDX-License-Identifier: MIT
pragma solidity ^0.8.34;

/**
 * @title ILotTagRegistry
 * @author 0xEmmyb2
 * @notice What other MineNet contracts need from {LotTagRegistry}: a lot's current QR tag.
 */
interface ILotTagRegistry {
    /**
     * @notice A lot's current active tag.
     * @param tokenId Lot.
     * @return tagHash Hash of the tag's payload (zero if none).
     */
    function tagOf(uint256 tokenId) external view returns (bytes32 tagHash);

    /**
     * @notice Binds a lot's bag seals: every seal becomes an active tag of the lot, and the first one is its
     * primary tag if it has none yet.
     * @param tokenId Lot.
     * @param sealHashes Hashes of the seals' payloads.
     */
    function bindSeals(uint256 tokenId, bytes32[] calldata sealHashes) external;
}
