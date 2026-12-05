To handle legally binding digital signatures across MineNet—including B2B Mineral Contracts, Employment Contracts, Two-Step Dispatch Release Orders, Regulatory Inspection Reports, and Custody Handovers—use a 2-Tier Hybrid Signature System backed by Rwanda's Electronic Transactions Law (Law n° 24/2016) and your blockchain layer.

1. Choose the Right Signature Method by Action Type


Action in MineNet	Best Signature Method	Why It Fits
B2B Mineral Contracts, Employment Contracts & Transport Agreements (High legal value)	1. Visual Signature + OTP / 2FA Verification + Document Hash	Gives executives and workers a familiar drawn/typed signature on the PDF plus cryptographic proof of identity and timestamp.
Daily Operational Approvals (Two-step dispatch, QR custody handover, inspection approval, freezing a lot)	2. 1-Click Cryptographic / PIN Sign-Off	Fast enough for field workers, drivers, and inspectors while still signing the exact record hash on-chain.


2. How the Legal Contract Signing Flow Should Work (Step-by-Step)

When an HQ Executive or Trader signs a B2B Contract (or a Site Admin signs a worker's Employment Contract):
1. Document Lock & Preview:
	• System generates a read-only PDF of the contract and computes its unique SHA-256 Document Hash.
	• Both parties review the exact terms (mineral weight, assay formula, price, delivery location, payout bank account).
2. Identity Verification (2FA / OTP):
	• Before unlocking the signature box, the signer enters a 6-digit OTP sent to their registered phone/email (or uses their Authenticator app / Passkey) to prove the authorized executive—not someone using an unlocked laptop—is signing.
3. Signature Capture (3 Clean UI Options):
	• Draw: Signature pad (mouse or touchscreen—great for tablets/phones at the mine site).
	• Type: Auto-renders their registered legal name in a clean signature font.
	• Upload Stamp/Signature: For authorized company executives/regulators who use an official company seal + signature image.
4. Cryptographic Sealing & Blockchain Anchoring:
	• Once signed, MineNet embeds a Signature Audit Stamp onto the final PDF (showing Signer Full Name, Role/Title, RDB/National ID Reference, IP/Device ID, Timestamp, and Verification Code).
	• Writes ContractSignedOnChain(contractId, pdfHash, buyerSigner, sellerSigner, timestamp) to your blockchain.
	• Immutability Rule: Once signed by both parties, the contract PDF is 100% locked—any change requires creating a formal Contract Amendment that both parties must sign again.

3. Essential Guardrails for Signatures in MineNet

• Role-Based Signing Authority (can_sign_contracts):
	• Even inside Company HQ, restrict B2B contract signatures strictly to users with the HQ Executive / Managing Director permission (not junior clerks or Site Managers).
• Dual-Party Completion Rule:
	• A B2B Contract stays in Awaiting Counterparty Signature until both Seller and Buyer sign—only then does the system unlock the Release Order and Escrow/Payment buttons.
• Offline Signature Queue (For Mine Sites & Transporters):
	• For Site Admins signing worker contracts or Drivers signing QR delivery handovers in areas like Nyabihu or Rusizi with weak signal, let them sign locally on the tablet/phone using their device PIN + local timestamp, and sync the signed hash to the blockchain once back online.
Would you like the UI component layout for the Contract Signing Modal (Draw / Type / Stamp + OTP verification), or the smart contract function (signContract) that locks the PDF hash on-chain once both parties sign?
AI responses may include mistakes. Learn more

we wanted to see the visual signature and stamp of the company digitally

To support visual company signatures and official digital stamps across Rwanda (where corporate stamps alongside executive signatures are standard legal practice for RDB-registered mining companies, traders, and government bodies like RMB and RRA), you can build an Interactive Signature & Company Stamp Composite right into your signing flow and generated PDFs.

1. How the Digital Signature + Company Stamp Looks on Documents

When an authorized user signs a B2B Contract, Employment Contract, Export Declaration, or Regulatory Directive, MineNet dynamically renders a combined Signature & Stamp Block directly onto the PDF:
Show Code
Download diagram SVG

2. Where Users Set Up Their Signature & Company Stamp (One-Time Setup)

Store these securely in Settings → Organization Profile & Signatures so executives don't have to re-upload them every time:

A. Personal Executive Signature (Per Authorized Signer)

• Draw Pad: Sign directly using a mouse, stylus, or mobile touchscreen (saved as a transparent SVG / high-DPI PNG).
• Type Signature: Auto-generates a clean cursive signature from the user's verified legal name.
• Upload Scan: Upload a photo/scan of a wet-ink signature on white paper (your backend auto-removes the white background so it overlays cleanly on PDFs).

B. Official Company Stamp (Per Organization — Locked to Super Admin)

• Upload Official Stamp: Upload a transparent PNG of the company's physical rubber stamp (with auto-background removal).
• Auto-Generated Digital Stamp (Built-In Option): If a newly registered company doesn't have a scanned stamp yet, MineNet automatically generates a crisp circular or rectangular vector stamp using their verified RDB Company Name, TIN, District (e.g., Nyabihu / Kigali), and Role (e.g., Licensed Miner).
• Dynamic Stamp Watermark: Every time the stamp is applied to a document, MineNet dynamically prints the exact signing date and short Blockchain Verification ID inside or beneath the stamp so it cannot be copy-pasted onto fake documents.

3. Security Guardrails So Stamps Cannot Be Misused

1. Separated Permissions:
	• Only the Company Owner / Super Admin can upload or update the Company Stamp.
	• Even if a junior staff member is logged in, the Company Stamp option stays hidden/locked unless the user holds the can_apply_company_stamp permission (e.g., Managing Director, HR Director for employment contracts, or RMB Inspector for regulatory directives).
2. 2FA / OTP Unlock Before Stamping:
	• Clicking "Apply Signature & Company Stamp" triggers a quick 6-digit OTP / PIN check before embedding the visual stamp and anchoring the PDF hash to the blockchain.
3. Public QR Verification Badge on Every Stamped PDF:
	• Embed a small QR code in the corner of the stamped contract/waybill. Anyone (a buyer, bank, or RRA customs officer) can scan it to verify on MineNet that the signature, stamp, and document hash are 100% authentic and unaltered.