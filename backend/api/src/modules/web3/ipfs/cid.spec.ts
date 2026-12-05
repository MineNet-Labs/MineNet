import {
  cidToBytes32,
  digestToRawCid,
  parseCid,
  rawCidOf,
  sha256Hex,
} from './cid.js';

describe('raw CIDv1 helpers', () => {
  const hello = Buffer.from('hello world');

  it('matches the CID IPFS gives "hello world" as a raw block', () => {
    expect(rawCidOf(hello)).toBe(
      'bafkreifzjut3te2nhyekklss27nh3k72ysco7y32koao5eei66wof36n5e',
    );
  });

  it('round-trips bytes32 <-> CID', () => {
    const digest = sha256Hex(hello);
    const cid = digestToRawCid(digest);
    expect(cidToBytes32(cid)).toBe(digest);
    expect(parseCid(cid)).toEqual({ version: 1, codec: 'raw', digest });
  });

  it('recognises a dag-pb CIDv1 but refuses it as an anchor', () => {
    const dagPb = 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi';
    expect(parseCid(dagPb)?.codec).toBe('dag-pb');
    expect(() => cidToBytes32(dagPb)).toThrow();
  });

  it('rejects CIDv0 and garbage', () => {
    expect(
      parseCid('QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'),
    ).toBeNull();
    expect(parseCid('b!!!')).toBeNull();
  });
});
