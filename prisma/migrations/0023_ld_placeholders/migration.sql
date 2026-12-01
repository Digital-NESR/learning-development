-- L&D's templates exactly as written in their Notifications Templates.xlsx, placeholders included ({first name}, {training name}, …).

UPDATE "notification_templates" SET "name" = $t$Training Request Submitted$t$, "trigger" = $t$Employee submits a training request (to the employee, L&D copied)$t$,
  "subject" = $t$Training Request Submitted - {training name}$t$,
  "body" = $t$Dear {first name},
Your training request has been successfully submitted.
Training details:
- Training: {training name}
- Dates: {dates}
- Location: {location}
The request has been forwarded to your manager,  {manager name}, for review and approval/rejection.
You will receive a notification once a decision has been made.
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'submitted';

UPDATE "notification_templates" SET "name" = $t$Manager Approval Request$t$, "trigger" = $t$Employee submits a training request (to their manager)$t$,
  "subject" = $t$Training Approval Request for {employee name}$t$,
  "body" = $t$Dear {manager},
{employee name} has submitted a request to attend a training and is subject to your approval/rejection.
Training details:
- Training: {training name}
- Dates: {dates}
- Location: {location}
Training request justification: {justification}
Please review request and approve or reject through the Training Portal.
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'manager';

UPDATE "notification_templates" SET "name" = $t$Manager Approval Reminder$t$, "trigger" = $t$Training request awaiting the manager's approval (to the manager)$t$,
  "subject" = $t$Action Required: Pending Training Approval - {employee name}$t$,
  "body" = $t$Dear {manager name},
This is a reminder that {employee name} has submitted a training request that is awaiting your approval/rejection
- Training: {training name}
- Dates: {dates}
- Location: {location}
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'reminder';

UPDATE "notification_templates" SET "name" = $t$Training Request Approved$t$, "trigger" = $t$Manager approved the training request, or L&D registered the employee (to the employee, L&D copied)$t$,
  "subject" = $t$Training Request Approved - {training name}$t$,
  "body" = $t$Dear {first name},
Your manager has approved you training request.
Training details:
- Training: {training name}
- Dates: {dates}
- Location: {location}
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'enrolled';

UPDATE "notification_templates" SET "name" = $t$Waitlisted$t$, "trigger" = $t$Manager approved after registration closed or the class is full (to the employee, L&D copied)$t$,
  "subject" = $t$Training Request Waitlisted - {training name}$t$,
  "body" = $t$Dear {first name},
Your manager has approved you training request. 
Training details:
- Training: {training name}
- Dates: {dates}
- Location: {location}
However, as the registration has closed, your request has been added to the waitlist.
The L&D team will notify you if an enrollment opportunity becomes available.
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'waitlisted';

UPDATE "notification_templates" SET "name" = $t$Training Request Rejected$t$, "trigger" = $t$Manager rejected the training request (to the employee, L&D copied)$t$,
  "subject" = $t$Training Request Rejected - {training name}$t$,
  "body" = $t$Dear {first name},
Please note that your training request to attend has been rejected by your manager.
Training details:
- Training: {training name}
- Dates: {dates}
- Location: {location}
Reason for decision: 
{justification}
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'declined';

UPDATE "notification_templates" SET "name" = $t$Training Request Rejected by L&D$t$, "trigger" = $t$L&D rejected the training request (to the employee, manager copied)$t$,
  "subject" = $t$Training Request Rejected by L&D - {training name}$t$,
  "body" = $t$Dear {first name},
Following L&D review, your request to attend {training name} has been rejected.
Training details:
- Training: {training name}
- Dates: {dates}
- Location: {location}
Reason for decision:
{justification}
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'ld_rejected';

UPDATE "notification_templates" SET "name" = $t$Training Cancelled$t$, "trigger" = $t$L&D cancelled the training (to all applicants, managers copied)$t$,
  "subject" = $t$Training Cancelled - {training name}$t$,
  "body" = $t$Dear {first name},
We regret to inform you that the following training session has been cancelled due to {justification}
- Training: {training name}
- Dates: {dates}
- Location: {location}
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'cancelled';

UPDATE "notification_templates" SET "name" = $t$Feedback Survey$t$, "trigger" = $t$Upon training completion (to the attendees)$t$,
  "subject" = $t$Your Feedback Matters - {training name}$t$,
  "body" = $t$Dear {first name},
Thank you for participating in the following training:
- Training: {training name}
- Dates: {dates}
- Location: {location}
Your feedback is important to us. We invite you to complete a short survey to share your experience and help us improve the quality and effectiveness of our Training sessions.
Please submit your feedback using the following link:
{survey link}
Thank you for your time and contribution.
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'survey';

UPDATE "notification_templates" SET "name" = $t$Feedback Survey Reminder$t$, "trigger" = $t$Feedback survey has not yet been completed (to attendees who haven't answered)$t$,
  "subject" = $t$Reminder: Your Feedback Matters - {training name}$t$,
  "body" = $t$Dear {first name},
A friendly reminder to complete the feedback survey for the following training:
- Training: {training name}
- Dates: {dates}
- Location: {location}
Please take a few minutes to complete the survey using the following link:
{survey link}
Best regards,
L&D Team$t$,
  "updated_at" = CURRENT_TIMESTAMP
WHERE "id" = 'survey_reminder';
