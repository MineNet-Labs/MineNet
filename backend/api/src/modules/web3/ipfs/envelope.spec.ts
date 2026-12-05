import { randomBytes } from 'node:crypto';
import { decryptFile, encryptFile } from './envelope.js';

describe('envelope encryption', () => {
  const kek = randomBytes(32);
  const plain = Buffer.from('ICGLR certificate #42');

  it('round-trips with a fresh data key per file', () => {
    const a = encryptFile(plain, kek);
    const b = encryptFile(plain, kek);
    expect(a.ciphertext.equals(b.ciphertext)).toBe(false);
    expect(a.wrappedKey).not.toBe(b.wrappedKey);
    expect(decryptFile(a.ciphertext, a.wrappedKey, kek).equals(plain)).toBe(
      true,
    );
  });

  it('never stores the plaintext in the ciphertext', () => {
    const { ciphertext } = encryptFile(plain, kek);
    expect(ciphertext.includes(plain)).toBe(false);
  });

  it('fails on a tampered file or a wrong KEK', () => {
    const { ciphertext, wrappedKey } = encryptFile(plain, kek);
    const tampered = Buffer.from(ciphertext);
    tampered[tampered.length - 1] ^= 1;
    expect(() => decryptFile(tampered, wrappedKey, kek)).toThrow();
    expect(() =>
      decryptFile(ciphertext, wrappedKey, randomBytes(32)),
    ).toThrow();
  });
});
