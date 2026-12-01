-- L&D's official email wording (Notifications Templates.xlsx, 1 Dec 2026). Replaces every template, edited or not.
-- The separate "Manager Decision (to L&D)" email is gone: L&D is now copied on the employee's email instead.
DELETE FROM "notification_templates" WHERE "id" = 'ld_decision';

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('submitted', $t$Training Request Submitted$t$, $t$Employee submits a training request (to the employee, L&D copied)$t$,
   $t$Training Request Submitted - {{training_title}}$t$,
   $t$Dear {{first_name}},

Your training request has been successfully submitted.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

The request has been forwarded to your manager, {{manager_name}}, for review and approval/rejection.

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

Please review the request and approve or reject it through the Training Portal.

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('reminder', $t$Manager Approval Reminder$t$, $t$Training request awaiting the manager's approval (to the manager)$t$,
   $t$Action Required: Pending Training Approval - {{employee_name}}$t$,
   $t$Dear {{manager_name}},

This is a reminder that {{employee_name}} has submitted a training request that is awaiting your approval/rejection.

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

Your manager has approved your training request.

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

Your manager has approved your training request.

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

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('declined', $t$Training Request Rejected$t$, $t$Manager rejected the training request (to the employee, L&D copied)$t$,
   $t$Training Request Rejected - {{training_title}}$t$,
   $t$Dear {{first_name}},

Please note that your training request to attend has been rejected by your manager.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Reason for decision:
{{justification}}

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('ld_rejected', $t$Training Request Rejected by L&D$t$, $t$L&D rejected the training request (to the employee, manager copied)$t$,
   $t$Training Request Rejected by L&D - {{training_title}}$t$,
   $t$Dear {{first_name}},

Following L&D review, your request to attend {{training_title}} has been rejected.

Training details:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Reason for decision:
{{justification}}

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('cancelled', $t$Training Cancelled$t$, $t$L&D cancelled the training (to all applicants, managers copied)$t$,
   $t$Training Cancelled - {{training_title}}$t$,
   $t$Dear {{first_name}},

We regret to inform you that the following training session has been cancelled due to {{justification}}

- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('survey', $t$Feedback Survey$t$, $t$Upon training completion (to the attendees)$t$,
   $t$Your Feedback Matters - {{training_title}}$t$,
   $t$Dear {{first_name}},

Thank you for participating in the following training:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Your feedback is important to us. We invite you to complete a short survey to share your experience and help us improve the quality and effectiveness of our Training sessions.

Please submit your feedback using the following link:
{{survey_link}}

Thank you for your time and contribution.

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;

INSERT INTO "notification_templates" ("id", "name", "trigger", "subject", "body", "updated_at") VALUES
  ('survey_reminder', $t$Feedback Survey Reminder$t$, $t$Feedback survey has not yet been completed (to attendees who haven't answered)$t$,
   $t$Reminder: Your Feedback Matters - {{training_title}}$t$,
   $t$Dear {{first_name}},

A friendly reminder to complete the feedback survey for the following training:
- Training: {{training_title}}
- Dates: {{dates}}
- Location: {{location}}

Please take a few minutes to complete the survey using the following link:
{{survey_link}}

Best regards,
L&D Team$t$,
   CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "name" = EXCLUDED."name", "trigger" = EXCLUDED."trigger", "subject" = EXCLUDED."subject", "body" = EXCLUDED."body", "updated_at" = CURRENT_TIMESTAMP;
