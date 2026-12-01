import "server-only";
import { headers } from "next/headers";
import type { Employee, Training } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fillPlaceholders, usesPlaceholder } from "@/lib/audience.js";
import { dateRange } from "@/lib/training-format.js";
import { trainingEmailHtml } from "@/lib/email-template";
import { linkSignature } from "@/lib/link-token";

// Builds personalised emails from a template and hands them to the n8n webhook.
// Used by the automatic notifications and by Notifications → Send Training Email.

/** Public address of the portal, for links in emails. */
export async function portalUrl() {
  if (process.env.LD_PUBLIC_URL) return process.env.LD_PUBLIC_URL.replace(/[/]+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Link to a training's feedback survey (participants sign in with their NESR account). */
export const surveyUrl = (t: Pick<Training, "id">, base: string) => `${base}/survey?t=${t.id}&k=${linkSignature("survey", t.id)}`;

export function trainingValues(t: Training) {
  return { training_title: t.title, session_code: t.code, dates: dateRange(iso(t.startDate), iso(t.endDate)), location: t.location };
}

export type Recipient = {
  to: Pick<Employee, "email" | "name" | "firstName"> & { isExternal?: boolean };
  employeeName?: string;   // the person the email is about ({{employee_name}}), defaults to the recipient
  managerName?: string;    // their approver / manager ({{manager_name}})
  comment?: string | null; // rejection or cancellation reason ({{justification}} / {{comment}})
  justification?: string;  // the employee's business justification (manager's approval request)
  copies?: Pick<Employee, "email" | "name">[]; // also sent, word for word, to these people (L&D or the manager "copied")
  decision?: string;       // "approved" / "declined" ({{decision}}, L&D's copy of a manager decision)
  result?: string;         // what happened to the request ({{result}})
};

type Message = { to: string; intendedTo: string; name: string; subject: string; text: string; html: string };

/** One personalised message. */
export function buildMessage(t: Training, tag: string, subject: string, body: string, r: Recipient, link: string,
  sendTo: Pick<Employee, "email" | "name"> = r.to): Message {
  const shared = trainingValues(t);
  const values = {
    ...shared,
    first_name: r.to.firstName, recipient_name: r.to.name,
    employee_name: r.employeeName || r.to.name,
    manager_name: r.managerName || "your manager",
    comment: r.comment || "", justification: r.justification ?? r.comment ?? "",
    decision: r.decision || "", result: r.result || "",
    survey_link: surveyUrl(t, link)
  };
  let text = fillPlaceholders(body, values);
  // Templates that don't mention {justification} still get the reason
  if (r.comment && !usesPlaceholder(body, "justification") && !usesPlaceholder(body, "comment")) text += `\n\nComment from ${r.managerName || "the approver"}: ${r.comment}`;
  const filledSubject = fillPlaceholders(subject, values);
  const testTo = testRecipients();
  const html = trainingEmailHtml({
    tag: tag.toUpperCase(), eyebrow: `${t.code} · NESR Training Portal`, title: filledSubject, firstName: r.to.firstName, message: text,
    // Templates that list the training details themselves don't get the details box as well
    details: usesPlaceholder(body, "dates") ? [] : [["Session", t.code], ["Training", t.title], ["Dates", shared.dates], ["Location", t.location]],
    // Survey emails get a button straight to the survey
    ...(usesPlaceholder(body, "survey_link") ? { buttonText: "Give your feedback", buttonUrl: values.survey_link } : { buttonText: "Open Training Portal", buttonUrl: link })
  });
  return {
    to: testTo || sendTo.email, intendedTo: sendTo.email, name: sendTo.name,
    subject: testTo ? `[TEST → ${sendTo.email}] ${filledSubject}` : filledSubject, text, html
  };
}

/**
 * Test mode: LD_MAIL_TEST_RECIPIENT holds one or more addresses (separated by commas or semicolons).
 * Every email then goes to all of them, as one comma-separated "to", instead of the real recipient.
 */
export function testRecipients(): string {
  return (process.env.LD_MAIL_TEST_RECIPIENT || "").split(/[,;]/).map(s => s.trim()).filter(Boolean).join(", ");
}

/**
 * Who gets the L&D team's emails: LD_TEAM_EMAIL (a shared mailbox, or several addresses separated by commas)
 * if it is set, otherwise everyone with the L&D Team role.
 */
export async function ldTeamRecipients(): Promise<Recipient["to"][]> {
  const fixed = (process.env.LD_TEAM_EMAIL || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  if (fixed.length) return fixed.map(email => ({ email, name: "L&D Team", firstName: "L&D team" }));
  return prisma.employee.findMany({ where: { isAdmin: true, isExternal: false }, select: { email: true, name: true, firstName: true } });
}

/** Posts messages to n8n. Throws on failure (callers decide whether that matters). */
export async function postToN8n(t: Training, audience: string, messages: Message[]) {
  const hook = process.env.LD_N8N_EMAIL_WEBHOOK_URL;
  if (!hook) throw new Error("LD_N8N_EMAIL_WEBHOOK_URL is not set");
  const res = await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(process.env.LD_N8N_EMAIL_WEBHOOK_SECRET ? { "x-webhook-secret": process.env.LD_N8N_EMAIL_WEBHOOK_SECRET } : {}) },
    body: JSON.stringify({
      from: process.env.LD_MAIL_FROM || null, testMode: !!testRecipients(),
      training: { id: t.id, ...trainingValues(t) }, audience, count: messages.length, messages
    }),
    signal: AbortSignal.timeout(10_000)
  });
  if (!res.ok) throw new Error(`n8n answered HTTP ${res.status}`);
}

/**
 * Automatic email from a template. Never throws: the portal action has already been saved,
 * so a mail problem is logged instead of undoing it. Skipped if the template is paused.
 * Resolves to true when the emails were handed to n8n.
 */
export async function notify(templateId: string, training: Training, recipients: Recipient[], actorId?: string): Promise<boolean> {
  // External participants (e.g. CPVEN) are never emailed: L&D communicates with them through their HR
  const list = recipients.filter(r => r.to?.email && !r.to.isExternal && !r.to.email.endsWith("@external.invalid"));
  if (!list.length) return false;
  try {
    const tpl = await prisma.notificationTemplate.findUnique({ where: { id: templateId } });
    if (!tpl) { console.warn(`[email] template "${templateId}" not found; nothing sent`); return false; }
    if (!tpl.isActive) { console.info(`[email] template "${templateId}" is paused; nothing sent`); return false; }
    if (!process.env.LD_N8N_EMAIL_WEBHOOK_URL) { console.info(`[email] n8n webhook not set; "${templateId}" not sent`); return false; }
    const link = await portalUrl();
    // Each person's email, plus an identical copy for everyone "copied" on it (L&D or the manager)
    const messages = list.flatMap(r => {
      const copies = (r.copies || []).filter((c, i, all) => c.email && c.email !== r.to.email && all.findIndex(x => x.email === c.email) === i);
      return [r.to, ...copies].map(to => buildMessage(training, tpl.name, tpl.subject, tpl.body, r, link, to));
    });
    await postToN8n(training, `auto:${templateId}`, messages);
    await prisma.auditLog.create({ data: { actorId: actorId || null, action: "email_auto", entity: "training", entityId: training.id, details: { template: templateId, count: messages.length } } });
    console.info(`[email] "${templateId}" sent to ${messages.length}`);
    return true;
  } catch (e) {
    console.warn(`[email] "${templateId}" failed: ${(e as Error).message}`);
    return false;
  }
}
