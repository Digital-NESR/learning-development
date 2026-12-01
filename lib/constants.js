// Shared lookup lists and defaults (used by the UI, server actions and the seed script).

export const CATEGORIES = ["Finance","General Technical Awareness","HSE","Management","Operation Management","Sales, Contracting & Tendering","Soft Skills","Supervisory","Technical Operations"];
export const TYPES = ["Technical","Non Technical","HSE"];
/** How a session is delivered (calendar "Delivery Method"). */
export const DELIVERY_METHODS = ["In-Person","Online","Hybrid"];
export const LOCATIONS = ["Al Khobar, KSA","Dammam, KSA","Abu Dhabi, UAE","Dubai, UAE","Cairo, Egypt","Houston, USA","Online Training"];
export const DEPTS = ["Operations","Engineering","Finance","HSE","Supply Chain","Human Resources","Sales & Commercial","IT"];
/** Nationality (for visas): every country, alphabetical. "Other" is kept for anything not listed. */
export const NATIONALITIES = [
  "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan",
  "Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana",
  "Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad",
  "Chile","China","Colombia","Comoros","Congo","Costa Rica","Cote d'Ivoire","Croatia","Cuba","Cyprus","Czech Republic",
  "Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador",
  "Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana",
  "Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hong Kong","Hungary","Iceland","India","Indonesia",
  "Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kosovo","Kuwait","Kyrgyzstan","Laos",
  "Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives",
  "Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco",
  "Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea",
  "North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland",
  "Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa",
  "San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia",
  "Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland",
  "Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan",
  "Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City",
  "Venezuela","Vietnam","Yemen","Zambia","Zimbabwe",
  "Stateless","Other"
];

/** How many managers above the requester must approve. The design uses one level. */
export const APPROVAL_LEVELS = 1;

export const SEED_TRAININGS = [
  {code:"TNT-01", title:"Technical For Non Technical (UAE Staff)", category:"General Technical Awareness", type:"Non Technical", start:"2026-09-21", end:"2026-09-24", location:"Abu Dhabi, UAE", seats:20, enrolled:20, instructor:"A. Rahman", desc:"Four-day immersion giving non-technical staff a working vocabulary of NESR service lines, well construction and field operations."},
  {code:"LDR-04", title:"Leadership Essentials for New Managers", category:"Supervisory", type:"Non Technical", start:"2026-09-28", end:"2026-09-30", location:"Dubai, UAE", seats:25, enrolled:18, instructor:"K. Mansour", desc:"Practical toolkit for first-time people managers: delegation, feedback conversations, and performance planning the NESR way."},
  {code:"SFT-02", title:"Presentation Skills Masterclass", category:"Soft Skills", type:"Non Technical", start:"2026-09-07", end:"2026-09-08", location:"Online Training", seats:25, enrolled:23, instructor:"L. Brennan", desc:"Structure, deliver and defend a business presentation to client and executive audiences."},
  {code:"FIN-02", title:"Financial Acumen for Non-Finance", category:"Finance", type:"Non Technical", start:"2026-10-05", end:"2026-10-07", location:"Cairo, Egypt", seats:20, enrolled:11, instructor:"M. Fahmy", desc:"Read a P&L, understand cost drivers of a service line, and build a defensible budget request."},
  {code:"OPS-07", title:"Well Intervention Fundamentals", category:"Operation Management", type:"Technical", start:"2026-10-12", end:"2026-10-16", location:"Dammam, KSA", seats:16, enrolled:9, instructor:"R. Delgado", desc:"Intervention techniques, tool strings, and job-planning workflows with hands-on yard exercises."},
  {code:"TNT-02", title:"Technical For Non Technical (KSA Staff)", category:"General Technical Awareness", type:"Non Technical", start:"2026-10-18", end:"2026-10-22", location:"Al Khobar, KSA", seats:24, enrolled:21, instructor:"A. Rahman", desc:"Five-day KSA cohort of the flagship technical awareness program, including a field visit."},
  {code:"HSE-03", title:"Defensive Driving (Desert Operations)", category:"HSE", type:"HSE", start:"2026-10-26", end:"2026-10-27", location:"Al Khobar, KSA", seats:20, enrolled:14, instructor:"S. Alotaibi", desc:"Mandatory certification for all staff driving company vehicles in remote and desert terrain."},
  {code:"SCT-05", title:"Contract Negotiation & Tendering", category:"Sales, Contracting & Tendering", type:"Non Technical", start:"2026-11-02", end:"2026-11-04", location:"Houston, USA", seats:18, enrolled:6, instructor:"J. Whitfield", desc:"Bid strategy, commercial terms and negotiation practice using real NESR tender scenarios."},
  {code:"SFT-09", title:"Effective Business Writing", category:"Soft Skills", type:"Non Technical", start:"2026-11-09", end:"2026-11-10", location:"Online Training", seats:30, enrolled:12, instructor:"L. Brennan", desc:"Write clear reports, emails and client updates in plain US English."},
  {code:"TNT-03", title:"Technical For Non Technical (Egypt & Libya Staff)", category:"General Technical Awareness", type:"Non Technical", start:"2026-11-15", end:"2026-11-18", location:"Cairo, Egypt", seats:24, enrolled:20, instructor:"A. Rahman", desc:"Regional cohort covering service lines, HSE basics and operational terminology."},
  {code:"TEC-12", title:"Coiled Tubing Level II", category:"Technical Operations", type:"Technical", start:"2026-11-23", end:"2026-11-27", location:"Dammam, KSA", seats:12, enrolled:8, instructor:"R. Delgado", desc:"Advanced coiled tubing operations, fatigue management and job design. Level I certification required."},
  {code:"OPS-03", title:"Supply Chain & Inventory Control", category:"Operation Management", type:"Non Technical", start:"2026-12-01", end:"2026-12-02", location:"Al Khobar, KSA", seats:20, enrolled:7, instructor:"N. Iyer", desc:"Stock policy, demand planning and warehouse KPIs across NESR bases."},
  {code:"MGT-06", title:"Project Management Fundamentals", category:"Management", type:"Non Technical", start:"2026-12-07", end:"2026-12-10", location:"Dubai, UAE", seats:20, enrolled:4, instructor:"K. Mansour", desc:"Scope, schedule and risk management for service delivery and internal improvement projects."},
  {code:"HSE-08", title:"Incident Investigation & Root Cause", category:"HSE", type:"HSE", start:"2026-12-14", end:"2026-12-16", location:"Al Khobar, KSA", seats:16, enrolled:10, instructor:"S. Alotaibi", desc:"Structured investigation method, evidence handling and corrective action design."}
];

export const DEFAULT_TEMPLATES = [
  {id:"submitted", name:"Training Request Submitted", trigger:"Employee submits a training request (to the employee, L&D copied)",
   subject:"Training Request Submitted - {{training_title}}",
   body:"Dear {{first_name}},\n\nYour training request has been successfully submitted.\n\nTraining details:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nThe request has been forwarded to your manager, {{manager_name}}, for review and approval/rejection.\n\nYou will receive a notification once a decision has been made.\n\nBest regards,\nL&D Team"},
  {id:"manager", name:"Manager Approval Request", trigger:"Employee submits a training request (to their manager)",
   subject:"Training Approval Request for {{employee_name}}",
   body:"Dear {{manager_name}},\n\n{{employee_name}} has submitted a request to attend a training and is subject to your approval/rejection.\n\nTraining details:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nTraining request justification: {{justification}}\n\nPlease review the request and approve or reject it through the Training Portal.\n\nBest regards,\nL&D Team"},
  {id:"reminder", name:"Manager Approval Reminder", trigger:"Training request awaiting the manager's approval (to the manager)",
   subject:"Action Required: Pending Training Approval - {{employee_name}}",
   body:"Dear {{manager_name}},\n\nThis is a reminder that {{employee_name}} has submitted a training request that is awaiting your approval/rejection.\n\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nBest regards,\nL&D Team"},
  {id:"enrolled", name:"Training Request Approved", trigger:"Manager approved the training request, or L&D registered the employee (to the employee, L&D copied)",
   subject:"Training Request Approved - {{training_title}}",
   body:"Dear {{first_name}},\n\nYour manager has approved your training request.\n\nTraining details:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nBest regards,\nL&D Team"},
  {id:"waitlisted", name:"Waitlisted", trigger:"Manager approved after registration closed or the class is full (to the employee, L&D copied)",
   subject:"Training Request Waitlisted - {{training_title}}",
   body:"Dear {{first_name}},\n\nYour manager has approved your training request.\n\nTraining details:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nHowever, as the registration has closed, your request has been added to the waitlist.\n\nThe L&D team will notify you if an enrollment opportunity becomes available.\n\nBest regards,\nL&D Team"},
  {id:"declined", name:"Training Request Rejected", trigger:"Manager rejected the training request (to the employee, L&D copied)",
   subject:"Training Request Rejected - {{training_title}}",
   body:"Dear {{first_name}},\n\nPlease note that your training request to attend has been rejected by your manager.\n\nTraining details:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nReason for decision:\n{{justification}}\n\nBest regards,\nL&D Team"},
  {id:"ld_rejected", name:"Training Request Rejected by L&D", trigger:"L&D rejected the training request (to the employee, manager copied)",
   subject:"Training Request Rejected by L&D - {{training_title}}",
   body:"Dear {{first_name}},\n\nFollowing L&D review, your request to attend {{training_title}} has been rejected.\n\nTraining details:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nReason for decision:\n{{justification}}\n\nBest regards,\nL&D Team"},
  {id:"cancelled", name:"Training Cancelled", trigger:"L&D cancelled the training (to all applicants, managers copied)",
   subject:"Training Cancelled - {{training_title}}",
   body:"Dear {{first_name}},\n\nWe regret to inform you that the following training session has been cancelled due to {{justification}}\n\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nBest regards,\nL&D Team"},
  {id:"survey", name:"Feedback Survey", trigger:"Upon training completion (to the attendees)",
   subject:"Your Feedback Matters - {{training_title}}",
   body:"Dear {{first_name}},\n\nThank you for participating in the following training:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nYour feedback is important to us. We invite you to complete a short survey to share your experience and help us improve the quality and effectiveness of our Training sessions.\n\nPlease submit your feedback using the following link:\n{{survey_link}}\n\nThank you for your time and contribution.\n\nBest regards,\nL&D Team"},
  {id:"survey_reminder", name:"Feedback Survey Reminder", trigger:"Feedback survey has not yet been completed (to attendees who haven't answered)",
   subject:"Reminder: Your Feedback Matters - {{training_title}}",
   body:"Dear {{first_name}},\n\nA friendly reminder to complete the feedback survey for the following training:\n- Training: {{training_title}}\n- Dates: {{dates}}\n- Location: {{location}}\n\nPlease take a few minutes to complete the survey using the following link:\n{{survey_link}}\n\nBest regards,\nL&D Team"}
];

/** Demo people for LD_DEMO_LOGIN (testing before SSO is live). Mirrors the design's sample org. */
export const DEMO_PEOPLE = [
  {email:"tarek.boutros@demo.nesr.com", name:"Tarek Boutros", nesrId:"10007", title:"VP Operations", department:"Executive", location:"Houston, USA", boss:null},
  {email:"nadia.farouk@demo.nesr.com", name:"Nadia Farouk", nesrId:"10044", title:"Regional Director, MENA", department:"Operations", location:"Dubai, UAE", boss:"tarek.boutros@demo.nesr.com"},
  {email:"yousef.alqahtani@demo.nesr.com", name:"Yousef Al-Qahtani", nesrId:"10182", title:"Operations Manager", department:"Operations", location:"Al Khobar, KSA", boss:"nadia.farouk@demo.nesr.com"},
  {email:"mohammed.alharbi@demo.nesr.com", name:"Mohammed Al-Harbi", nesrId:"10428", title:"Field Engineer II", department:"Operations", location:"Al Khobar, KSA", boss:"yousef.alqahtani@demo.nesr.com"},
  {email:"sara.okonkwo@demo.nesr.com", name:"Sara Okonkwo", nesrId:"11290", title:"Wireline Engineer", department:"Engineering", location:"Dubai, UAE", boss:"yousef.alqahtani@demo.nesr.com"},
  {email:"huda.alsayegh@demo.nesr.com", name:"Huda Al-Sayegh", nesrId:"10310", title:"L&D Administrator", department:"Human Resources", location:"Al Khobar, KSA", boss:"nadia.farouk@demo.nesr.com", admin:true}
];

/** The training cycle the portal is planning for, shown on the dashboards ("2027 Training Cycle"). */
export const TRAINING_CYCLE_YEAR = 2027;

/** Attendance sheet templates (templates/attendance-<value>.docx): NESR, External (the CPVEN layout) and the vendors' own. */
export const SHEET_TEMPLATES = [
  { value: "nesr", label: "NESR" },
  { value: "cpven", label: "External" },
  { value: "strategic", label: "Strategic Transformation" },
  { value: "synapsco", label: "SynapsCo Learning" }
];

/**
 * Training statuses set by L&D (value stored in the database → label shown). Only "open" accepts requests.
 * Four statuses only: "ongoing" was merged into "open" (migration 0018) and "class_full" into
 * "registration_closed" (migration 0019). A full class is still detected from the seat count.
 */
export const TRAINING_STATUSES = [
  { value: "open", label: "Registration Open" },
  { value: "registration_closed", label: "Registration Closed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" }
];
export const statusLabel = v => (TRAINING_STATUSES.find(s => s.value === v) || TRAINING_STATUSES[0]).label;

/** Organisations offered when L&D adds an external participant (the organisation itself is free text). */
export const EXTERNAL_ORGS = ["External"];
