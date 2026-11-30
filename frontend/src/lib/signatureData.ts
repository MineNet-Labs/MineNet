// Electronic signatures and company stamps (types and seed; no store imports).
//
// Two tiers:
// - Legal documents (B2B and off-take contracts, employment contracts, transport
//   agreements): a visual signature (drawn, typed or an uploaded scan) plus an OTP
//   identity check, sealed with the document's SHA-256 hash and an audit stamp.
// - Daily operational approvals (dispatch, custody handover, inspection approval,
//   freezing a lot): a one-click PIN sign-off over the record hash.

export type MarkMethod = "Drawn" | "Typed" | "Uploaded";
export type SigMethod = MarkMethod | "PIN";

/** A signer's saved visual signature (transparent PNG data URL). */
export type SignatureMark = { method: MarkMethod; image: string; legalName: string; savedAt: string };

/** An organisation's official stamp: an uploaded scan or the generated vector stamp. */
export type StampSetup = { kind: "Generated" | "Uploaded"; image?: string; name: string; tin: string; district: string; role: string; updatedBy: string; updatedAt: string };

/** The audit record written when a document is signed; its code is printed on the document's QR. */
export type SignatureRecord = {
  code: string;
  docType: string;
  docId: string;
  docTitle: string;
  /** SHA-256 of the canonical document text, hex. */
  docHash: string;
  /** The text that was hashed, kept so anyone can re-check the hash. */
  docText: string;
  signer: string;
  title: string;
  /** RDB / National ID reference of the signer. */
  idRef: string;
  org: string;
  orgKey: string;
  device: string;
  at: number;
  method: SigMethod;
  /** The visual signature as applied (data URL). */
  image?: string;
  stamped: boolean;
  stamp?: StampSetup;
  /** Stand-in for the ContractSignedOnChain anchor (empty while queued offline). */
  txHash: string;
  /** Signed while offline: kept on the device and anchored when the connection returns. */
  queued?: boolean;
};

export const signatureSeed = {
  signatureMarks: {} as Record<string, SignatureMark>,
  orgStamps: {} as Record<string, StampSetup>,
  signatureRecords: [] as SignatureRecord[],
  /** SHA-256 of signerKey|PIN for one-click operational sign-off. The PIN itself is never stored. */
  signingPins: {} as Record<string, string>,
};
