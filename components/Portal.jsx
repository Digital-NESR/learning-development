"use client";
// Portal state + view-model. Ported from the logic block of design/LD Portal.dc.html;
// data comes from the database (lib/data.ts) and changes go through server actions (app/actions.ts).
import React from "react";
import PortalView from "./PortalView";
import * as actions from "@/app/actions";
import { APPROVAL_LEVELS, CATEGORIES, DELIVERY_METHODS, DEPTS, EXTERNAL_ORGS, LOCATIONS, NATIONALITIES, SHEET_TEMPLATES, TRAINING_CYCLE_YEAR, TRAINING_STATUSES, TYPES, statusLabel } from "@/lib/constants.js";
import { AUDIENCES, ENROLLED_STATES, PLACEHOLDERS, REGISTERED_STATES, audienceIds } from "@/lib/audience.js";
import { dateRange } from "@/lib/training-format.js";
import { trainingDays, weekdayDate } from "@/lib/training-days.js";
import { waitlistKind, waitlistReason } from "@/lib/waitlist.js";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const STATE_STYLE = {
  pending:   {label:"Pending Approval",  bg:"#FDF2D9", fg:"#8A6100"},
  enrolled:  {label:"Approved",          bg:"#C5E0D2", fg:"#1F5E3A"},
  waitlist:  {label:"Waitlisted",        bg:"#E3EEFA", fg:"#1F4E79"},
  rejected:  {label:"Rejected",          bg:"#F7DEDE", fg:"#8A2B2B"},
  completed: {label:"Completed",         bg:"#C5E0D2", fg:"#1F5E3A"}
};

const TRAINING_STATUS_STYLE = {
  open:                {bg:"#C5E0D2", fg:"#1F5E3A"},
  ongoing:             {bg:"#E3EEFA", fg:"#1F4E79"},
  completed:           {bg:"#EEF1EF", fg:"#3E403E"},
  class_full:          {bg:"#FDF2D9", fg:"#8A6100"},
  registration_closed: {bg:"#EEF1EF", fg:"#58595B"},
  cancelled:           {bg:"#F7DEDE", fg:"#8A2B2B"}
};
const MONTH_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtDate = iso => Number(iso.slice(8, 10)) + " " + MONTH_SHORT[Number(iso.slice(5, 7)) - 1] + " " + iso.slice(0, 4);

const RESOURCES = [
  {title:"Training Portal User Guide", desc:"How to find a training, register and follow your request, with screenshots.", meta:"PDF"},
  {title:"L&D Organization Chart", desc:"Who to contact in the Learning & Development team by region and discipline.", meta:"PDF · 620 KB"}
];

/** Calendar order: open for registration first, then closed, cancelled and completed. */
const STATUS_ORDER = ["open", "registration_closed", "cancelled", "completed"];

function initialsOf(n){ return String(n||"?").split(" ").map(w => w[0]).slice(0,2).join(""); }
const pad = n => String(n).padStart(2, "0");
const todayIso = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const isoMs = s => Date.UTC(Number(s.slice(0,4)), Number(s.slice(5,7)) - 1, Number(s.slice(8,10)));
const withOption = (opts, v) => v && !opts.includes(v) ? [v].concat(opts) : opts;

export default class Portal extends React.Component {
  constructor(props) {
    super(props);
    const d = props.initial;
    const now = new Date();
    this.state = Object.assign({
      teamOpen: {},
      rejectFor: null, rejectText: "", rejectError: false,
      dashCard: null,
      editorError: false,
      screen: "calendar", // the Training Calendar is the landing page
      calView: "table",
      month: now.getMonth(), calYear: now.getFullYear(),
      q: "", fType: "All", fCat: "All", fLoc: "All", fStatus: "", addValue: "", extName: "", extOrg: "", extEmail: "",
      ldReject: null, // L&D rejecting someone: {id, name, code, text, error}
      detailId: null,
      form: null,
      justification: "",
      editor: null,
      sessionId: null,
      busy: false,
      rosterTab: "registered",
      mail: {trainingId: "", audience: "registered", templateId: "", subject: "", body: "", picked: {}},
      plate: {trainingId: "", who: "enrolled", brand: "nesr", picked: {}, typedNames: "", withInstructor: false, instructors: [{name: "", role: "Instructor"}], from: "", to: ""},
      cert: {trainingId: "", who: "participants", brand: "nesr", picked: {}, typedNames: "", instructorName: "", instructorTitle: "Instructor", signature: "", sigName: "", signName: false,
        third: false, thirdName: "", thirdTitle: "", thirdSig: "", thirdSigName: "", thirdSignName: false},
      sheet: {trainingId: "", template: "nesr"},
      surveyOpen: {},
      approvalsQ: "", teamQ: "", waitTab: "all",
      prof: null, // instructor profile being added / edited (L&D)
      outl: null, // training outline being added / edited (L&D)
      histQ: "", histResults: null, histImport: null, // Training History page (L&D)
      changeLog: null, // {id, entries, loading} for the open session (L&D)
      attRep: {year: String(new Date().getFullYear()), month: "", quarter: "", type: ""},
      toast: null
    }, this.fromSnapshot(d));
  }

  fromSnapshot(d) {
    return {
      meId: d.meId, isAdminUser: d.isAdmin, canManage: d.canManage, people: d.people,
      trainings: d.trainings, requests: d.requests, attended: d.attended, days: d.days || {}, surveyAnswered: d.surveyAnswered || {},
      templatesOff: d.templatesOff, templateRows: d.templates, mailInfo: d.mail, directory: d.directory || [], instructors: d.instructors || [], outlines: d.outlines || [],
      history: d.history || {}, historyStats: d.historyStats || null
    };
  }

  componentDidUpdate(_, prev) {
    const st = this.state;
    if (st.screen === "session" && st.sessionId && (prev.screen !== "session" || prev.sessionId !== st.sessionId)) this.loadLog(st.sessionId);
  }

  async loadLog(id) {
    this.setState(s => ({changeLog: {id, entries: s.changeLog && s.changeLog.id === id ? s.changeLog.entries : [], loading: true}}));
    try {
      const res = await fetch("/api/changelog?id=" + encodeURIComponent(id));
      const out = await res.json().catch(() => ({}));
      if (this.state.sessionId === id) this.setState({changeLog: {id, entries: res.ok ? out.entries || [] : [], loading: false}});
    } catch {
      this.setState(s => ({changeLog: Object.assign({}, s.changeLog, {loading: false})}));
    }
  }

  componentWillUnmount() { clearTimeout(this._tt); clearTimeout(this._hq); }

  flash(title, body) {
    clearTimeout(this._tt);
    this.setState({toast: {title, body}});
    this._tt = setTimeout(() => this.setState({toast: null}), 4200);
  }

  /** Calls a server action and swaps in the fresh data. Only problems show a pop-up. Resolves to true when it saved. */
  async act(promiseFn, title, body, extra, op = "action") {
    if (this.state.busy) return false;
    this.setState({busy: true, busyOp: op});
    try {
      const res = await promiseFn();
      if (res.ok) {
        this.setState(Object.assign(this.fromSnapshot(res.data), extra || {}, {busy: false, busyOp: null}));
        if (this.state.screen === "session" && this.state.sessionId) this.loadLog(this.state.sessionId);
        // No "saved" pop-up: L&D asked for success messages to go (the emails and the page itself show the result)
        return true;
      } else {
        this.setState({busy: false, busyOp: null});
        this.flash("Couldn't save that change", res.error);
      }
    } catch (e) {
      this.setState({busy: false, busyOp: null});
      if (/server action|deployment/i.test(String(e && e.message)))
        this.flash("The portal was updated", "Refresh the page (F5) and try again. Nothing was saved.");
      else
        this.flash("Couldn't reach the server", "Check your connection and try again.");
    }
    return false;
  }

  /**
   * Attendance clicks: the mark shows at once and is saved in the background, so L&D can mark people quickly.
   * Fresh data from the server is applied once the last pending save finishes; a failed save is shown and undone.
   */
  saveAttendance(optimistic, save, failTitle) {
    this.setState(optimistic);
    this._attPending = (this._attPending || 0) + 1;
    const done = res => {
      this._attPending--;
      if (!res || !res.ok) {
        this.flash(failTitle, (res && res.error) || "Check your connection and try again.");
        if (!this._attPending) this.refreshQuiet();
      } else if (!this._attPending) {
        this.setState(this.fromSnapshot(res.data));
      }
    };
    save().then(done, () => done(null));
  }

  /** Overall result for one person: true = attended (every day present), "partial", false = no show. */
  markOverall(t, pk, mark) {
    const key = t.id + ":" + pk;
    this.saveAttendance(s => {
      const out = {attended: Object.assign({}, s.attended, {[key]: mark})};
      if (mark === true) out.days = Object.assign({}, s.days, {[key]: Object.fromEntries(trainingDays(t.start, t.end).map(d => [d, true]))});
      out.requests = s.requests.map(r => r.tid !== t.id || r.who !== pk ? r
        : mark === true && r.state === "enrolled" ? Object.assign({}, r, {state: "completed"})
        : mark !== true && r.state === "completed" ? Object.assign({}, r, {state: "enrolled"}) : r);
      return out;
    }, () => actions.setAttendance(t.id, pk, mark), "Couldn't save the attendance");
  }

  /** One day for one person: true present, false absent, null cleared. The overall result follows from the server. */
  markDay(t, pk, day, value) {
    const key = t.id + ":" + pk;
    this.saveAttendance(s => {
      const marks = Object.assign({}, s.days[key] || {});
      if (value === null) delete marks[day]; else marks[day] = value;
      return {days: Object.assign({}, s.days, {[key]: marks})};
    }, () => actions.setDayAttendance(t.id, pk, day, value), "Couldn't save the day");
  }

  /** Re-reads data from the server in the background (e.g. latest seat counts). */
  async refreshQuiet() {
    try {
      const res = await actions.refresh();
      if (res.ok) this.setState(this.fromSnapshot(res.data));
    } catch { /* keep what we have */ }
  }

  P(id) { return this.state.people[id]; }
  t(id) { return this.state.trainings.find(x => x.id === id); }
  me() { return this.P(this.state.meId); }

  chainFor(key) {
    const out = []; let cur = (this.P(key) || {}).boss;
    while (cur && this.P(cur) && out.length < APPROVAL_LEVELS && cur !== key) { out.push(cur); cur = this.P(cur).boss; }
    return out;
  }
  /** Completed trainings for a person, newest first: imported records from before the portal + trainings completed in the portal. */
  historyOf(key) {
    const st = this.state;
    const portal = st.requests.filter(r => r.who === key && r.state === "completed").map(r => this.t(r.tid)).filter(Boolean)
      .map(t => ({title: t.title, year: Number(t.end.slice(0, 4)), meta: "Completed in the portal · " + this.range(t) + " · " + t.location}));
    const imported = ((st.history || {})[key] || []).map(h => ({title: h.title, year: h.year, meta: h.year ? "Completed in " + h.year : "Year not recorded"}));
    return portal.concat(imported)
      .sort((a, b) => (b.year || 0) - (a.year || 0) || a.title.localeCompare(b.title))
      .map(x => Object.assign(x, {yearLabel: x.year ? String(x.year) : "—"}));
  }
  reportsOf(key) { return Object.keys(this.state.people).filter(k => this.P(k).boss === key); }

  dayNum(s) { return Number(s.slice(8, 10)); }
  monNum(s) { return Number(s.slice(5, 7)) - 1; }
  yearOf(s) { return Number(s.slice(0, 4)); }
  range(t) {
    const a = this.dayNum(t.start), b = this.dayNum(t.end);
    const ma = this.monNum(t.start), mb = this.monNum(t.end);
    return ma === mb ? a + "–" + b + " " + SHORT[mb] + " " + this.yearOf(t.end) : a + " " + SHORT[ma] + " – " + b + " " + SHORT[mb];
  }
  days(t) { return Math.round((isoMs(t.end) - isoMs(t.start)) / 86400000) + 1; }

  ageDays(r) { return Math.max(0, Math.round((Date.now() - new Date(r.submittedAt).getTime()) / 86400000)); }

  seatState(t) {
    const left = t.seats - t.enrolled;
    if (left <= 0) return {label:"Class Full", bg:"#EEF1EF", fg:"#4A4B4D", bar:"#58595B"};
    if (left <= 4) return {label:"Filling Up", bg:"#DCEBE3", fg:"#1F5E3A", bar:"#6AAF8E"};
    return {label:"Seats Open", bg:"#C5E0D2", fg:"#1F5E3A", bar:"#2A7E4F"};
  }

  filtered() {
    const st = this.state, q = st.q.trim().toLowerCase();
    return st.trainings.filter(t => {
      if (q && (t.title + " " + t.code + " " + t.category).toLowerCase().indexOf(q) < 0) return false;
      if (st.fType !== "All" && t.type !== st.fType) return false;
      if (st.fCat !== "All" && t.category !== st.fCat) return false;
      if (st.fLoc !== "All" && t.location !== st.fLoc) return false;
      if (st.fStatus && t.status !== st.fStatus) return false;
      return true;
    }).sort((a, b) => (st.screen === "calendar" ? STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) : 0) || (a.start < b.start ? -1 : 1));
  }

  photoFor(t) {
    if (!t) return "/assets/photo-crew-walking.png";
    if (t.type === "HSE") return "/assets/photo-toolbox-talk.png";
    if (t.type === "Technical") return "/assets/photo-wellhead.png";
    return "/assets/photo-crew-walking.png";
  }

  defaultForm() {
    const p = this.me();
    const boss = p.boss ? this.P(p.boss) : null;
    return {nesrId: p.nesrId === "—" ? "" : p.nesrId, name: p.name, loc: p.loc || "", dept: p.dept || "",
      nat: "", mgr: boss ? boss.email : ""};
  }

  openDetail(id) {
    this.setState({detailId: id, justification: "", formError: false, form: this.state.form || this.defaultForm()});
    this.refreshQuiet(); // so seats left are current
  }

  /** Training status badge (label + colours). */
  regStyle(t) {
    return Object.assign({label: statusLabel(t.status)}, TRAINING_STATUS_STYLE[t.status] || TRAINING_STATUS_STYLE.open);
  }

  row(t, i) {
    const reg = this.regStyle(t);
    return {
      id: t.id, code: t.code, title: t.title, category: t.category, type: t.type,
      dates: this.range(t), location: t.location, st: reg, photo: this.photoFor(t), closed: !t.registrationOpen,
      targetAudience: t.targetAudience || "—", provider: t.provider || "—", instructor: t.instructor || "—",
      quarter: "Q" + (Math.floor((Number(t.start.slice(5, 7)) - 1) / 3) + 1), month: MONTH_SHORT[Number(t.start.slice(5, 7)) - 1],
      startLabel: fmtDate(t.start), endLabel: fmtDate(t.end),
      duration: this.days(t) + (this.days(t) === 1 ? " day" : " days"),
      delivery: t.deliveryMethod || "—", capacity: String(t.seats),
      zebra: i % 2 ? "#FAFBFA" : "#FFFFFF",
      cta: t.registrationOpen ? "Register →" : "View details →",
      onClick: () => this.openDetail(t.id)
    };
  }

  setForm(k) { return e => this.setState({form: Object.assign({}, this.state.form, {[k]: e.target.value})}); }
  setEditor(k) { return e => this.setState({editor: Object.assign({}, this.state.editor, {[k]: e.target.value})}); }

  submitRequest() {
    const t = this.t(this.state.detailId);
    if (!t) return;
    const chain = this.chainFor(this.state.meId);
    const form = this.state.form || this.defaultForm();
    const blank = v => !String(v ?? "").trim();
    const missing = [blank(form.nesrId) && "NESR ID", blank(form.name) && "full name", !form.loc && "work location", !form.dept && "department",
      !form.nat && "nationality", !chain.length && !/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(String(form.mgr || "").trim()) && "approver email",
      blank(this.state.justification) && "business justification"].filter(Boolean);
    if (missing.length) {
      this.setState({formError: true});
      this.flash("Some details are missing", "Please fill in: " + missing.join(", ") + ".");
      return;
    }
    const next = chain.length ? this.P(chain[0]) : null;
    this.act(() => actions.submitRequest({trainingId: t.id, justification: this.state.justification, form}),
      "Request submitted",
      "Sent to " + (next ? next.name + (next.title ? " (" + next.title + ")" : "") : form.mgr) +
        " for approval. Once approved you're registered, or waitlisted if the class is full or registration has closed.",
      {detailId: null, justification: "", formError: false});
  }

  saveTraining() {
    const ed = this.state.editor;
    if (ed.kind === "template") {
      this.act(() => actions.saveTemplate(ed), "Template saved", ed.name + " was updated.", {editor: null});
      return;
    }
    const blank = v => !String(v ?? "").trim();
    const missing = [["code","session code"],["instructor","instructor"],["title","training title"],["type","training category"],["category","training subcategory"],["status","status"],
      ["start","start date"],["end","end date"],["location","location"],["deliveryMethod","delivery method"],["seats","seat capacity"],["desc","description"]]
      .filter(([k]) => blank(ed[k])).map(([, label]) => label);
    if (!blank(ed.seats) && !(Math.floor(Number(ed.seats)) >= 1)) missing.push("seat capacity (a number, at least 1)");
    if (missing.length) {
      this.setState({editorError: true});
      this.flash("Some fields are empty", "Please fill in: " + missing.join(", ") + ".");
      return;
    }
    if (ed.end < ed.start) {
      this.setState({editorError: true});
      this.flash("Check the dates", "The end date must be on or after the start date.");
      return;
    }
    if (ed.id && String(ed.reason || "").trim().length < 3) {
      this.setState({editorError: true});
      this.flash("Reason needed", "Say why the session is being changed. It is kept in the session's change log.");
      return;
    }
    this.act(() => actions.saveTraining(ed), ed.id ? "Training updated" : "Training published", ed.code + " — " + ed.title, {editor: null, editorError: false});
  }

  setMail(patch) { this.setState({mail: Object.assign({}, this.state.mail, patch)}); }
  setPlate(patch) { this.setState({plate: Object.assign({}, this.state.plate, patch)}); }
  setCert(patch) { this.setState({cert: Object.assign({}, this.state.cert, patch)}); }

  /** Reads the chosen signature image into a data URL (kept in the browser until certificates are made). */
  pickSignature(e, which = "instructor") {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) return this.flash("Use a PNG or JPG", "The signature must be an image file (PNG works best, ideally with a transparent background).");
    if (file.size > 1500000) return this.flash("Image too large", "Use a signature image under 1.5 MB.");
    const reader = new FileReader();
    reader.onload = () => this.setCert(which === "third" ? {thirdSig: String(reader.result), thirdSigName: file.name} : {signature: String(reader.result), sigName: file.name});
    reader.readAsDataURL(file);
  }

  /** L&D: opens the Reject window for a request (approved, pending, waitlisted or from a cancelled session). */
  openLdReject(r) {
    const t = this.t(r.tid) || {code: "", title: ""};
    const p = this.P(r.who) || {name: (r.form || {}).name || "this person"};
    this.setState({ldReject: {id: r.id, name: p.name, code: t.code, title: t.title, stateLabel: (STATE_STYLE[r.state] || STATE_STYLE.pending).label.toLowerCase(), text: "", error: false}});
  }

  /** L&D: rejects with the justification (required). One email goes to the employee and their manager. */
  confirmLdReject() {
    const lr = this.state.ldReject;
    if (!lr) return;
    const text = lr.text.trim();
    if (text.length < 3) {
      this.setState({ldReject: Object.assign({}, lr, {error: true})});
      return this.flash("Justification needed", "Write why " + lr.name + " is rejected. It is sent to them and their manager, and kept for reporting.");
    }
    this.act(() => actions.rejectRequest(lr.id, text), null, null, {ldReject: null});
  }

  /** Sets a training's status (L&D). Cancelling emails everyone still registered. */
  changeStatus(t, status) {
    if (status === t.status) return;
    let reason = "";
    if (status === "cancelled") {
      // The reason goes into the cancellation email ("…has been cancelled due to <reason>") and the change log
      const n = this.state.requests.filter(x => x.tid === t.id && ["pending", "enrolled", "waitlist"].includes(x.state)).length;
      reason = window.prompt("Cancel " + t.code + " — " + t.title + "? It stays in the calendar marked Cancelled." +
        (n ? "\n\n" + n + (n === 1 ? " registered person" : " registered people") + " and their managers will be emailed." : "") +
        "\n\nReason for cancelling (the email says \"cancelled due to …\"):", "");
      if (reason === null) return;
      if (reason.trim().length < 3) return this.flash("Reason needed", "Please give the reason for cancelling. It is included in the email to the applicants.");
    }
    if (this.state.busy) return;
    // Show the new status straight away; the save and data refresh follow in the background
    const withStatus = s => this.state.trainings.map(x => x.id === t.id ? Object.assign({}, x, {status: s, registrationOpen: s === "open"}) : x);
    this.setState({trainings: withStatus(status)});
    this.act(() => actions.setTrainingStatus(t.id, status, reason), "Status updated", t.code + " is now " + statusLabel(status) + "." +
      (status === "open" ? " Employees can request it." : t.status === "open" ? " New requests are closed." : ""))
      .then(saved => { if (!saved) this.setState({trainings: withStatus(t.status)}); });
  }

  /** L&D: imports the consolidated training-history workbook (replaces the previous import). */
  async importHistory(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file || this.state.busy) return;
    if (!/\.xlsx$/i.test(file.name)) return this.flash("Use an Excel file", "The training history must be an .xlsx file.");
    const had = (this.state.historyStats || {}).records || 0;
    if (had && !window.confirm("Replace the " + had + " training records already imported with the records in " + file.name + "?")) return;
    const fd = new FormData();
    fd.append("file", file);
    this.setState({busy: true, busyOp: "hist"});
    try {
      const res = await fetch("/api/history", {method: "POST", body: fd});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) return this.flash("Couldn't import the file", out.error || "Try again in a moment.");
      this.setState({histImport: out, histResults: null});
      await this.refreshQuiet();
    } catch {
      this.flash("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  /** L&D: looks up anyone's imported history by name or NESR ID (as they type). */
  searchHistory(q) {
    this.setState({histQ: q});
    clearTimeout(this._hq);
    if (q.trim().length < 2) return this.setState({histResults: null});
    this._hq = setTimeout(async () => {
      try {
        const res = await fetch("/api/history?q=" + encodeURIComponent(q.trim()));
        const out = await res.json().catch(() => ({}));
        if (res.ok && this.state.histQ === q) this.setState({histResults: out});
      } catch { /* keep the last results */ }
    }, 300);
  }

  setOutl(patch) { this.setState({outl: Object.assign({}, this.state.outl, patch)}); }

  pickOutlineFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(pdf|docx?|pptx)$/i.test(file.name)) return this.flash("Use a PDF, Word or PowerPoint file", "The outline must be a .pdf, .docx, .doc or .pptx file.");
    if (file.size > 4 * 1024 * 1024) return this.flash("File too large", "Use a file under 4 MB (save it as PDF to make it smaller), or add a link instead.");
    this.setOutl({file, fileName: file.name, removeFile: false, title: this.state.outl.title || file.name.replace(/\.[^.]+$/, "")});
  }

  async saveOutline() {
    const o = this.state.outl;
    if (!o || this.state.busy) return;
    if (!o.title.trim()) return this.flash("Name needed", "Enter the training name.");
    if (!o.link.trim() && !o.fileName) return this.flash("Add the outline", "Upload the outline or paste a link to it.");
    const fd = new FormData();
    if (o.id) fd.append("id", o.id);
    fd.append("title", o.title); fd.append("category", o.category); fd.append("link", o.link);
    if (o.file) fd.append("file", o.file);
    if (o.removeFile) fd.append("removeFile", "1");
    this.setState({busy: true, busyOp: "outl"});
    try {
      const res = await fetch("/api/outlines", {method: "POST", body: fd});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) return this.flash("Couldn't save the outline", out.error || "Try again in a moment.");
      this.setState({outl: null});
      await this.refreshQuiet();
    } catch {
      this.flash("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  async removeOutline(o) {
    if (this.state.busy || !window.confirm("Remove the outline for " + o.title + " from Resources?")) return;
    this.setState({busy: true, busyOp: "outl"});
    try {
      const res = await fetch("/api/outlines?id=" + encodeURIComponent(o.id), {method: "DELETE"});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) return this.flash("Couldn't remove the outline", out.error || "Try again in a moment.");
      await this.refreshQuiet();
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  setProf(patch) { this.setState({prof: Object.assign({}, this.state.prof, patch)}); }

  pickProfileFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(pdf|docx?|pptx)$/i.test(file.name)) return this.flash("Use a PDF, Word or PowerPoint file", "The profile document must be a .pdf, .docx, .doc or .pptx file.");
    if (file.size > 4 * 1024 * 1024) return this.flash("File too large", "Use a file under 4 MB (save it as PDF to make it smaller), or add a link instead.");
    this.setProf({file, fileName: file.name, removeFile: false});
  }

  async saveProfile() {
    const pr = this.state.prof;
    if (!pr || this.state.busy) return;
    if (!pr.name.trim()) return this.flash("Name needed", "Enter the instructor's name.");
    if (!pr.link.trim() && !pr.fileName) return this.flash("Add the profile", "Upload the profile document or paste a link to it.");
    const fd = new FormData();
    if (pr.id) fd.append("id", pr.id);
    fd.append("name", pr.name); fd.append("title", pr.title); fd.append("bio", pr.bio); fd.append("link", pr.link);
    (pr.categories || []).forEach(c => fd.append("categories", c));
    if (pr.file) fd.append("file", pr.file);
    if (pr.removeFile) fd.append("removeFile", "1");
    this.setState({busy: true, busyOp: "prof"});
    try {
      const res = await fetch("/api/instructors", {method: "POST", body: fd});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) return this.flash("Couldn't save the profile", out.error || "Try again in a moment.");
      this.setState({prof: null});
      await this.refreshQuiet();
    } catch {
      this.flash("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  async removeProfile(ip) {
    if (this.state.busy || !window.confirm("Remove " + ip.name + "'s profile from Resources?")) return;
    this.setState({busy: true, busyOp: "prof"});
    try {
      const res = await fetch("/api/instructors?id=" + encodeURIComponent(ip.id), {method: "DELETE"});
      const out = await res.json().catch(() => ({}));
      if (!res.ok) return this.flash("Couldn't remove the profile", out.error || "Try again in a moment.");
      await this.refreshQuiet();
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  /** Downloads a file (e.g. a PDF) from a GET endpoint. */
  async downloadFile(url, label, opts = {}) {
    if (this.state.busy) return;
    this.setState({busy: true, busyOp: opts.op || "download"});
    try {
      const res = await fetch(url, opts.body ? {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(opts.body)} : undefined);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        this.flash("Couldn't create the file", err.error || "Try again in a moment.");
        return;
      }
      const blob = await res.blob();
      const match = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = match ? match[1] : "download.pdf";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch {
      this.flash("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  /** Downloads the nameplate PDF from /api/nameplate. */
  async downloadPlates(body, label) {
    if (this.state.busy) return;
    this.setState({busy: true, busyOp: "plate"});
    try {
      const res = await fetch("/api/nameplate", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        this.flash("Couldn't create the PDF", err.error || "Try again in a moment.");
        return;
      }
      const blob = await res.blob();
      const match = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = match ? match[1] : "nameplates.pdf";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch {
      this.flash("Couldn't reach the server", "Check your connection and try again.");
    } finally {
      this.setState({busy: false, busyOp: null});
    }
  }

  renderVals() {
    const st = this.state;
    const scr = st.screen;
    const mk = (k, v, d) => ({k, v, d});
    const TODAY = todayIso();

    const meP = this.me();
    const isAdmin = st.isAdminUser;
    const canManage = st.canManage;
    const myReports = this.reportsOf(meP.key);

    const waitlistAll = st.requests.filter(r => r.state === "waitlist").length;
    const onMe = st.requests.filter(r => r.state === "pending" && (r.chain || [])[r.step] === meP.key).length;
    const mineOpen = st.requests.filter(r => r.who === meP.key && r.state === "pending").length;
    const badges = {approvals: onMe, queue: waitlistAll, dashboard: mineOpen};

    const navItem = ([k, label]) => {
      const on = scr === k || (k === "trainings" && scr === "session");
      return {
        isItem: true, isHeader: false,
        label, weight: on ? "bold" : "normal",
        bg: on ? "#F2F7F4" : "transparent", fg: on ? "#1F5E3A" : "#3E403E",
        edge: on ? "#2A7E4F" : "transparent",
        badge: badges[k] || 0,
        badgeBg: on ? "#2A7E4F" : "#E7EBE9", badgeFg: on ? "#FFFFFF" : "#58595B",
        // The calendar and Manage Trainings open on all statuses
        onClick: () => this.setState(Object.assign({screen: k, detailId: null}, k === "calendar" || k === "trainings" ? {fStatus: ""} : {}))
      };
    };
    const section = (label, items, first) =>
      [{isHeader: true, isItem: false, label, pad: first ? "0 16px 8px" : "18px 16px 8px"}].concat(items.map(navItem));
    const nav = section("Employee", [["calendar","Training Calendar"],["dashboard","My Dashboard"],["resources","Resources"]], true)
      .concat(canManage ? section("Manager", [["approvals","Team Requests"],["team","Team Training History"]]) : [])
      .concat(isAdmin ? section("L&D Team", [["adminDash","Dashboard"],["trainings","Manage Trainings"],["queue","Waitlist Queue"],["attendance","Attendance"],["history","Training History"],
        ["surveys","Feedback Surveys"],["certificates","Certificates"],["nametags","Name Tags"],["templates","Notifications"]]) : []);

    const s = {
      empDash: scr === "dashboard",
      cal: scr === "calendar",
      // Resources: everyone views it; L&D edits instructor profiles and training outlines from Manage Resources
      res: scr === "resources" || (isAdmin && scr === "resManage"),
      mgrApp: canManage && scr === "approvals",
      mgrTeam: canManage && scr === "team",
      aDash: isAdmin && scr === "adminDash",
      aTrain: isAdmin && scr === "trainings",
      aSession: isAdmin && scr === "session",
      aApp: isAdmin && scr === "queue",
      aAtt: isAdmin && scr === "attendance",
      aHist: isAdmin && scr === "history",
      aSurveys: isAdmin && scr === "surveys",
      aCerts: isAdmin && scr === "certificates",
      aPlates: isAdmin && scr === "nametags",
      aNotify: isAdmin && scr === "templates"
    };

    const list = this.filtered();
    const rows = list.map((t, i) => this.row(t, i));
    // Catalog: one box per category; a box opens to show its trainings. Picking a category in the filters opens just that one.
    const catGroups = CATEGORIES.concat([...new Set(list.map(t => t.category))].filter(c => !CATEGORIES.includes(c)))
      .map(c => ({c, items: rows.filter(r => r.category === c)})).filter(g => g.items.length)
      .map(g => {
        const open = st.fCat !== "All" || !!(st.catOpen || {})[g.c];
        return {name: g.c, count: g.items.length + (g.items.length === 1 ? " session" : " sessions"), open, rows: g.items,
          chevron: open ? "▾" : "▸", shadow: open ? "0 0 0 1px #2A7E4F" : "none",
          onToggle: () => st.fCat === "All" && this.setState(s2 => ({catOpen: Object.assign({}, s2.catOpen, {[g.c]: !(s2.catOpen || {})[g.c]})}))};
      });

    const viewTabs = [["table","Table"],["cards","Catalog"]].map(([k, label]) => ({
      label, bg: st.calView === k ? "#FFFFFF" : "transparent", fg: st.calView === k ? "#2A7E4F" : "#58595B",
      onClick: () => this.setState({calView: k})
    }));

    // Training subcategories offered for the chosen training category (taken from the sessions themselves)
    const subcatsFor = type => type === "All" ? CATEGORIES.concat([...new Set(st.trainings.map(t => t.category))].filter(c => !CATEGORIES.includes(c)))
      : [...new Set(st.trainings.filter(t => t.type === type).map(t => t.category))].sort((a, b) => CATEGORIES.indexOf(a) - CATEGORIES.indexOf(b) || a.localeCompare(b));
    const typeTabs = ["All"].concat(TYPES).map(k => ({
      label: k, bg: st.fType === k ? "#FFFFFF" : "transparent", fg: st.fType === k ? "#2A7E4F" : "#58595B",
      // A subcategory that doesn't belong to the new category is cleared
      onClick: () => this.setState({fType: k, fCat: st.fCat === "All" || subcatsFor(k).includes(st.fCat) ? st.fCat : "All"})
    }));
    const filters = [
      {label:"Training Subcategory", value: st.fCat, options:["All"].concat(subcatsFor(st.fType)), onChange: e => this.setState({fCat: e.target.value})},
      {label:"Location", value: st.fLoc, options:["All"].concat(LOCATIONS), onChange: e => this.setState({fLoc: e.target.value})},
      {label:"Status", value: st.fStatus ? statusLabel(st.fStatus) : "All", options:["All"].concat(TRAINING_STATUSES.map(x => x.label)),
        onChange: e => this.setState({fStatus: (TRAINING_STATUSES.find(x => x.label === e.target.value) || {value: ""}).value})}
    ];
    const statusFilter = {value: st.fStatus, options: [{value: "", label: "All statuses"}].concat(TRAINING_STATUSES),
      onChange: e => this.setState({fStatus: e.target.value})};

    const first = new Date(st.calYear, st.month, 1).getDay();
    const dim = new Date(st.calYear, st.month + 1, 0).getDate();
    const monthCells = [];
    for (let i = 0; i < first; i++) monthCells.push({day:"", items:[], bg:"#FAFBFA", numFg:"#C9CDCB"});
    for (let d = 1; d <= dim; d++) {
      const items = st.trainings.filter(t => this.yearOf(t.start) === st.calYear && this.monNum(t.start) === st.month && this.dayNum(t.start) === d).map(t => {
        return {label: t.code + " · " + t.title, bg: t.registrationOpen ? "#2A7E4F" : "#8A8F8C", onClick: () => this.openDetail(t.id)};
      });
      monthCells.push({day: String(d), items, bg:"#FFFFFF", numFg:"#1F1F1D"});
    }
    while (monthCells.length % 7 !== 0) monthCells.push({day:"", items:[], bg:"#FAFBFA", numFg:"#C9CDCB"});

    const decorate = r => {
      const t = this.t(r.tid) || {code:"—", title:"Removed session", location:"", start:"2026-01-01", end:"2026-01-01"};
      const person = this.P(r.who) || {name:"Unknown", title:"", dept:"", loc:"", nesrId:"—"};
      const form = r.form || {};
      const name = form.name || person.name;
      const chainPeople = (r.chain || []).map(k => this.P(k)).filter(Boolean);
      const cur = r.state === "pending" ? chainPeople[r.step] : null;
      const base = STATE_STYLE[r.state] || STATE_STYLE.pending;
      // Rejected by L&D: the last step is L&D's decision, not the manager's
      const outcome = r.byLd ? "L&D" : {enrolled: "Approved", completed: "Completed", waitlist: "Waitlisted"}[r.state] || "Confirmed";
      const stepDefs = [{label:"Submitted", note: r.submitted}]
        .concat(chainPeople.map(p => ({label: p.first + " (manager)", note: p.title})))
        .concat([{label: outcome, note: r.state === "waitlist" ? "Class full or registration closed" : "Registration approved"}]);
      const failIdx = r.state !== "rejected" ? -1 : r.byLd ? stepDefs.length - 1 : 1 + r.step;
      const prog = r.byLd ? (r.rejectedFrom === "pending" ? 1 : stepDefs.length - 1)
        : r.state === "rejected" || r.state === "pending" ? 1 + r.step : stepDefs.length;
      const steps = stepDefs.map((d, i) => {
        const failed = i === failIdx;
        const active = i < prog;
        const waitStep = r.state === "waitlist" && i === stepDefs.length - 1;
        return {
          label: d.label,
          note: failed ? "Rejected" : i === 0 ? r.submitted : waitStep ? d.note : active ? "Done" : (i === prog && r.state === "pending" ? "Pending" : ""),
          bar: failed ? "#8A2B2B" : waitStep ? "#1F4E79" : active ? "#2A7E4F" : "#E1E5E3",
          fg: failed ? "#8A2B2B" : waitStep ? "#1F4E79" : active ? "#1F5E3A" : "#A8ACAA"
        };
      });
      const approverP = chainPeople[chainPeople.length - 1];
      const nextIdx = r.step + 1;
      return {
        id: r.id, code: t.code, title: t.title, employee: name, initials: initialsOf(name),
        empMeta: "NESR ID " + (form.nesrId || person.nesrId) + " · " + person.title + " · " + (form.loc || person.loc),
        manager: cur ? cur.name + (cur.title ? " (" + cur.title + ")" : "") : chainPeople.length ? chainPeople[chainPeople.length - 1].name : "—",
        chainNote: chainPeople.map(p => p.first).join(" → ") || "—",
        approver: approverP ? approverP.name + (approverP.title ? " (" + approverP.title + ")" : "") : (form.mgr || "Added by the L&D team"),
        justification: r.justification,
        // Rejected by the L&D team (rather than the manager): the justification is labelled as theirs
        commentLabel: r.byLd ? "Justification from the L&D team" : "Reason given",
        rejectedNote: r.state === "rejected" ? "Rejected by " + ((this.P(r.rejectedBy) || {}).name || (r.byLd ? "the L&D team" : "the manager")) +
          (r.byLd ? " (L&D)" : " (manager)") + (r.rejectedAt ? " on " + r.rejectedAt : "") : "",
        meta: this.range(t) + " · " + t.location + " · submitted " + r.submitted,
        st: {label: base.label, bg: base.bg, fg: base.fg},
        open: !!(st.reqOpen || {})[r.id], chev: (st.reqOpen || {})[r.id] ? "\u25BC" : "\u25B6",
        onToggle: () => this.setState(s => ({reqOpen: Object.assign({}, s.reqOpen, {[r.id]: !(s.reqOpen || {})[r.id]})})),
        state: r.state, stage: r.state, steps,
        actionable: r.state === "pending" && (r.chain || [])[r.step] === meP.key,
        // Managers check past trainings before approving (Team Training History)
        histLabel: (() => { const n = this.historyOf(r.who).length; return n ? "Training history: " + n + " completed" : "No completed trainings on record"; })(),
        onHistory: () => this.setState({screen: "team", teamQ: name, teamOpen: Object.assign({}, st.teamOpen, {[r.who]: true})}),
        onApprove: () => this.act(() => actions.approveRequest(r.id), data => {
          const after = data.requests.find(x => x.id === r.id);
          if (after && after.state === "enrolled") return ["Approved — registered", name + " is registered for " + t.code + "."];
          if (after && after.state === "waitlist") return ["Approved — waitlisted", name + " is on the waitlist for " + t.code + " (class full or registration closed). L&D can register them."];
          return ["Approved", nextIdx < chainPeople.length ? name + " approved — routed to " + chainPeople[nextIdx].name + "." : name + " approved."];
        }),
        // Manager decline: opens a comment box; the reason is required and goes to the employee
        employeeFirst: (person.first || name.split(" ")[0]),
        comment: r.comment || "",
        rejecting: st.rejectFor === r.id,
        rejectText: st.rejectFor === r.id ? st.rejectText : "",
        rejectBorder: st.rejectFor === r.id && st.rejectError ? "#8A2B2B" : "#D1D3D4",
        rejectCta: st.busyOp === "action" && st.rejectFor === r.id ? "Rejecting…" : "Reject request",
        onRejectText: e => this.setState({rejectText: e.target.value, rejectError: false}),
        onCancelReject: () => this.setState({rejectFor: null, rejectText: "", rejectError: false}),
        onReject: () => this.setState({rejectFor: r.id, rejectText: "", rejectError: false}),
        onConfirmReject: () => {
          const reason = st.rejectText.trim();
          if (reason.length < 3) {
            this.setState({rejectError: true});
            return this.flash("Reason needed", "Please add a short reason so " + (person.first || name) + " knows why.");
          }
          this.act(() => actions.rejectRequest(r.id, reason), "Request rejected",
            name + "'s request for " + t.code + " was rejected. They'll be emailed with your reason.",
            {rejectFor: null, rejectText: "", rejectError: false});
        },
        onEnroll: () => {
          const full = t.enrolled >= t.seats;
          if (full && !window.confirm(t.code + " is full (" + t.enrolled + " of " + t.seats + " seats). Register " + name + " anyway?")) return;
          this.act(() => actions.enrollRequest(r.id), "Participant registered", name + " is registered for " + t.code + ".");
        },
        // L&D rejects: a justification is required (sent to the employee and their manager, kept for reporting)
        onDecline: () => this.openLdReject(r)
      };
    };

    const myRequests = st.requests.filter(r => r.who === meP.key).map(decorate);
    const nameHas = (q, ...names) => !q.trim() || names.some(n => String(n || "").toLowerCase().includes(q.trim().toLowerCase()));
    const allTeamRequests = st.requests.filter(r => (r.chain || []).indexOf(meP.key) >= 0).map(decorate)
      .sort((a, b) => (b.actionable ? 1 : 0) - (a.actionable ? 1 : 0));
    const teamRequests = allTeamRequests.filter(r => nameHas(st.approvalsQ, r.employee, (this.P(st.requests.find(x => x.id === r.id).who) || {}).name));

    // ---- Waitlist queue: waitlisted requests, plus everyone still registered for a cancelled session ----
    const queueAll = st.requests.map(r => {
      const t = this.t(r.tid);
      const kind = t ? waitlistKind(r.state, t.status, r.rejectedFrom, r.byLd) : null;
      return kind ? {r, t, kind} : null;
    }).filter(Boolean).sort((a, b) => a.t.start < b.t.start ? -1 : a.t.start > b.t.start ? 1 : 0);
    const nWait = queueAll.filter(x => x.kind === "waitlist").length, nRejected = queueAll.filter(x => x.kind === "rejected").length;
    const nCancelled = queueAll.length - nWait - nRejected;
    const queueRows = queueAll.filter(x => st.waitTab === "all" ? x.kind !== "rejected" : x.kind === st.waitTab).map((x, i) => {
      const d = decorate(x.r);
      const cancelled = x.kind === "cancelled", rejected = x.kind === "rejected";
      return Object.assign(d, {
        zebra: i % 2 ? "#FAFBFA" : "#FFFFFF", canEnroll: x.kind === "waitlist", isCancelled: cancelled, isRejected: rejected,
        canReject: cancelled, // people from a cancelled session can be rejected too (they then move to the Rejected pool)
        reason: cancelled ? "Was " + d.st.label.toLowerCase() : rejected ? d.rejectedNote : waitlistReason(x.kind, x.t),
        wst: cancelled ? {label: "Session cancelled", bg: "#F7DEDE", fg: "#8A2B2B"} : d.st,
        manager: d.manager === "—" && cancelled ? (x.r.state === "pending" ? "Was pending approval" : "Added by the L&D team") : d.manager
      });
    });
    const waitTabBtn = (k, label) => ({label, bg: st.waitTab === k ? "#FFFFFF" : "transparent", fg: st.waitTab === k ? "#2A7E4F" : "#58595B",
      onClick: () => this.setState({waitTab: k})});
    const waitlist = {
      tabs: [waitTabBtn("all", "All (" + (nWait + nCancelled) + ")"), waitTabBtn("waitlist", "Waitlisted (" + nWait + ")"), waitTabBtn("cancelled", "Cancelled sessions (" + nCancelled + ")"),
        waitTabBtn("rejected", "Rejected (" + nRejected + ")")],
      emptyText: st.waitTab === "cancelled" ? "No one is affected by a cancelled session."
        : st.waitTab === "rejected" ? "No one has been rejected from the waitlist or a cancelled session."
        : "No one is waitlisted. People land here when their manager approves but the class is full or registration has closed" + (st.waitTab === "all" ? ", or when their session is cancelled." : "."),
      exportLabel: "Export to Excel",
      onExport: () => this.downloadFile("/api/export/waitlist?kind=" + st.waitTab, "")
    };

    const upcoming = st.trainings.slice().sort((a, b) => a.start < b.start ? -1 : 1);

    const myForm = st.form || this.defaultForm();
    const detailT = st.detailId ? this.t(st.detailId) : null;
    let detail = null, formFields = [];
    if (detailT) {
      const already = st.requests.some(r => r.who === meP.key && r.tid === detailT.id);
      const canApply = !already && detailT.registrationOpen;
      const myChain = this.chainFor(meP.key).map(k => this.P(k));
      const chainNote = "Approval: " + (myChain.length
        ? myChain.map(p => p.first + (p.title ? " (" + p.title + ")" : "")).join(" → ")
        : myForm.mgr || "your line manager") + " — final approval";
      // (approval chain note above uses first names; the Approver field below shows the full name)
      // Already completed something with the same name? (imported history or the portal)
      const norm = x => String(x || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
      const tn = norm(detailT.title);
      const done = this.historyOf(meP.key).filter(h => { const hn = norm(h.title); return hn && tn && (hn === tn || (Math.min(hn.length, tn.length) >= 8 && (hn.includes(tn) || tn.includes(hn)))); });
      detail = {
        code: detailT.code, type: detailT.type, title: detailT.title, desc: detailT.desc, photo: this.photoFor(detailT),
        // "About this session" was replaced by the target audience
        audience: detailT.targetAudience || "Not specified",
        histWarn: done.length ? "You have already completed " + done.map(h => "“" + h.title + "”" + (h.year ? " (" + h.year + ")" : "")).join(" and ") + ". Make sure you need this course again before requesting it." : "",
        onHistory: () => this.setState({detailId: null, screen: "dashboard", histBoxClosed: false}),
        canApply,
        width: canApply ? "900px" : "600px",
        railBg: canApply ? "#FAFBFA" : "#FFFFFF",
        railBorder: canApply ? "1px solid #EAEEEC" : "0",
        ctaLabel: st.busyOp === "action" ? "Submitting…" : "Submit Request",
        chainNote,
        footNote: already ? "You have already applied for this training." :
          !detailT.registrationOpen ? "This session isn't taking registrations (" + statusLabel(detailT.status) + ")." : "All fields are required.",
        facts: [
          mk("Dates", this.range(detailT), "M7 3v3M17 3v3M4 9.5h16M5.5 6h13a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0118.5 20h-13A1.5 1.5 0 014 18.5v-11A1.5 1.5 0 015.5 6z"),
          mk("Duration", this.days(detailT) + " days", "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7.5V12l3 2"),
          mk("Location", detailT.location, "M12 21s7-5.686 7-11a7 7 0 10-14 0c0 5.314 7 11 7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z"),
          mk("Training subcategory", detailT.category, "M4 6.5h5l2 2h9v9.5a1 1 0 01-1 1H5a1 1 0 01-1-1z"),
          mk("Instructor", detailT.instructor || "TBC", "M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c0-3.3 3.4-5.5 7.5-5.5s7.5 2.2 7.5 5.5"),
          mk("Status", statusLabel(detailT.status), "M20 6.5L9.5 17 4.5 12")
        ].concat(detailT.provider ? [mk("Training provider", detailT.provider, "M4 20V9l8-5 8 5v11M9 20v-6h6v6")] : [])
         .concat(detailT.instructorLocation ? [mk("Instructor location", detailT.instructorLocation, "M12 21s7-5.686 7-11a7 7 0 10-14 0c0 5.314 7 11 7 11z")] : [])
      };
      const field = f => Object.assign({border:"#D9DDDB", fg:"#1F1F1D", bg:"#fff", readOnly:false, hint:"", choosePrompt:""}, f);
      const lockedMgr = myChain.length ? myChain[0] : null;
      const natMissing = st.formError && !myForm.nat;
      const reqText = (label, key, extra) => {
        const bad = st.formError && !String(myForm[key] || "").trim();
        return field(Object.assign({label: label + " *", isText: true, value: myForm[key], onChange: this.setForm(key),
          border: bad ? "#8A2B2B" : "#D9DDDB", hint: bad ? "Required" : ""}, extra));
      };
      formFields = [
        reqText("NESR ID", "nesrId", {placeholder: "e.g. 10428"}),
        reqText("Full name", "name", {placeholder: "Full name"}),
        field({label:"Work location *", isSelect:true, value: myForm.loc, options: withOption(LOCATIONS, myForm.loc), onChange: this.setForm("loc"),
          choosePrompt:"Select from dropdown", fg: myForm.loc ? "#1F1F1D" : "#8A8F8C",
          border: st.formError && !myForm.loc ? "#8A2B2B" : "#D9DDDB", hint: st.formError && !myForm.loc ? "Required" : ""}),
        field({label:"Department *", isSelect:true, value: myForm.dept, options: withOption(DEPTS, myForm.dept), onChange: this.setForm("dept"),
          choosePrompt:"Select from dropdown", fg: myForm.dept ? "#1F1F1D" : "#8A8F8C",
          border: st.formError && !myForm.dept ? "#8A2B2B" : "#D9DDDB", hint: st.formError && !myForm.dept ? "Required" : ""}),
        field({label:"Nationality (visa) *", isSelect:true, value: myForm.nat, options: NATIONALITIES, onChange: this.setForm("nat"),
          choosePrompt:"Select from dropdown", fg: myForm.nat ? "#1F1F1D" : "#8A8F8C",
          border: natMissing ? "#8A2B2B" : "#D9DDDB", hint: natMissing ? "Required" : ""}),
        lockedMgr
          ? field({label:"Approver *", isText:true, value: lockedMgr.name + (lockedMgr.title ? " (" + lockedMgr.title + ")" : ""), readOnly:true, bg:"#F2F4F3", fg:"#58595B", onChange: () => {},
              hint:"Your line manager, from your Microsoft profile. If it's wrong, ask HR to update it."})
          : reqText("Approver email", "mgr", {placeholder: "name@nesr.com",
              hint: st.formError && !String(myForm.mgr || "").trim() ? "Required" : "No manager is listed on your Microsoft profile. Enter who should approve."})
      ];
    }

    const ed = st.editor;
    const ef = f => Object.assign({inputType: "text", hint: "", isTextarea: false, rows: "7", border: "#D1D3D4", fg: "#1F1F1D", choosePrompt: ""}, f);
    const miss = v => st.editorError && !String(v ?? "").trim();
    // Required training field: label with *, red border when left empty after trying to save
    const rf = (f, v) => ef(Object.assign({}, f, {label: f.label + " *", border: miss(v) ? "#8A2B2B" : "#D1D3D4"},
      f.isSelect ? {choosePrompt: "Select from dropdown", fg: v ? "#1F1F1D" : "#8A8F8C"} : {}));
    const editorFields = !ed ? [] : ed.kind === "template" ? [
      {label:"Template name", isText:true, span:"1 / -1", value: ed.name, placeholder:"e.g. Joining Instructions", onChange: this.setEditor("name")},
      {label:"When it's used", isText:true, span:"1 / -1", value: ed.trigger, placeholder:"e.g. L&D confirms a seat", onChange: this.setEditor("trigger")},
      {label:"Subject", isText:true, span:"1 / -1", value: ed.subject, placeholder:"Email subject", onChange: this.setEditor("subject")},
      {label:"Message", isTextarea:true, span:"1 / -1", value: ed.body, placeholder:"Email text", onChange: this.setEditor("body"),
        hint: "Placeholders filled per person: " + PLACEHOLDERS.join(" ")}
    ].map(ef) : [
      rf({label:"Session code", isText:true, span:"auto", value: ed.code, placeholder:"TNT-04", onChange: this.setEditor("code")}, ed.code),
      rf({label:"Instructor", isText:true, span:"auto", value: ed.instructor, placeholder:"Lead instructor", onChange: this.setEditor("instructor")}, ed.instructor),
      rf({label:"Training title", isText:true, span:"1 / -1", value: ed.title, placeholder:"Session title", onChange: this.setEditor("title")}, ed.title),
      rf({label:"Training category", isSelect:true, span:"auto", value: ed.type, options: TYPES, onChange: this.setEditor("type")}, ed.type),
      rf({label:"Training subcategory", isSelect:true, span:"auto", value: ed.category, options: CATEGORIES, onChange: this.setEditor("category")}, ed.category),
      rf({label:"Start date", isText:true, inputType:"date", span:"auto", value: ed.start, onChange: this.setEditor("start")}, ed.start),
      rf({label:"End date", isText:true, inputType:"date", span:"auto", value: ed.end, onChange: this.setEditor("end")}, ed.end),
      rf({label:"Location", isSelect:true, span:"auto", value: ed.location, options: LOCATIONS, onChange: e => {
        const location = e.target.value;
        // Online Training is delivered online; keep L&D's own choice otherwise
        this.setState({editor: Object.assign({}, this.state.editor, {location}, location === "Online Training" ? {deliveryMethod: "Online"} : {})});
      }}, ed.location),
      rf({label:"Delivery method", isSelect:true, span:"auto", value: ed.deliveryMethod || "", options: DELIVERY_METHODS, onChange: this.setEditor("deliveryMethod")}, ed.deliveryMethod),
      rf({label:"Seat capacity", isText:true, inputType:"number", span:"auto", value: String(ed.seats ?? ""), placeholder:"e.g. 20", onChange: this.setEditor("seats")}, ed.seats),
      rf({label:"Status", isSelect:true, span:"auto", value: statusLabel(ed.status || "open"), options: TRAINING_STATUSES.map(x => x.label),
        onChange: e => this.setState({editor: Object.assign({}, this.state.editor, {status: (TRAINING_STATUSES.find(x => x.label === e.target.value) || TRAINING_STATUSES[0]).value})})}, ed.status),
      ef({label:"Target audience", isText:true, span:"auto", value: ed.targetAudience || "", placeholder:"e.g. Field supervisors", onChange: this.setEditor("targetAudience")}),
      ef({label:"Training provider", isText:true, span:"auto", value: ed.provider || "", placeholder:"e.g. NESR / external company", onChange: this.setEditor("provider")}),
      ef({label:"Instructor location", isText:true, span:"auto", value: ed.instructorLocation || "", placeholder:"e.g. Dubai, UAE", onChange: this.setEditor("instructorLocation")}),
      rf({label:"Description", isTextarea:true, rows:"3", span:"1 / -1", value: ed.desc, placeholder:"What participants will learn", onChange: this.setEditor("desc")}, ed.desc)
    ].concat(ed.id ? [
      rf({label:"Reason for change", isTextarea:true, rows:"2", span:"1 / -1", value: ed.reason || "", placeholder:"e.g. Venue changed to the Dubai training centre at the provider's request",
        onChange: this.setEditor("reason"), hint: "Saved in the session's change log with your name, the date and every field you changed."}, ed.reason)
    ] : []);

    const adminRows = list.map((t, i) => {
      const r = this.row(t, i);
      r.onClick = () => this.setState({screen:"session", sessionId: t.id, rosterTab: "registered"});
      r.onView = () => this.setState({screen:"session", sessionId: t.id, rosterTab: "registered"});
      r.onEdit = () => this.setState({editorError: false, editor: Object.assign({}, t, {heading:"Edit Training", cta:"Save Changes"})});
      // L&D sees seats here (employees don't)
      const left = Math.max(0, t.seats - t.enrolled);
      r.seatsLabel = t.enrolled + " / " + t.seats + (left ? " · " + left + " left" : " · full");
      r.seatFg = left ? "#1F5E3A" : "#8A2B2B";
      r.statusValue = t.status;
      r.onStatus = e => this.changeStatus(t, e.target.value);
      return r;
    });

    const openReqs = st.requests.filter(r => r.state === "pending");
    const slaColor = d => d >= 7 ? "#8A2B2B" : d >= 4 ? "#B07A00" : "#2A7E4F";

    const groups = {};
    openReqs.forEach(r => {
      const k = (r.chain || [])[r.step] || "none";
      const who = this.P(k) || {name:"Unknown approver", title:""};
      if (!groups[k]) groups[k] = {key:k, name: who.name, title: who.title, ages: []};
      groups[k].ages.push(this.ageDays(r));
    });
    const ageingRows = Object.keys(groups).map(k => {
      const g = groups[k];
      const oldest = Math.max.apply(null, g.ages);
      const avg = Math.round(g.ages.reduce((a, b) => a + b, 0) / g.ages.length);
      return {name: g.name, title: g.title, initials: initialsOf(g.name), count: String(g.ages.length),
        oldest: oldest + "d", avg: "avg " + avg + "d", oldestN: oldest,
        pct: String(Math.min(100, Math.round(oldest / 14 * 100))), color: slaColor(oldest),
        flag: oldest >= 7 ? "Overdue" : oldest >= 4 ? "Ageing" : "On track",
        flagBg: oldest >= 7 ? "#F7DEDE" : oldest >= 4 ? "#FDF2D9" : "#C5E0D2",
        flagFg: oldest >= 7 ? "#8A2B2B" : oldest >= 4 ? "#7A5400" : "#1F5E3A"};
    }).sort((a, b) => b.oldestN - a.oldestN);

    const stageAvg = keys => {
      const rs = st.requests.filter(r => keys.indexOf(r.state) >= 0);
      if (!rs.length) return {n:"0", avg:"—", pct:"0"};
      const a = Math.round(rs.reduce((x, r) => x + this.ageDays(r), 0) / rs.length);
      return {n: String(rs.length), avg: a + "d avg in system", pct: String(Math.min(100, Math.round(a / 14 * 100)))};
    };
    const timelineRows = [
      Object.assign({label:"Pending Approval", color:"#B07A00"}, stageAvg(["pending"])),
      Object.assign({label:"Approved", color:"#2A7E4F"}, stageAvg(["enrolled"])),
      Object.assign({label:"Waitlisted", color:"#58595B"}, stageAvg(["waitlist"])),
      Object.assign({label:"Rejected", color:"#8A2B2B"}, stageAvg(["rejected"]))
    ];

    // Sessions by the status L&D sets; click a tile to list those sessions in Manage Trainings
    const nStatus = v => st.trainings.filter(t => t.status === v).length;
    const tile = (label, value, note, color, onClick, hint) => ({label, value: String(value), note, color, onClick, hint: hint || "", cursor: onClick ? "pointer" : "default"});
    const showTrainings = status => () => this.setState({screen: "trainings", fStatus: status, q: "", fType: "All", fCat: "All", fLoc: "All"});
    const statusTiles = list => list.map(([v, label, note, color]) => tile(label, nStatus(v), note, color, showTrainings(v), "List " + label.toLowerCase() + " sessions"));
    // 1. Session status
    const sessionKpis = [tile("Total", st.trainings.length, "In the calendar", "#2A7E4F", showTrainings(""), "List all sessions")].concat(statusTiles([
      ["completed", "Completed", "Training completed", "#3E403E"],
      ["cancelled", "Cancelled", "Called off", "#8A2B2B"]
    ]));
    // 2. Registration status (whether a session is taking requests)
    const regKpis = statusTiles([
      ["open", "Registration Open", "Taking requests", "#2A7E4F"],
      ["registration_closed", "Registration Closed", "Not taking requests", "#58595B"]
    ]);
    // 3. Approval status of everyone who registered
    const nReq = (...k) => st.requests.filter(r => k.indexOf(r.state) >= 0).length;
    const approvalKpis = [
      tile("Total Registrations", st.requests.length, "All requests received", "#2A7E4F"),
      tile("Pending Approval", nReq("pending"), "With managers", "#8A6100"),
      tile("Approved", nReq("enrolled", "completed"), "Registration approved", "#2A7E4F"),
      tile("Rejected", nReq("rejected"), "Not approved", "#8A2B2B"),
      tile("Waitlisted", nReq("waitlist"), "Approved, no seat", "#1F4E79", () => this.setState({screen: "queue", waitTab: "waitlist"}), "Open the Waitlist Queue")
    ];

    const fillRows = upcoming.filter(t => t.end >= TODAY).slice(0, 6).map(t => {
      const pct = Math.round(t.enrolled / Math.max(1, t.seats) * 100);
      return {title: t.code + " · " + t.title, seatsLabel: t.enrolled + "/" + t.seats, pct,
        color: pct >= 100 ? "#58595B" : pct >= 80 ? "#6AAF8E" : "#2A7E4F"};
    });

    const catTotals = {};
    st.trainings.forEach(t => { catTotals[t.category] = (catTotals[t.category] || 0) + t.enrolled; });
    const catMax = Math.max.apply(null, [1].concat(Object.keys(catTotals).map(k => catTotals[k])));
    const catRows = Object.keys(catTotals).sort((a, b) => catTotals[b] - catTotals[a]).map((k, i) => ({
      label: k, n: catTotals[k], pct: Math.round(catTotals[k] / catMax * 100),
      color: ["#2A7E4F","#3C8E60","#4E9E72","#6AAF8E","#8CC3A8","#A9D3BF","#C5E0D2","#D6E9DF","#E3F0E9"][i] || "#C5E0D2"
    }));

    const attendee = (t, pk) => {
      const p = this.P(pk) || {name:"Unknown", nesrId:"—", title:"", dept:""};
      const key = t.id + ":" + pk;
      const mark = st.attended[key]; // true = attended, "partial" = partially attended, false = no show, undefined = not marked yet
      return {
        name: p.name, initials: initialsOf(p.name),
        meta: [p.nesrId && p.nesrId !== "—" ? "NESR ID " + p.nesrId : "", p.title, p.dept].filter(Boolean).join(" · "),
        label: mark === true ? "Attended" : mark === "partial" ? "Partially attended" : mark === false ? "No show" : "Not marked",
        // Three explicit buttons; the selected one is filled in
        attBg: mark === true ? "#2A7E4F" : "#FFFFFF", attFg: mark === true ? "#FFFFFF" : "#58595B",
        partBg: mark === "partial" ? "#B07A00" : "#FFFFFF", partFg: mark === "partial" ? "#FFFFFF" : "#58595B",
        noBg: mark === false ? "#8A2B2B" : "#FFFFFF", noFg: mark === false ? "#FFFFFF" : "#58595B",
        onAttended: () => { if (mark !== true) this.markOverall(t, pk, true); },
        onPartial: () => { if (mark !== "partial") this.markOverall(t, pk, "partial"); },
        onNoShow: () => { if (mark !== false) this.markOverall(t, pk, false); }
      };
    };

    // Sessions running now, delivered, or starting within 30 days (so the sheet can be printed in advance)
    const soon = new Date(isoMs(TODAY) + 30 * 86400000).toISOString().slice(0, 10);
    const attSessions = st.trainings.filter(t => t.start <= soon && t.status !== "cancelled")
      .sort((a, b) => Math.abs(isoMs(a.start) - isoMs(TODAY)) - Math.abs(isoMs(b.start) - isoMs(TODAY)));
    const sheetUrl = (t, template) => "/api/attendance-sheet?id=" + encodeURIComponent(t.id) + "&template=" + template;
    const sheetLabel = v => (SHEET_TEMPLATES.find(x => x.value === v) || SHEET_TEMPLATES[0]).label;
    const attendanceSessions = attSessions.map(t => {
      const tDays = trainingDays(t.start, t.end);
      const booked = st.requests.filter(r => r.tid === t.id && (r.state === "enrolled" || r.state === "completed")).map(r => r.who);
      const people = booked.map(pk => {
        const a = attendee(t, pk);
        const marks = st.days[t.id + ":" + pk] || {};
        const name = (this.P(pk) || {}).name || "";
        a.days = tDays.map((d, i) => {
          const v = marks[d]; // true present, false absent, undefined not marked
          const next = v === undefined ? true : v === true ? false : null;
          return {
            label: v === true ? "✓ Present" : v === false ? "✗ Absent" : "–",
            title: "Day " + (i + 1) + " · " + weekdayDate(d) + " — " + (v === true ? "present" : v === false ? "absent" : "not marked") + " (click to change)",
            bg: v === true ? "#C5E0D2" : v === false ? "#F7DEDE" : "#FFFFFF",
            fg: v === true ? "#1F5E3A" : v === false ? "#8A2B2B" : "#8A8F8C",
            border: v === true ? "#2A7E4F" : v === false ? "#E3B5B5" : "#D1D3D4",
            onClick: () => this.markDay(t, pk, d, next)
          };
        });
        return a;
      });
      const n = people.filter(p => p.label === "Attended").length;
      const running = t.start <= TODAY && t.end >= TODAY, past = t.end < TODAY;
      return {code: t.code, title: t.title, meta: this.range(t) + " · " + t.location,
        when: running ? "Running now" : past ? "Completed" : "Upcoming",
        whenBg: running ? "#C5E0D2" : past ? "#EEF1EF" : "#E3EEFA", whenFg: running ? "#1F5E3A" : past ? "#58595B" : "#1F4E79",
        completionLabel: n + " of " + people.length + " attended", people,
        // One column per training day, then the overall result
        cols: "minmax(210px,1fr) repeat(" + tDays.length + ",92px) 250px", minW: (210 + 92 * tDays.length + 250 + 32) + "px",
        dayHeads: tDays.map((d, i) => ({label: "Day " + (i + 1), date: fmtDate(d).replace(/ \d{4}$/, "")})),
        sheetLabel: "Attendance sheet (" + sheetLabel(st.sheet.template) + ")",
        onSheet: () => this.downloadFile(sheetUrl(t, st.sheet.template), "Attendance sheet for " + t.code + " (" + sheetLabel(st.sheet.template) + " template) downloaded. Print it for the instructor."),
        onRecord: () => this.downloadFile("/api/export/attendance?id=" + encodeURIComponent(t.id), "Attendance record for " + t.code + " downloaded.")};
    }).filter(a => a.people.length > 0);

    // ---- Attendance sheet generator (Word, from L&D's templates) ----
    const sh = st.sheet;
    const setSheet = patch => this.setState({sheet: Object.assign({}, sh, patch)});
    const shT = sh.trainingId ? this.t(sh.trainingId) : null;
    const shN = shT ? st.requests.filter(r => r.tid === shT.id && ENROLLED_STATES.includes(r.state)).length : 0;
    const sheet = {
      selects: [
        {label: "Training", span: "1 / -1", value: sh.trainingId,
          options: [{value: "", label: "Select a training"}].concat(upcoming.map(t => ({value: t.id, label: t.code + " · " + t.title + " (" + this.range(t) + ")"}))),
          onChange: e => setSheet({trainingId: e.target.value})},
        {label: "Template", span: "1 / -1", value: sh.template, options: SHEET_TEMPLATES, onChange: e => setSheet({template: e.target.value})}
      ],
      summary: !shT ? "Select a training to start." : shN + (shN === 1 ? " registered participant" : " registered participants") + " · "
        + trainingDays(shT.start, shT.end).length + " day columns · Word, A4 landscape. One row per participant plus " + (shN ? "3 blank rows" : "10 blank rows") + " for walk-ins.",
      buttonBg: shT ? "#2A7E4F" : "#A8ACAA", buttonCursor: shT ? "pointer" : "not-allowed",
      onSubmit: () => {
        if (!shT) return this.flash("Select a training", "Choose the training to print an attendance sheet for.");
        this.downloadFile(sheetUrl(shT, sh.template), "Attendance sheet for " + shT.code + " (" + sheetLabel(sh.template) + " template) downloaded.");
      }
    };

    // ---- Feedback surveys: emailed the day after a training ends, reminders until answered ----
    const dayAfter = iso => new Date(isoMs(iso) + 86400000).toISOString().slice(0, 10);
    const surveySessions = st.trainings.filter(t => t.start <= TODAY && t.status !== "cancelled")
      .sort((a, b) => a.end < b.end ? 1 : -1)
      .map(t => {
        const reqs = st.requests.filter(r => r.tid === t.id && ENROLLED_STATES.includes(r.state));
        let answered = 0, eligible = 0, unsent = 0, waiting = 0;
        const rows = reqs.map(r => {
          const p = this.P(r.who) || {name: "Unknown"};
          const ans = st.surveyAnswered[t.id + ":" + r.who];
          const noShow = st.attended[t.id + ":" + r.who] === false;
          const skip = !ans && (p.external || noShow);
          if (!skip) eligible++;
          if (ans) answered++;
          else if (!skip && !r.surveySent) unsent++;
          else if (!skip) waiting++;
          const reminders = r.surveyReminders ? " · " + r.surveyReminders + (r.surveyReminders === 1 ? " reminder" : " reminders") : "";
          const [label, bg, fg] = ans ? ["Answered " + ans, "#C5E0D2", "#1F5E3A"]
            : p.external ? ["External · not emailed", "#EEF1EF", "#58595B"]
            : noShow ? ["No show · not sent", "#EEF1EF", "#58595B"]
            : r.surveySent ? ["Sent " + r.surveySent + reminders, "#FDF2D9", "#8A6100"]
            : ["Not sent yet", "#FFFFFF", "#8A8F8C"];
          return {name: p.name, initials: initialsOf(p.name), meta: p.external ? p.org || "External" : [p.title, p.dept].filter(Boolean).join(" · "), label, bg, fg};
        }).sort((a, b) => a.name < b.name ? -1 : 1);
        const open = !!st.surveyOpen[t.id];
        const ended = t.end < TODAY;
        const pct = eligible ? Math.round(answered / eligible * 100) : 0;
        return {
          code: t.code, title: t.title, meta: this.range(t) + " · " + t.location, rows,
          answeredLabel: answered + " of " + eligible + " answered", pct: String(pct), pctLabel: pct + "%",
          autoNote: ended ? "Survey emailed automatically the day after the training ended; reminders every few days until answered."
            : "Will be emailed automatically on " + fmtDate(dayAfter(t.end)) + ". You can send it now.",
          open, chev: open ? "▼" : "▶", toggleLabel: open ? "Hide participants" : "Show participants (" + rows.length + ")",
          onToggle: () => this.setState(s2 => ({surveyOpen: Object.assign({}, s2.surveyOpen, {[t.id]: !s2.surveyOpen[t.id]})})),
          sendLabel: "Send survey link" + (unsent ? " (" + unsent + ")" : ""), sendFg: unsent ? "#FFFFFF" : "#A8ACAA", sendBg: unsent ? "#2A7E4F" : "#EEF1EF",
          remindLabel: "Send reminder" + (waiting ? " (" + waiting + ")" : ""), remindFg: waiting ? "#2A7E4F" : "#A8ACAA",
          // Reminders only go to people who were sent the link and haven't answered: explain an unavailable button
          remindNote: waiting ? "" : unsent ? "Reminders are available once the survey link has been sent. Use Send survey link first."
            : eligible && answered >= eligible ? "Everyone has answered, so there is no one to remind."
            : "No one is waiting to answer (no shows and external participants aren't emailed).",
          onSend: () => {
            if (!unsent) return this.flash("Nothing to send", "Everyone has been sent the survey, or has already answered.");
            if (!window.confirm("Email the feedback survey link to " + unsent + (unsent === 1 ? " person" : " people") + " for " + t.code + "?")) return;
            this.act(() => actions.sendSurvey(t.id, "send"), "Survey sent", "The survey link was emailed to " + unsent + (unsent === 1 ? " person" : " people") + ".");
          },
          onRemind: () => {
            if (!waiting) return this.flash("No one to remind", unsent ? "The survey link hasn't been sent yet. Use Send survey link first." : "No one who was sent the survey is still waiting to answer.");
            if (!window.confirm("Send a survey reminder to " + waiting + (waiting === 1 ? " person" : " people") + " for " + t.code + "?")) return;
            this.act(() => actions.sendSurvey(t.id, "remind"), "Reminder sent", "A reminder was emailed to " + waiting + (waiting === 1 ? " person" : " people") + ".");
          },
          onResults: () => this.downloadFile("/api/export/survey?id=" + encodeURIComponent(t.id), "Survey results for " + t.code + " downloaded.")
        };
      }).filter(x => x.rows.length > 0);

    const ar = st.attRep;
    const setAr = patch => this.setState({attRep: Object.assign({}, ar, patch)});
    const years = [...new Set(st.trainings.map(t => t.start.slice(0, 4)).concat([ar.year]))].sort();
    const attReport = {
      selects: [
        {label: "Year", value: ar.year, options: years.map(y => ({value: y, label: y})), onChange: e => setAr({year: e.target.value})},
        {label: "Month", value: ar.month, options: [{value: "", label: "All months"}].concat(MONTHS.map((x, i) => ({value: String(i + 1), label: x}))), onChange: e => setAr({month: e.target.value, quarter: ""})},
        {label: "Quarter", value: ar.quarter, options: [{value: "", label: ar.month ? "—" : "Whole year"}, {value: "Q1", label: "Q1"}, {value: "Q2", label: "Q2"}, {value: "Q3", label: "Q3"}, {value: "Q4", label: "Q4"}], onChange: e => setAr({quarter: e.target.value, month: ""})},
        {label: "Training Category", value: ar.type, options: [{value: "", label: "All categories"}].concat(TYPES.map(x => ({value: x, label: x}))), onChange: e => setAr({type: e.target.value})}
      ],
      onExport: () => this.downloadFile("/api/export/attendance?year=" + ar.year + "&month=" + ar.month + "&quarter=" + ar.quarter + "&type=" + encodeURIComponent(ar.type), ""),
      onSurveys: () => this.downloadFile("/api/export/survey", "Survey results for all trainings downloaded.")
    };

    const templates = (st.templateRows || []).map(t => {
      const off = st.templatesOff[t.id];
      return Object.assign({}, t, {
        state: off ? "Paused" : "Active", stBg: off ? "#EEF1EF" : "#C5E0D2", stFg: off ? "#58595B" : "#1F5E3A",
        toggleLabel: off ? "Activate" : "Pause",
        onEdit: () => this.setState({editor: Object.assign({}, t, {kind: "template", heading: "Edit Template", cta: "Save Template"})}),
        onToggle: () => this.act(() => actions.setTemplateActive(t.id, !!off), off ? "Template activated" : "Template paused", t.name)
      });
    });

    // Direct reports, plus anyone whose request this manager approves
    const teamPeople = myReports.concat(allTeamRequests.map(r => st.requests.find(x => x.id === r.id).who)
      .filter((k, i, a) => k !== meP.key && myReports.indexOf(k) < 0 && a.indexOf(k) === i && this.P(k)));
    const teamStats = teamPeople.filter(k => nameHas(st.teamQ, (this.P(k) || {}).name)).map(k => {
      const p = this.P(k);
      const items = this.historyOf(k);
      const open = !!st.teamOpen[k];
      const latest = items.find(x => x.year);
      return {
        name: p.name, role: [p.title, (p.loc || "").split(",")[0], myReports.indexOf(k) < 0 ? "awaiting your approval" : ""].filter(Boolean).join(" · "), initials: initialsOf(p.name),
        label: items.length + " completed", sub: latest ? "Latest " + latest.year : items.length ? "" : "Nothing on record",
        open, chevron: open ? "▾" : "▸", rowBg: open ? "#F7F9F8" : "#FFFFFF",
        onToggle: () => this.setState({teamOpen: Object.assign({}, st.teamOpen, {[k]: !open})}),
        noTrainings: items.length === 0,
        trainings: items
      };
    });

    const myHist = this.historyOf(meP.key);
    const myHistory = {count: myHist.length + (myHist.length === 1 ? " training" : " trainings"), rows: myHist, empty: myHist.length === 0,
      open: !st.histBoxClosed, label: st.histBoxClosed ? "Show" : "Hide", onToggle: () => this.setState(s => ({histBoxClosed: !s.histBoxClosed}))};

    // ---- Dashboard cards: click to list the trainings behind each number ----
    // Every request counts in exactly one card (removed sessions too), so the cards add up to the total
    const mine = myRequests.slice().sort((a, b) => {
      const ta = this.t(st.requests.find(x => x.id === a.id).tid), tb = this.t(st.requests.find(x => x.id === b.id).tid);
      return (ta ? ta.start : "9") < (tb ? tb.start : "9") ? -1 : 1;
    });
    const cardGroups = {
      enrolled: mine.filter(x => x.state === "enrolled"),
      pending: mine.filter(x => x.state === "pending"),
      waitlist: mine.filter(x => x.state === "waitlist"),
      completed: mine.filter(x => x.state === "completed"),
      rejected: mine.filter(x => x.state === "rejected")
    };
    const card = (key, label, value, note) => {
      const on = st.dashCard === key;
      return {label, value: String(value), note, bg: on ? "#F2F7F4" : "#FFFFFF", ring: on ? "0 0 0 1px #2A7E4F" : "none",
        onClick: () => this.setState({dashCard: on ? null : key, reqBoxClosed: false})};
    };
    const empKpis = [
      card("enrolled", "Approved", cardGroups.enrolled.length, "Registration Approved"),
      card("pending", "Pending Approval", cardGroups.pending.length, "With your manager"),
      card("waitlist", "Waitlisted", cardGroups.waitlist.length, "Approved, waiting for a seat"),
      card("completed", "Completed", cardGroups.completed.length, "Attended sessions"),
      card("rejected", "Rejected", cardGroups.rejected.length, "Not approved")
    ];
    const LISTS = {
      enrolled: ["Registered trainings", "You're not registered for any training yet."],
      pending: ["Requests pending approval", "Nothing is waiting for approval."],
      waitlist: ["Waitlisted requests", "You're not on any waitlist. If your manager approves a request when the class is full or registration has closed, it appears here until L&D can register you."],
      rejected: ["Rejected requests", "None of your requests were rejected."],
      completed: ["Completed trainings", "No completed trainings yet. A training counts as completed once L&D marks you as attended."]
    };
    const dashList = st.dashCard ? {
      title: LISTS[st.dashCard][0] + " (" + cardGroups[st.dashCard].length + ")",
      empty: cardGroups[st.dashCard].length === 0, emptyText: LISTS[st.dashCard][1],
      onClose: () => this.setState({dashCard: null}),
      rows: cardGroups[st.dashCard].map(d => ({
        title: d.code + " · " + d.title, meta: d.meta,
        status: d.st.label, stBg: d.st.bg, stFg: d.st.fg
      }))
    } : null;

    // ---- Training History (L&D): import the consolidated workbook, look anyone up ----
    const hs = st.historyStats || {records: 0};
    const hi = st.histImport;
    const hr = st.histResults;
    const hist = {
      statsText: hs.records ? hs.records + " completed trainings for " + hs.people + " employees" + (hs.first ? " · " + (hs.first === hs.last ? hs.first : hs.first + "–" + hs.last) : "") + " · imported " + hs.at
        : "Nothing imported yet.",
      importLabel: st.busyOp === "hist" ? "Importing…" : hs.records ? "Replace with a new file" : "Import Excel file",
      onImport: e => this.importHistory(e),
      lastImport: hi ? "Read the \"" + hi.sheet + "\" sheet of " + hi.file + ": " + hi.records + " trainings for " + hi.people + " employees." +
        (hi.duplicates ? " " + hi.duplicates + " repeated rows were skipped." : "") +
        (hi.noYear ? " " + hi.noYear + " have no year in the title." : "") +
        (hi.noId ? " " + hi.noId + " have no employee ID and are matched by name." : "") : "",
      q: st.histQ, onQ: e => this.searchHistory(e.target.value),
      noMatch: !!hr && hr.people.length === 0,
      more: !!hr && hr.more,
      people: (hr ? hr.people : []).map(p => ({
        name: p.name, meta: (p.nesrId ? "NESR ID " + p.nesrId + " · " : "No employee ID · ") + p.trainings.length + " completed",
        trainings: p.trainings.map(x => ({title: x.title, year: x.year ? String(x.year) : "Year not recorded"}))
      }))
    };

    // ---- Send Training Email ----
    const m = st.mail;
    const mailInfo = st.mailInfo || {from: "", configured: false};
    const trainingOptions = [{value: "", label: "Select a training"}].concat(upcoming.map(t => ({value: t.id, label: t.code + " · " + t.title + " (" + this.range(t) + ")"})));
    // "Choose people": anyone linked to the training (applied, approved, waitlisted, rejected, attended)
    const mailPeople = m.trainingId ? [...new Set(st.requests.filter(r => r.tid === m.trainingId).map(r => r.who))]
      .map(k => this.P(k)).filter(p => p && !p.external).sort((a, b) => a.name < b.name ? -1 : 1) : [];
    const mailPicked = mailPeople.filter(p => (m.picked || {})[p.key]).map(p => p.key);
    const custom = m.audience === "custom";
    const mailCount = !m.trainingId ? 0 : custom ? mailPicked.length : audienceIds(m.audience, m.trainingId, st.requests, st.attended).length;
    const audienceLabel = custom ? "chosen" : (AUDIENCES.find(a => a.value === m.audience) || AUDIENCES[0]).label.toLowerCase();
    const canSend = mailInfo.configured && mailCount > 0 && m.subject.trim() && m.body.trim();
    const mailBusy = st.busyOp === "mail";
    const sender = mailInfo.from || "the Outlook account connected in n8n";
    const mail = {
      selects: [
        {label: "Training", span: "1 / -1", value: m.trainingId, options: trainingOptions, onChange: e => this.setMail({trainingId: e.target.value, picked: {}})},
        {label: "Send to", span: "auto", value: m.audience, options: AUDIENCES.concat([{value: "custom", label: "Choose people…"}]), onChange: e => this.setMail({audience: e.target.value})},
        {label: "Start from template", span: "auto", value: m.templateId,
          options: [{value: "", label: "Blank"}].concat((st.templateRows || []).map(t => ({value: t.id, label: t.name}))),
          onChange: e => {
            const tpl = (st.templateRows || []).find(t => t.id === e.target.value);
            // Blank starts an empty message (it no longer keeps the last template's text)
            this.setMail(tpl ? {templateId: tpl.id, subject: tpl.subject, body: tpl.body} : {templateId: "", subject: "", body: ""});
          }}
      ],
      showPick: !!m.trainingId && custom, noPeople: mailPeople.length === 0,
      people: mailPeople.map(p => {
        const r = st.requests.find(x => x.tid === m.trainingId && x.who === p.key);
        return {name: p.name, note: r ? (STATE_STYLE[r.state] || STATE_STYLE.pending).label : "", checked: !!(m.picked || {})[p.key],
          onToggle: () => this.setMail({picked: Object.assign({}, m.picked, {[p.key]: !(m.picked || {})[p.key]})})};
      }),
      recipientLabel: !m.trainingId ? "Select a training to see how many people will receive this email."
        : custom && !mailCount ? "Tick the people who should receive this email."
        : mailCount && custom ? mailCount + (mailCount === 1 ? " chosen person" : " chosen people") + " will receive this email."
        : mailCount ? mailCount + (mailCount === 1 ? " person" : " people") + " (" + audienceLabel + ") will receive this email."
        : "No one in this group for this training yet.",
      recipientBg: mailCount ? "#F2F7F4" : "#F7F9F8", recipientBorder: mailCount ? "#D9E7E0" : "#EAEEEC", recipientFg: mailCount ? "#1F5E3A" : "#8A8F8C",
      subject: m.subject, body: m.body,
      onSubject: e => this.setMail({subject: e.target.value}), onBody: e => this.setMail({body: e.target.value}),
      placeholders: PLACEHOLDERS.join(" "),
      fromLabel: !mailInfo.configured ? "Sending isn't set up yet (needs LD_N8N_EMAIL_WEBHOOK_URL in Vercel)."
        : "From: " + sender + (mailInfo.testRecipient ? "  ·  TEST MODE: every email goes to " + mailInfo.testRecipient : ""),
      buttonLabel: mailBusy ? "Sending…" : mailCount ? "Send to " + mailCount : "Send",
      buttonBg: canSend && !mailBusy ? "#2A7E4F" : "#A8ACAA", buttonCursor: canSend && !mailBusy ? "pointer" : "not-allowed",
      onSubmit: () => {
        if (st.busy) return;
        if (!canSend) {
          if (!mailInfo.configured) return this.flash("Email not set up", "Ask whoever manages Vercel to set LD_N8N_EMAIL_WEBHOOK_URL.");
          if (!m.trainingId || !mailCount) return this.flash("No recipients", custom ? "Tick the people who should receive this email." : "Choose a training and a group that has people in it.");
          return this.flash("Message incomplete", "Write a subject and a message first.");
        }
        const question = mailInfo.testRecipient
          ? "TEST MODE: send " + mailCount + (mailCount === 1 ? " email" : " emails") + " to " + mailInfo.testRecipient + " (instead of the real recipients)?"
          : "Send this email to " + mailCount + (mailCount === 1 ? " person" : " people") + "?";
        if (!window.confirm(question)) return;
        this.act(() => actions.sendTrainingEmail({trainingId: m.trainingId, audience: m.audience, subject: m.subject, body: m.body, templateId: m.templateId, ids: custom ? mailPicked : undefined}),
          "Email sent", mailCount + (mailCount === 1 ? " email" : " emails") + " handed to n8n to send from " + sender +
          (mailInfo.testRecipient ? " — test mode, all delivered to " + mailInfo.testRecipient + "." : "."), null, "mail");
      }
    };

    // ---- Nameplate Generator ----
    const pl = st.plate;
    const pt = pl.trainingId ? this.t(pl.trainingId) : null;
    const ptReqs = pt ? st.requests.filter(r => r.tid === pt.id && ENROLLED_STATES.includes(r.state)) : [];
    const nAttended = pt ? audienceIds("participants", pt.id, st.requests, st.attended).length : 0;
    const nEnrolled = pt ? audienceIds("enrolled", pt.id, st.requests, st.attended).length : 0;
    const whoOptions = [
      {value: "enrolled", label: "All registered — " + nEnrolled},
      {value: "participants", label: "All who attended — " + nAttended},
      {value: "selected", label: "Choose people…"},
      {value: "typed", label: "Type names (e.g. external participants)…"}
    ];
    const platePeople = ptReqs.map(r => this.P(r.who)).filter(Boolean).sort((a, b) => a.name < b.name ? -1 : 1);
    const pickedIds = platePeople.filter(p => pl.picked[p.key]).map(p => p.key);
    const typedList = pl.typedNames.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    // A session's instructor field may name several people ("A, B" / "A & B" / "A and B")
    const instructorsOf = t => {
      const names = t && t.instructor ? t.instructor.split(/\s*(?:,|;|&|\/|\band\b)\s*/i).map(x => x.trim()).filter(Boolean) : [];
      return (names.length ? names : [""]).map(name => ({name, role: "Instructor"}));
    };
    const plateInstructors = pl.instructors.filter(x => x.name.trim());
    const plateCount = (!pt ? 0 : pl.who === "participants" ? nAttended : pl.who === "enrolled" ? nEnrolled
      : pl.who === "selected" ? pickedIds.length : typedList.length) + (pt && pl.withInstructor ? plateInstructors.length : 0);
    const pFrom = pl.from || (pt ? pt.start : ""), pTo = pl.to || (pt ? pt.end : "");
    const setInstructor = (i, patch) => this.setPlate({instructors: pl.instructors.map((x, j) => j === i ? Object.assign({}, x, patch) : x)});
    const plateDate = pFrom ? dateRange(pFrom, pTo && pTo >= pFrom ? pTo : pFrom) : "";
    const canPlate = !!pt && plateCount > 0;
    const plateBusy = st.busyOp === "plate";
    const plate = {
      selects: [
        {label: "Training", span: "1 / -1", value: pl.trainingId, options: trainingOptions, onChange: e => {
          const nt = this.t(e.target.value);
          this.setPlate({trainingId: e.target.value, from: "", to: "", picked: {}, instructors: instructorsOf(nt)});
        }},
        {label: "Template", span: "auto", value: pl.brand, options: [{value: "nesr", label: "NESR"}, {value: "cpven", label: "External"}], onChange: e => this.setPlate({brand: e.target.value})},
        {label: "Nameplates for", span: "auto", value: pl.who, options: whoOptions, onChange: e => this.setPlate({who: e.target.value})}
      ],
      showPick: !!pt && pl.who === "selected", noPeople: platePeople.length === 0,
      people: platePeople.map(p => ({name: p.name, note: p.external ? p.org || "External" : p.dept,
        checked: !!pl.picked[p.key], onToggle: () => this.setPlate({picked: Object.assign({}, pl.picked, {[p.key]: !pl.picked[p.key]})})})),
      showTyped: pl.who === "typed", typedNames: pl.typedNames, onTypedNames: e => this.setPlate({typedNames: e.target.value}),
      withInstructor: pl.withInstructor,
      onWithInstructor: () => this.setPlate(Object.assign({withInstructor: !pl.withInstructor},
        !pl.withInstructor && !plateInstructors.length && pt ? {instructors: instructorsOf(pt)} : {})),
      instructors: pl.instructors.map((x, i) => ({
        name: x.name, role: x.role, canRemove: pl.instructors.length > 1,
        onName: e => setInstructor(i, {name: e.target.value}), onRole: e => setInstructor(i, {role: e.target.value}),
        onRemove: () => this.setPlate({instructors: pl.instructors.filter((_, j) => j !== i)})
      })),
      onAddInstructor: () => this.setPlate({instructors: pl.instructors.concat({name: "", role: "Instructor"})}),
      from: pFrom, to: pTo, onFrom: e => this.setPlate({from: e.target.value}), onTo: e => this.setPlate({to: e.target.value}),
      summary: !pt ? "Select a training to start." : plateCount ? plateCount + (plateCount === 1 ? " nameplate" : " nameplates") + " · one A4 landscape page each, fold along the dashed line." : "No one to print for this choice.",
      buttonLabel: plateBusy ? "Preparing…" : "Download PDF",
      buttonBg: canPlate && !plateBusy ? "#2A7E4F" : "#A8ACAA", buttonCursor: canPlate && !plateBusy ? "pointer" : "not-allowed",
      onSubmit: () => {
        if (st.busy) return;
        if (!canPlate) return this.flash("Nothing to print", pt ? "Choose people who have a name to print." : "Select a training first.");
        this.downloadPlates({trainingId: pt.id, who: pl.who, ids: pickedIds, names: pl.typedNames, brand: pl.brand,
            instructors: pl.withInstructor ? plateInstructors.map(x => ({name: x.name.trim(), role: x.role.trim()})) : [], date: plateDate},
          plateCount + (plateCount === 1 ? " nameplate" : " nameplates") + " for " + pt.code + " downloaded.");
      }
    };

    // ---- Certificates ----
    const ce = st.cert;
    const ctr = ce.trainingId ? this.t(ce.trainingId) : null;
    const ctReqs = ctr ? st.requests.filter(r => r.tid === ctr.id && ENROLLED_STATES.includes(r.state)) : [];
    const cAttended = ctr ? audienceIds("participants", ctr.id, st.requests, st.attended).length : 0;
    const cEnrolled = ctr ? audienceIds("enrolled", ctr.id, st.requests, st.attended).length : 0;
    const certPeople = ctReqs.map(r => this.P(r.who)).filter(Boolean).sort((a, b) => a.name < b.name ? -1 : 1);
    const certPicked = certPeople.filter(p => ce.picked[p.key]).map(p => p.key);
    const certTyped = ce.typedNames.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const certCount = !ctr ? 0 : ce.who === "participants" ? cAttended : ce.who === "enrolled" ? cEnrolled : ce.who === "selected" ? certPicked.length : certTyped.length;
    const canCert = !!ctr && certCount > 0;
    const certBusy = st.busyOp === "cert";
    const certDownload = format => {
      if (st.busy) return;
      if (!canCert) return this.flash("No certificates to make", ctr ? (ce.who === "participants" ? "No one is marked as attended yet. Mark attendance first, or choose people." : "Choose people who should get a certificate.") : "Select a training first.");
      this.downloadFile("/api/certificates", certCount + (certCount === 1 ? " certificate" : " certificates") + " for " + ctr.code + (format === "pptx" ? " (PowerPoint, editable)" : "") + " downloaded.", {op: "cert", body: {
        trainingId: ctr.id, who: ce.who, ids: certPicked, names: ce.typedNames, brand: ce.brand, format,
        instructorName: ce.instructorName.trim(), instructorTitle: ce.instructorTitle.trim(), signature: ce.signature || undefined, signName: !ce.signature && ce.signName,
        third: ce.third && ce.thirdName.trim() ? {name: ce.thirdName.trim(), title: ce.thirdTitle.trim(), signature: ce.thirdSig || undefined, signName: !ce.thirdSig && ce.thirdSignName} : undefined}});
    };
    const cert = {
      selects: [
        {label: "Training", span: "1 / -1", value: ce.trainingId, options: trainingOptions, onChange: e => {
          const nt = this.t(e.target.value);
          this.setCert({trainingId: e.target.value, picked: {}, instructorName: nt ? nt.instructor : ""});
        }},
        {label: "Template", span: "auto", value: ce.brand, options: [{value: "nesr", label: "NESR"}, {value: "cpven", label: "External"}], onChange: e => this.setCert({brand: e.target.value})},
        {label: "Certificates for", span: "auto", value: ce.who, options: [
          {value: "participants", label: "All who attended — " + cAttended},
          {value: "enrolled", label: "All registered — " + cEnrolled},
          {value: "selected", label: "Choose people…"},
          {value: "typed", label: "Type names (e.g. external participants)…"}
        ], onChange: e => this.setCert({who: e.target.value})}
      ],
      showPick: !!ctr && ce.who === "selected", noPeople: certPeople.length === 0,
      people: certPeople.map(p => ({name: p.name, note: p.external ? p.org || "External" : (st.attended[ctr.id + ":" + p.key] === true ? "Attended" : p.dept),
        checked: !!ce.picked[p.key], onToggle: () => this.setCert({picked: Object.assign({}, ce.picked, {[p.key]: !ce.picked[p.key]})})})),
      showTyped: ce.who === "typed", typedNames: ce.typedNames, onTypedNames: e => this.setCert({typedNames: e.target.value}),
      instructorName: ce.instructorName, onInstructorName: e => this.setCert({instructorName: e.target.value}),
      instructorTitle: ce.instructorTitle, onInstructorTitle: e => this.setCert({instructorTitle: e.target.value}),
      sigUrl: ce.signature, sigButton: ce.signature ? "Change image" : "Upload image",
      sigNote: ce.signature ? ce.sigName : "PNG with a transparent background looks best. Leave empty to sign by hand.",
      onSignature: e => this.pickSignature(e), onClearSignature: () => this.setCert({signature: "", sigName: ""}),
      // No signature image: the name can be written in the signature area instead
      noSig: !ce.signature, signName: ce.signName, onSignName: () => this.setCert({signName: !ce.signName}),
      noThirdSig: !ce.thirdSig, thirdSignName: ce.thirdSignName, onThirdSignName: () => this.setCert({thirdSignName: !ce.thirdSignName}),
      third: ce.third, onThird: () => this.setCert({third: !ce.third}),
      thirdName: ce.thirdName, onThirdName: e => this.setCert({thirdName: e.target.value}),
      thirdTitle: ce.thirdTitle, onThirdTitle: e => this.setCert({thirdTitle: e.target.value}),
      thirdSigUrl: ce.thirdSig, thirdSigButton: ce.thirdSig ? "Change image" : "Upload image",
      thirdSigNote: ce.thirdSig ? ce.thirdSigName : "Optional. Leave empty to sign by hand.",
      onThirdSignature: e => this.pickSignature(e, "third"), onClearThirdSignature: () => this.setCert({thirdSig: "", thirdSigName: ""}),
      summary: !ctr ? "Select a training to start." : certCount
        ? certCount + (certCount === 1 ? " certificate" : " certificates") + " · " + (ce.brand === "cpven" ? "External template, signed by Nadiah Alessa, Country Director" : "signed by Yasmine El Shishiny, Global L&D Manager")
          + (ce.third && ce.thirdName.trim() ? ", the instructor and " + ce.thirdName.trim() : "") + "."
        : ce.who === "participants" ? "No one is marked as attended yet." : "No one to make a certificate for.",
      pdfLabel: certBusy ? "Preparing…" : "Download PDF", pptxLabel: "PowerPoint",
      pptxFg: canCert && !certBusy ? "#2A7E4F" : "#A8ACAA",
      buttonBg: canCert && !certBusy ? "#2A7E4F" : "#A8ACAA", buttonCursor: canCert && !certBusy ? "pointer" : "not-allowed",
      onPdf: () => certDownload("pdf"), onPptx: () => certDownload("pptx")
    };

    // ---- Instructor profiles (Resources) ----
    const pr = st.prof;
    const profList = st.instructors.filter(ip => !st.profCat || (ip.categories || []).includes(st.profCat));
    const prof = {
      canEdit: isAdmin && scr === "resManage",
      empty: profList.length === 0 && !pr,
      emptyText: st.instructors.length && st.profCat ? "No instructor profiles for " + st.profCat + " yet."
        : isAdmin && scr === "resManage" ? "No instructor profiles yet. Add one with the approved profile document or a link to it." : "Instructor profiles will be listed here.",
      catFilter: {value: st.profCat || "", options: [{value: "", label: "All training categories"}].concat(CATEGORIES.map(c => ({value: c, label: c}))),
        onChange: e => this.setState({profCat: e.target.value})},
      groups: (() => {
        const card = ip => ({
        name: ip.name, title: ip.title, bio: ip.bio, initials: initialsOf(ip.name),
        cats: (ip.categories || []).join(" · "), hasCats: (ip.categories || []).length > 0,
        hasFile: !!ip.fileName, hasLink: !!ip.link,
        onOpenFile: () => window.open("/api/instructors?id=" + encodeURIComponent(ip.id), "_blank", "noopener"),
        onOpenLink: () => window.open(ip.link, "_blank", "noopener"),
        onEdit: () => this.setState({prof: {id: ip.id, name: ip.name, title: ip.title, bio: ip.bio, link: ip.link, fileName: ip.fileName, file: null, removeFile: false, categories: (ip.categories || []).slice()}}),
        onRemove: () => this.removeProfile(ip)
        });
        // One box per category; a profile in several categories appears in each. Picking a category at the top opens just that one.
        return CATEGORIES.concat(["Other"]).map(c => ({c, items: profList.filter(ip => c === "Other"
            ? !(ip.categories || []).some(x => CATEGORIES.includes(x)) : (ip.categories || []).includes(c))}))
          .filter(g => g.items.length && (!st.profCat || g.c === st.profCat))
          .map(g => {
            const open = !!st.profCat || !!(st.profOpen || {})[g.c];
            return {name: g.c === "Other" ? "No category" : g.c, count: g.items.length + (g.items.length === 1 ? " instructor" : " instructors"),
              open, chevron: open ? "▾" : "▸", shadow: open ? "0 0 0 1px #2A7E4F" : "none", list: g.items.map(card),
              onToggle: () => !st.profCat && this.setState(s2 => ({profOpen: Object.assign({}, s2.profOpen, {[g.c]: !(s2.profOpen || {})[g.c]})}))};
          });
      })(),
      onNew: () => this.setState({prof: {id: "", name: "", title: "", bio: "", link: "", fileName: "", file: null, removeFile: false, categories: st.profCat ? [st.profCat] : []}}),
      catChoices: CATEGORIES.map(c => {
        const on = !!(pr && (pr.categories || []).includes(c));
        return {label: c, checked: on, onToggle: () => this.setProf({categories: on ? pr.categories.filter(x => x !== c) : (pr.categories || []).concat(c)})};
      }),
      editing: !!pr,
      heading: pr && pr.id ? "Edit Instructor Profile" : "Add Instructor Profile",
      name: pr ? pr.name : "", title: pr ? pr.title : "", bio: pr ? pr.bio : "", link: pr ? pr.link : "",
      onName: e => this.setProf({name: e.target.value}), onTitle: e => this.setProf({title: e.target.value}),
      onBio: e => this.setProf({bio: e.target.value}), onLink: e => this.setProf({link: e.target.value}),
      hasFile: !!(pr && pr.fileName),
      fileButton: pr && pr.fileName ? "Replace file" : "Upload file",
      fileNote: pr && pr.fileName ? pr.fileName : "No file chosen",
      onFile: e => this.pickProfileFile(e),
      onClearFile: () => this.setProf({file: null, fileName: "", removeFile: true}),
      onCancel: () => this.setState({prof: null}),
      saveLabel: st.busyOp === "prof" ? "Saving…" : "Save Profile",
      onSave: () => this.saveProfile()
    };

    // Training outlines (Resources): same category filter as the instructor profiles
    const ol = st.outl;
    const outlList = st.outlines.filter(o => !st.profCat || o.category === st.profCat);
    const outl = {
      canEdit: isAdmin && scr === "resManage",
      empty: outlList.length === 0 && !ol,
      emptyText: st.outlines.length && st.profCat ? "No training outlines for " + st.profCat + " yet."
        : isAdmin && scr === "resManage" ? "No training outlines yet. Add the outline PDF for each training." : "Training outlines will be listed here.",
      list: outlList.map(o => ({
        title: o.title, category: o.category, hasCategory: !!o.category, hasFile: !!o.fileName, hasLink: !!o.link,
        onOpenFile: () => window.open("/api/outlines?id=" + encodeURIComponent(o.id), "_blank", "noopener"),
        onOpenLink: () => window.open(o.link, "_blank", "noopener"),
        onEdit: () => this.setState({outl: {id: o.id, title: o.title, category: o.category, link: o.link, fileName: o.fileName, file: null, removeFile: false}}),
        onRemove: () => this.removeOutline(o)
      })),
      onNew: () => this.setState({outl: {id: "", title: "", category: st.profCat || "", link: "", fileName: "", file: null, removeFile: false}}),
      editing: !!ol,
      heading: ol && ol.id ? "Edit Training Outline" : "Add Training Outline",
      title: ol ? ol.title : "", link: ol ? ol.link : "",
      category: {value: ol ? ol.category : "", options: [{value: "", label: "No category"}].concat(CATEGORIES.map(c => ({value: c, label: c}))),
        onChange: e => this.setOutl({category: e.target.value})},
      onTitle: e => this.setOutl({title: e.target.value}), onLink: e => this.setOutl({link: e.target.value}),
      hasFile: !!(ol && ol.fileName),
      fileButton: ol && ol.fileName ? "Replace file" : "Upload file",
      fileNote: ol && ol.fileName ? ol.fileName : "No file chosen",
      onFile: e => this.pickOutlineFile(e),
      onClearFile: () => this.setOutl({file: null, fileName: "", removeFile: true}),
      onCancel: () => this.setState({outl: null}),
      saveLabel: st.busyOp === "outl" ? "Saving…" : "Save Outline",
      onSave: () => this.saveOutline()
    };

    let session = null;
    if (s.aSession) {
      const t = this.t(st.sessionId);
      if (t) {
        const reqs = st.requests.filter(r => r.tid === t.id);
        const by = k => reqs.filter(r => r.state === k);
        const reg = this.regStyle(t);
        const startMs = isoMs(t.start), endMs = isoMs(t.end), todayMs = isoMs(TODAY);
        const dleft = Math.round((startMs - todayMs) / 86400000);
        const dsince = Math.round((todayMs - endMs) / 86400000);
        const isDelivered = todayMs > endMs;
        const live = !isDelivered && dleft <= 0;
        const countBig = isDelivered ? "Completed" : live ? "In progress" : String(dleft);
        const countUnit = isDelivered ? (dsince === 0 ? "ended today" : dsince + " days ago") : live ? "running now" : (dleft === 1 ? "day to go" : "days to go");
        const enrolledN = by("enrolled").length + by("completed").length;
        const fillPct = Math.round(t.enrolled / Math.max(1, t.seats) * 100);
        const showAttendance = isDelivered || live;
        const registered = reqs.filter(r => REGISTERED_STATES.includes(r.state));
        const enrolledReqs = registered.filter(r => ENROLLED_STATES.includes(r.state));
        const attendedReqs = registered.filter(r => st.attended[t.id + ":" + r.who] === true);
        const registeredRows = registered.map(r => {
          const base = STATE_STYLE[r.state] || STATE_STYLE.pending;
          const person = this.P(r.who) || {};
          const who = person.name || "this person";
          // Approval traceability: who the manager is and what they decided
          const approverP = this.P((r.chain || [])[(r.chain || []).length - 1]);
          const decision = {approved: "approved", rejected: "rejected", waiting: "pending"}[r.approval];
          const approvalNote = person.external ? "External participant (" + (person.org || "External") + ")"
            : approverP ? "Manager: " + approverP.name + " — " + decision + (r.approvedAt ? " " + r.approvedAt : "")
            : "Added by the L&D team";
          const a = attendee(t, r.who);
          // Attendance is marked on the Attendance page only. L&D rejects NESR applicants (with a justification);
          // external participants L&D added themselves can be removed.
          return Object.assign(a, {meta: [a.meta, approvalNote].filter(Boolean).join(" · "), badge: base.label, badgeBg: base.bg, badgeFg: base.fg,
            showToggle: false, note: "",
            canReject: !person.external && r.state !== "completed", onReject: () => this.openLdReject(r),
            canRemove: !!person.external,
            onRemove: () => {
              if (!window.confirm("Remove " + who + " from " + t.code + "? Their registration is deleted and any seat is freed.")) return;
              this.act(() => actions.removeParticipant(r.id));
            }});
        });
        // Rejected by the manager or by L&D, with the justification
        const rejectedRows = by("rejected").map(r => {
          const d = decorate(r);
          return Object.assign(attendee(t, r.who), {meta: d.rejectedNote, badge: "Rejected", badgeBg: STATE_STYLE.rejected.bg, badgeFg: STATE_STYLE.rejected.fg,
            showToggle: false, canReject: false, canRemove: false, note: r.comment ? "Justification: " + r.comment : "No justification recorded."});
        });
        const onRejected = st.rosterTab === "rejected";
        const roster = onRejected ? rejectedRows : registeredRows;
        const tabBtn = (k, label) => ({label, bg: st.rosterTab === k ? "#FFFFFF" : "transparent", fg: st.rosterTab === k ? "#2A7E4F" : "#58595B",
          onClick: () => this.setState({rosterTab: k})});
        session = {
          code: t.code, title: t.title, photo: this.photoFor(t),
          meta: [t.type, t.category, t.instructor].filter(Boolean).join(" · "),
          dates: this.range(t), location: t.location, duration: this.days(t) + " days",
          desc: t.desc, statusLabel: reg.label, statusBg: reg.bg, statusFg: reg.fg,
          regLabel: reg.label, regBg: reg.bg, regFg: reg.fg,
          statusValue: t.status, onStatus: e => this.changeStatus(t, e.target.value),
          countBig, countUnit,
          kpis: [
            {label:"Pending Approvals", value: String(by("pending").length), note:"Waiting on managers"},
            {label:"Approved", value: String(enrolledN), note: t.enrolled + " of " + t.seats + " seats taken"},
            {label:"Waitlisted", value: String(by("waitlist").length), note:"Manager approved, no seat"},
            {label:"Rejected", value: String(by("rejected").length), note:"By the manager or L&D"}
          ],
          fillPct: String(Math.min(100, fillPct)), fillColor: fillPct >= 100 ? "#58595B" : fillPct >= 80 ? "#6AAF8E" : "#2A7E4F",
          fillLabel: t.enrolled + " of " + t.seats + " seats taken",
          waitlist: by("waitlist").map(decorate), noWaitlist: by("waitlist").length === 0,
          directory: st.directory.map(d => d.value),
          addValue: st.addValue, onAddValue: e => this.setState({addValue: e.target.value}),
          onAdd: () => {
            const v = st.addValue.trim();
            if (!v) return this.flash("Who should be added?", "Type a name from the list, or an email address.");
            const full = t.enrolled >= t.seats;
            if (full && !window.confirm(t.code + " is full (" + t.enrolled + " of " + t.seats + " seats). Add and register anyway?")) return;
            this.act(() => actions.addParticipant(t.id, v), "Added", v.replace(/ <.*>$/, "") + " is registered for " + t.code + ".", {addValue: ""});
          },
          extName: st.extName, onExtName: e => this.setState({extName: e.target.value}),
          extOrg: st.extOrg, onExtOrg: e => this.setState({extOrg: e.target.value}),
          extEmail: st.extEmail, onExtEmail: e => this.setState({extEmail: e.target.value}),
          orgOptions: EXTERNAL_ORGS,
          onAddExternal: () => {
            const name = st.extName.trim();
            if (!name) return this.flash("Name needed", "Type the external participant's full name.");
            this.act(() => actions.addExternalParticipant(t.id, {name, organization: st.extOrg || "External", email: st.extEmail}),
              "External participant added", name + " (" + (st.extOrg || "External") + ") is registered for " + t.code + ". They won't receive portal emails.",
              {extName: "", extEmail: ""});
          },
          rosterTabs: [tabBtn("registered", "All applicants (" + registered.length + ")"), tabBtn("rejected", "Rejected (" + rejectedRows.length + ")")],
          roster, hasRoster: roster.length > 0, noRoster: roster.length === 0,
          rosterEmpty: onRejected ? "No one has been rejected for this session." : "No one has registered for this session yet.",
          rosterNote: !onRejected && enrolledReqs.length < t.enrolled ? (t.enrolled - enrolledReqs.length) + " further seats are counted as taken without a registration in the portal" : "",
          hasRosterNote: !onRejected && enrolledReqs.length < t.enrolled,
          onBack: () => this.setState({screen:"trainings", sessionId: null}),
          onEdit: () => this.setState({editorError: false, editor: Object.assign({}, t, {heading:"Edit Training", cta:"Save Changes", reason: ""})}),
          onExport: () => this.downloadFile("/api/export/training?id=" + encodeURIComponent(t.id), ""),
          log: (() => {
            const cl = st.changeLog && st.changeLog.id === t.id ? st.changeLog : {entries: [], loading: true};
            const when = iso => new Date(iso).toLocaleString("en-GB", {day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"});
            return {
              loading: cl.loading && !cl.entries.length,
              empty: !cl.loading && cl.entries.length === 0,
              rows: cl.entries.map(e => ({
                when: when(e.at), who: e.who, what: e.what,
                hasChanges: e.changes.length > 0,
                changes: e.changes.map(c => ({field: c.field, from: c.from || "(empty)", to: c.to || "(empty)"})),
                reason: e.reason
              })),
              onExport: () => this.downloadFile("/api/changelog?format=xlsx&id=" + encodeURIComponent(t.id), "Change log for " + t.code + " downloaded.")
            };
          })()
        };
      }
    }

    return {
      session,
      user: {name: meP.name, first: meP.first, initials: initialsOf(meP.name),
        sub: [meP.title, meP.nesrId && meP.nesrId !== "—" ? "NESR ID " + meP.nesrId : ""].filter(Boolean).join(" · ")},
      onSignOut: () => actions.logout(),
      year: TRAINING_CYCLE_YEAR, nav, s,
      resTitle: scr === "resManage" ? "Manage Resources" : "Resources",
      resSub: scr === "resManage" ? "Add, edit or remove instructor profiles and training outlines. Employees see them under Resources."
        : "",
      // Instructor profiles and training outlines come back when NESR goes live with SAP
      resExtras: false,
      rows, adminRows, viewTabs, typeTabs, filters, q: st.q,
      onSearch: e => this.setState({q: e.target.value}),
      clearFilters: () => this.setState({q:"", fType:"All", fCat:"All", fLoc:"All", fStatus: ""}),
      statusFilter,
      approvalsQ: st.approvalsQ, onApprovalsQ: e => this.setState({approvalsQ: e.target.value}),
      noApprovalMatch: allTeamRequests.length > 0 && teamRequests.length === 0,
      teamQ: st.teamQ, onTeamQ: e => this.setState({teamQ: e.target.value}),
      noTeamMatch: teamPeople.length > 0 && teamStats.length === 0,
      onCalExport: () => this.downloadFile("/api/export/calendar", "Training calendar (" + list.length + (list.length === 1 ? " session" : " sessions") + ") downloaded as Excel.", {body: {ids: list.map(t => t.id)}}),
      catGroups, isTable: st.calView === "table", isMonth: st.calView === "month", isCards: st.calView === "cards",
      noResults: rows.length === 0,
      resultLabel: rows.length + " of " + st.trainings.length + " sessions in the calendar",
      catalogLabel: st.trainings.length + " sessions published",
      pendingLabel: onMe + " Pending Request" + (onMe === 1 ? "" : "s") + ". Your approval/rejection is final.",
      dayNames: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],
      monthCells, monthLabel: MONTHS[st.month] + " " + st.calYear,
      prevMonth: () => this.setState(st.month === 0 ? {month: 11, calYear: st.calYear - 1} : {month: st.month - 1}),
      nextMonth: () => this.setState(st.month === 11 ? {month: 0, calYear: st.calYear + 1} : {month: st.month + 1}),
      empty: {
        myRequests: myRequests.length === 0, teamRequests: allTeamRequests.length === 0, teamStats: teamPeople.length === 0,
        queueRows: queueRows.length === 0, attendance: attendanceSessions.length === 0, surveys: surveySessions.length === 0
      },
      // The Training Status cards filter this list
      myRequests: st.dashCard ? cardGroups[st.dashCard] : myRequests, teamRequests, queueRows, teamStats,
      reqFilter: st.dashCard ? {label: "Showing " + ({enrolled: "Approved", pending: "Pending Approval", waitlist: "Waitlisted", completed: "Completed", rejected: "Rejected"}[st.dashCard] || "") + " (" + cardGroups[st.dashCard].length + " of " + myRequests.length + ")",
        empty: cardGroups[st.dashCard].length === 0, emptyText: LISTS[st.dashCard][1], onClear: () => this.setState({dashCard: null})} : null,
      reqBox: {open: !st.reqBoxClosed, label: st.reqBoxClosed ? "Show" : "Hide", count: myRequests.length + (myRequests.length === 1 ? " request" : " requests"),
        onToggle: () => this.setState(s => ({reqBoxClosed: !s.reqBoxClosed}))},
      outl, empKpis, sessionKpis, regKpis, approvalKpis, myHistory, hist, waitlist, prof, fillRows, catRows, attendanceSessions, attReport, sheet, surveySessions, cert, templates, ageingRows, timelineRows,
      resources: RESOURCES,
      detail, formFields, justification: st.justification,
      justificationBorder: st.formError && !String(st.justification || "").trim() ? "#8A2B2B" : "#D9DDDB",
      onJustification: e => this.setState({justification: e.target.value}),
      submitRequest: () => this.submitRequest(),
      mail, plate,
      editor: st.editor && Object.assign({}, st.editor, {cta: st.busyOp === "action" ? "Saving…" : st.editor.cta}), editorFields, saveTraining: () => this.saveTraining(),
      ldReject: st.ldReject && {
        name: st.ldReject.name, sub: st.ldReject.code + " · " + st.ldReject.title + " · currently " + st.ldReject.stateLabel,
        text: st.ldReject.text, border: st.ldReject.error ? "#8A2B2B" : "#D1D3D4",
        cta: st.busyOp === "action" ? "Rejecting…" : "Reject",
        onText: e => this.setState({ldReject: Object.assign({}, st.ldReject, {text: e.target.value, error: false})}),
        onCancel: () => this.setState({ldReject: null}),
        onConfirm: () => this.confirmLdReject()
      },
      onLogExport: () => this.downloadFile("/api/changelog?format=xlsx", "Change log for all sessions downloaded."),
      onNewTraining: () => this.setState({editorError: false, editor: {heading:"Add Training", cta:"Publish Session", code:"", title:"", category:"", type:"", start:"", end:"", location:"", seats:"", instructor:"", desc:"", status:"open", targetAudience:"", provider:"", instructorLocation:"", deliveryMethod:"In-Person"}}),
      onExport: () => this.downloadFile("/api/export/report", "Excel report with all trainings and registrations downloaded."),
      statusOptions: TRAINING_STATUSES,
      closeModal: () => this.setState({detailId: null, editor: null, editorError: false, ldReject: null}),
      stop: e => e.stopPropagation(),
      toast: st.toast
    };
  }

  render() { return <PortalView v={this.renderVals()} />; }
}
