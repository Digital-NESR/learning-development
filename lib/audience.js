// Who counts as "registered", "enrolled" and "participants" for a training.
// Shared by the UI (recipient counts, roster tabs) and the server (actual recipients).

export const AUDIENCES = [
  { value: "registered", label: "Everyone who applied" },
  { value: "enrolled", label: "Registered only" },
  { value: "participants", label: "Attended" }
];

/** Request states that count as registered: everything except declined. */
export const REGISTERED_STATES = ["pending", "enrolled", "waitlist", "completed"];
export const ENROLLED_STATES = ["enrolled", "completed"];

/** Employee ids in the audience, given requests [{who, tid, state}] and attendance {"tid:who": bool}. */
export function audienceIds(audience, trainingId, requests, attended) {
  const forT = requests.filter(r => r.tid === trainingId);
  if (audience === "participants") {
    return [...new Set(forT.filter(r => attended[trainingId + ":" + r.who] === true).map(r => r.who))];
  }
  const states = audience === "enrolled" ? ENROLLED_STATES : REGISTERED_STATES;
  return [...new Set(forT.filter(r => states.includes(r.state)).map(r => r.who))];
}

/**
 * Placeholders, written the way L&D writes them in their templates: {first name}, {training name}, …
 * Each maps to a value filled per person. The older {{first_name}} style still works.
 */
const PLACEHOLDER_KEYS = {
  "first name": "first_name", "employee name": "employee_name", "manager name": "manager_name", "manager": "manager_name",
  "training name": "training_title", "session code": "session_code", "dates": "dates", "location": "location",
  "justification": "justification", "survey link": "survey_link"
};
export const PLACEHOLDERS = ["{first name}", "{employee name}", "{manager name}", "{training name}", "{session code}", "{dates}", "{location}", "{justification}", "{survey link}"];

/** True if the template uses the placeholder for this value (e.g. "dates" or "survey_link"), in either style. */
export function usesPlaceholder(text, key) {
  const t = String(text || "").toLowerCase();
  return t.includes("{{" + key + "}}") || Object.entries(PLACEHOLDER_KEYS).some(([name, k]) => k === key && t.includes("{" + name + "}"));
}

/** Replaces placeholders ({first name} or {{first_name}}) in a template string. Unknown ones are left as-is. */
export function fillPlaceholders(text, values) {
  return String(text || "")
    .replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => (values[k] != null ? String(values[k]) : m))
    .replace(/\{\s*([a-zA-Z ]+?)\s*\}/g, (m, name) => {
      const k = PLACEHOLDER_KEYS[name.toLowerCase()];
      return k && values[k] != null ? String(values[k]) : m;
    });
}
