"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { roleLabel } from "@/lib/permissions";
import type { RequestLocation } from "@/types/domain";

export interface AssigneeInput { fullName: string; email: string; role: string; subject: string }

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  /** Fixed choices for the Role dropdown (no free text). One entry means the role is fixed. */
  roles: readonly string[];
  /** Filled in from the request; shown read-only and never sent (the server derives the district itself). */
  location?: RequestLocation;
  defaultSubject: string;
  pending: boolean;
  error?: string;
  onSubmit: (input: AssigneeInput) => void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Type the official's Name and Email and pick a Role. The server uses the existing account if there is one for this district,
 * otherwise it creates it and emails an invitation link (no password is sent). The district always comes from the request.
 */
export function AssignOfficialDialog({ open, onOpenChange, title, description, confirmLabel, roles, location, defaultSubject, pending, error, onSubmit }: Props) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(roles.length === 1 ? roles[0]! : "");
  const [subject, setSubject] = useState(defaultSubject);
  const valid = fullName.trim().length >= 2 && EMAIL.test(email.trim()) && role !== "" && subject.trim().length > 0;

  return (
    <ConfirmDialog open={open} onOpenChange={onOpenChange} pending={pending} title={title} description={description} confirmLabel={confirmLabel}
      onConfirm={() => { if (valid) onSubmit({ fullName: fullName.trim(), email: email.trim().toLowerCase(), role, subject: subject.trim() }); }}>
      <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
        <Field label="Name" value={fullName} maxLength={120} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
        <Field label="Email" type="email" value={email} maxLength={254} autoComplete="off" onChange={(e) => setEmail(e.target.value)} />
        <div className="flex flex-col gap-1.5 text-sm font-medium text-ink">Role
          <Select label="Role" value={role} disabled={roles.length === 1} onChange={(e) => setRole(e.target.value)}>
            <option value="">Select a role</option>
            {roles.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
          </Select>
        </div>
        <Field label="District" value={location?.district ?? ""} readOnly placeholder="Taken from the request" />
        <Field label="Address" value={[location?.address, location?.village, location?.block].filter(Boolean).join(", ")} readOnly placeholder="Taken from the request" />
        <Field label="Subject" value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} />
        <p className="text-xs text-muted">If this person has no account yet, one is created and an invitation link is emailed so they can set their own password. The subject is the email subject and is saved in the request history.</p>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </form>
    </ConfirmDialog>
  );
}
