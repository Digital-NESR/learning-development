-- Word for word as in L&D's Notifications Templates.xlsx: 0021 had small wording fixes, L&D wants the exact text.

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('submitted', $t$Training Request Submitted$t$, $t$Employee submits a training request (to the employee, L&D copied)$t$,
   $t$Training Request Submitted - {{training_title}}$t$,
   $t$Dear {{first_name}},

Your training request has been successfully submitted.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

The request has been forwarded to your manager,  {{manager_name}}, for review and approval/rejection.

You will receive a notification once a decision has been made.

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('manager', $t$Manager Approval Request$t$, $t$Employee submits a training request (to their manager)$t$,
   $t$Training Approval Request for {{employee_name}}$t$,
   $t$Dear {{manager_name}},

{{employee_name}} has submitted a request to attend a training and is subject to your approval/rejection.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Training request justification: {{justification}}

Please review request and approve or reject through the Training Portal.

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('reminder', $t$Manager Approval Reminder$t$, $t$Training request awaiting the manager's approval (to the manager)$t$,
   $t$Action Required: Pending Training Approval - {{employee_name}}$t$,
   $t$Dear {{manager_name}},

This is a reminder that {{employee_name}} has submitted a training request that is awaiting your approval/rejection

- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('enrolled', $t$Training Request Approved$t$, $t$Manager approved the training request, or L&D registered the employee (to the employee, L&D copied)$t$,
   $t$Training Request Approved - {{training_title}}$t$,
   $t$Dear {{first_name}},

Your manager has approved you training request.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('waitlisted', $t$Waitlisted$t$, $t$Manager approved after registration closed or the class is full (to the employee, L&D copied)$t$,
   $t$Training Request Waitlisted - {{training_title}}$t$,
   $t$Dear {{first_name}},

Your manager has approved you training request.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

However, as the registration has closed, your request has been added to the waitlist.

The L&D team will notify you if an enrollment opportunity becomes available.

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;
