"use client";

import { CancelButton, Field, Modal, SubmitButton, formValues, inputClass, toast } from "@/components/ui";
import { Select } from "@/components/ui/Select";
import { fmtInputDate } from "@/lib/domain";
import { useStore } from "@/lib/store";
import {
  DOC_CATEGORIES,
  FACILITY_TYPES,
  INSPECTION_TYPES,
  VERIFY_TYPES,
  completeInspection,
  createCase,
  decideVerification,
  registerFacility,
  scheduleInspection,
  setFacilityStatus,
  submitVerification,
  uploadDoc,
  type CoCase,
  type CoDoc,
  type CoInspection,
  type DocCategory,
  type Facility,
  type FacilityStatus,
  type FacilityType,
  type InspectionType,
  type Priority,
  type Verification,
  type VerifyType,
} from "@/lib/compliance";

type Close = { onClose: () => void };
const INSPECTORS = ["Aline Niyonzima", "Michael Karemera", "Leah Ndayisaba", "Jean Uwimana"];
const footer = (form: string, label: string, onClose: () => void) => (
  <>
    <CancelButton onClick={onClose} />
    <SubmitButton form={form}>{label}</SubmitButton>
  </>
);
const PrioritySelect = ({ value = "Medium" }: { value?: Priority }) => (
  <Select name="priority" defaultValue={value}>{["High", "Medium", "Low"].map((p) => <option key={p}>{p}</option>)}</Select>
);

export function ScheduleInspectionModal({ onClose, facilityId }: Close & { facilityId?: string }) {
  const facilities = useStore((s) => s.facilities);
  return (
    <Modal title="Schedule Inspection" subtitle="The inspector sees it in their queue and the facility is notified." onClose={onClose} footer={footer("insp-form", "Schedule", onClose)}>
      <form
        id="insp-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const id = scheduleInspection({ type: v.type as InspectionType, facilityId: v.facility, due: fmtInputDate(v.date), time: v.time, priority: v.priority as Priority, inspector: v.inspector });
          toast(`Inspection ${id} scheduled`);
          onClose();
        }}
      >
        <Field label="Facility" className="col-span-2">
          <Select name="facility" required defaultValue={facilityId ?? ""}>
            <option value="" disabled>Select facility</option>
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name} · {f.type}</option>)}
          </Select>
        </Field>
        <Field label="Type"><Select name="type" defaultValue="Site Audit">{INSPECTION_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Priority"><PrioritySelect /></Field>
        <Field label="Date"><input name="date" type="date" required className={inputClass} /></Field>
        <Field label="Time"><input name="time" type="time" required defaultValue="09:00" className={inputClass} /></Field>
        <Field label="Inspector" className="col-span-2"><Select name="inspector" defaultValue={INSPECTORS[0]}>{INSPECTORS.map((i) => <option key={i}>{i}</option>)}</Select></Field>
      </form>
    </Modal>
  );
}

export function CompleteInspectionModal({ inspection, onClose }: Close & { inspection: CoInspection }) {
  return (
    <Modal title={`Record result · ${inspection.id}`} subtitle="A failed inspection puts the facility under review and opens a compliance case." onClose={onClose} footer={footer("result-form", "Save result", onClose)}>
      <form
        id="result-form"
        className="grid gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          completeInspection(inspection, v.result as "Pass" | "Fail", v.findings);
          toast(v.result === "Pass" ? `${inspection.id} passed` : `${inspection.id} failed: case opened`, v.result === "Pass" ? "success" : "info");
          onClose();
        }}
      >
        <Field label="Result">
          <Select name="result" defaultValue="Pass">
            <option value="Pass">Pass: meets requirements</option>
            <option value="Fail">Fail: corrective action needed</option>
          </Select>
        </Field>
        <Field label="Findings"><textarea name="findings" required rows={4} className={`${inputClass} h-auto py-3`} placeholder="What you checked and what you found" /></Field>
      </form>
    </Modal>
  );
}

export function DecisionModal({ record, approve, onClose }: Close & { record: Verification; approve: boolean }) {
  return (
    <Modal title={`${approve ? "Approve" : "Reject"} ${record.id}`} subtitle={approve ? `${record.type} for ${record.ref} becomes verified.` : `The submitter is told why, and a compliance case is opened on ${record.ref}.`} onClose={onClose} footer={footer("dec-form", approve ? "Approve" : "Reject", onClose)}>
      <form
        id="dec-form"
        onSubmit={(e) => {
          const v = formValues(e);
          decideVerification(record, approve, v.note);
          toast(`${record.id} ${approve ? "approved" : "rejected"}`, approve ? "success" : "info");
          onClose();
        }}
      >
        <Field label={approve ? "Note (optional)" : "Reason"}>
          <textarea name="note" required={!approve} rows={3} className={`${inputClass} h-auto py-3`} placeholder={approve ? "Anything worth recording" : "What is wrong and what to send"} />
        </Field>
      </form>
    </Modal>
  );
}

export function SubmitVerificationModal({ onClose }: Close) {
  return (
    <Modal title="Verify Record" subtitle="Add a certificate, report or document to the verification queue." onClose={onClose} footer={footer("ver-form", "Add to queue", onClose)}>
      <form
        id="ver-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const id = submitVerification({ type: v.type as VerifyType, ref: v.ref.toUpperCase(), submittedBy: v.by, priority: v.priority as Priority });
          toast(`${id} added to the queue`);
          onClose();
        }}
      >
        <Field label="Record type"><Select name="type" defaultValue="Certificate">{VERIFY_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Priority"><PrioritySelect /></Field>
        <Field label="Related lot, batch or declaration"><input name="ref" required placeholder="LOT-2026-00481" className={inputClass} /></Field>
        <Field label="Submitted by"><input name="by" required className={inputClass} /></Field>
        <Field label="File" className="col-span-2"><input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png" className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-4 file:py-2 file:text-[#1F5B3A]" /></Field>
      </form>
    </Modal>
  );
}

export function NewCaseModal({ onClose, recordId: initial }: Close & { recordId?: string }) {
  return (
    <Modal title="Open Compliance Case" subtitle="Track an exception until it is resolved." onClose={onClose} footer={footer("case-form", "Open case", onClose)}>
      <form
        id="case-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const id = createCase({ ref: v.ref.toUpperCase(), issue: v.issue, responsible: v.responsible, severity: v.priority as Priority, stage: v.stage as CoCase["stage"], note: v.note });
          toast(`Case ${id} opened`);
          onClose();
        }}
      >
        <Field label="Record (lot, shipment, batch…)"><input name="ref" required defaultValue={initial} placeholder="SHP-2026-00318" className={inputClass} /></Field>
        <Field label="Stage"><Select name="stage" defaultValue="Transport">{["Mining Origin", "Transport", "Receiving", "Processing", "Export"].map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Issue" className="col-span-2"><input name="issue" required className={inputClass} /></Field>
        <Field label="Responsible"><input name="responsible" required placeholder="Transport Manager" className={inputClass} /></Field>
        <Field label="Severity"><PrioritySelect /></Field>
        <Field label="First note" className="col-span-2"><textarea name="note" rows={2} className={`${inputClass} h-auto py-3`} /></Field>
      </form>
    </Modal>
  );
}

export function RegisterFacilityModal({ onClose }: Close) {
  return (
    <Modal title="Register Site / Facility" subtitle="New facilities start under review until their first audit." onClose={onClose} footer={footer("fac-form", "Register", onClose)}>
      <form
        id="fac-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const v = formValues(e);
          const id = registerFacility({ name: v.name, type: v.type as FacilityType, location: v.location, lat: Number(v.lat), lng: Number(v.lng), operator: v.operator, licence: v.licence.toUpperCase() });
          toast(`${v.name} registered as ${id}`);
          onClose();
        }}
      >
        <Field label="Name" className="col-span-2"><input name="name" required className={inputClass} /></Field>
        <Field label="Type"><Select name="type" defaultValue="Mining Site">{FACILITY_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="Location"><input name="location" required placeholder="Nyabihu, RW" className={inputClass} /></Field>
        <Field label="Operator"><input name="operator" required className={inputClass} /></Field>
        <Field label="Licence number"><input name="licence" required className={inputClass} /></Field>
        <Field label="Latitude"><input name="lat" type="number" step="0.0001" min={-2.9} max={-1} required defaultValue={-1.95} className={inputClass} /></Field>
        <Field label="Longitude"><input name="lng" type="number" step="0.0001" min={28.8} max={30.9} required defaultValue={30.06} className={inputClass} /></Field>
      </form>
    </Modal>
  );
}

export function FacilityStatusModal({ facility, status, onClose }: Close & { facility: Facility; status: FacilityStatus }) {
  const verb = status === "Suspended" ? "Suspend" : status === "Operational" ? "Clear to operate" : "Put under review";
  return (
    <Modal title={`${verb}: ${facility.name}`} subtitle={status === "Suspended" ? "No minerals can be received or dispatched until it is cleared." : "The operator is notified."} onClose={onClose} footer={footer("fs-form", verb, onClose)}>
      <form
        id="fs-form"
        onSubmit={(e) => {
          const v = formValues(e);
          setFacilityStatus(facility, status, v.reason);
          toast(`${facility.name}: ${status}`);
          onClose();
        }}
      >
        <Field label="Reason"><textarea name="reason" required rows={3} className={`${inputClass} h-auto py-3`} /></Field>
      </form>
    </Modal>
  );
}

export function UploadDocModal({ onClose }: Close) {
  return (
    <Modal title="Upload Document" subtitle="It is added as pending review until verified." onClose={onClose} footer={footer("cdoc-form", "Upload", onClose)}>
      <form
        id="cdoc-form"
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          const fd = new FormData(e.currentTarget);
          const v = formValues(e);
          const file = fd.get("file") as File | null;
          const cat = v.category as DocCategory;
          const type: CoDoc["type"] = cat === "Certificates" ? "Certificate" : cat === "Licences" ? "Licence" : cat === "Export Declarations" ? "Declaration" : cat === "Inspection Reports" ? "Report" : "Record";
          uploadDoc({ name: v.name, category: cat, type, related: v.related, expires: fmtInputDate(v.expires) || undefined, file: file?.name || `${v.name}.pdf` });
          toast(`${v.name} uploaded`);
          onClose();
        }}
      >
        <Field label="File" className="col-span-2"><input name="file" type="file" required accept=".pdf,.jpg,.jpeg,.png" className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-4 file:py-2 file:text-[#1F5B3A]" /></Field>
        <Field label="Document name" className="col-span-2"><input name="name" required className={inputClass} /></Field>
        <Field label="Category"><Select name="category" defaultValue="Certificates">{DOC_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Related record"><input name="related" required placeholder="Lot: LOT-2026-00481" className={inputClass} /></Field>
        <Field label="Expires (optional)" className="col-span-2"><input name="expires" type="date" className={inputClass} /></Field>
      </form>
    </Modal>
  );
}
