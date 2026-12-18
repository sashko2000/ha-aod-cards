/*
 * HA AOD Cards — dashboard cards for HA AOD Panel (a Home Assistant dashboard drawn on top of
 * Samsung's Always On Display). The phone app reads these cards from the dashboard config;
 * the browser rendering here is a preview that matches the phone.
 *
 * Cards: aod-ring, aod-value, aod-bars, aod-text, aod-heading, aod-divider.
 * No build step, no dependencies: plain custom elements, editors via <ha-form>.
 * MIT. https://github.com/sashko2000/ha-aod-cards
 */
const VERSION = "1.0.2";

const C = {
  white: "#f5f5f5", gray: "#bebebe", dim: "#8c8c8c", track: "#3c3c3c",
  green: "#78e19b", amber: "#fabe50", red: "#ff6e5f", blue: "#6ebefa",
  barTrack: "#262626", devBlue: "#467db9", devGreen: "#5aaa73", devAmber: "#be913c", devRed: "#c8554b",
};
const NAMED = { red: C.red, yellow: C.amber, amber: C.amber, orange: C.amber, green: C.green, blue: C.blue, gray: C.gray, white: C.white };
// Only named colors or a strict #hex pass: the value ends up in style/stroke attributes of innerHTML.
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const color = (c) => {
  if (typeof c !== "string") return C.white;
  const k = c.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(NAMED, k)) return NAMED[k];
  return HEX.test(k) ? k : C.white;
};

const base = `
  :host { display: block; }
  .card { background: #000; color: ${C.white}; border-radius: 12px; padding: 14px 18px; font-family: Roboto, sans-serif; box-sizing: border-box; }
  .label { font-size: 11px; font-weight: 500; letter-spacing: .14em; color: ${C.dim}; text-transform: uppercase; }
  .num { font-size: 44px; line-height: 1; }
  .unit { font-size: 16px; color: ${C.gray}; margin-left: 4px; }
  .sub { font-size: 16px; }
  .dash { color: ${C.gray}; }
`;

function num(hass, id, attr) {
  const s = hass && id ? hass.states[id] : undefined;
  if (!s) return null;
  const raw = attr ? s.attributes[attr] : s.state;
  if (raw === undefined || raw === null || raw === "unknown" || raw === "unavailable") return null;
  const v = parseFloat(raw);
  return isNaN(v) ? null : v;
}
function text(hass, id, attr) {
  const s = hass && id ? hass.states[id] : undefined;
  if (!s) return null;
  const raw = attr ? s.attributes[attr] : s.state;
  return raw === undefined || raw === null || raw === "unknown" || raw === "unavailable" ? null : String(raw);
}
function unitOf(hass, id) {
  const s = hass && id ? hass.states[id] : undefined;
  return s ? s.attributes.unit_of_measurement || s.attributes.temperature_unit || "" : "";
}
function nameOf(hass, id) {
  const s = hass && id ? hass.states[id] : undefined;
  return s ? s.attributes.friendly_name || id : id || "";
}
function fmt(v, decimals) {
  if (v === null) return "—";
  const d = decimals === undefined || decimals === null || decimals === "" ? (Math.abs(v) >= 100 || Math.abs(v - Math.round(v)) < 0.05 ? 0 : 1) : Number(decimals);
  const dd = Number.isFinite(d) ? Math.max(0, Math.min(6, Math.trunc(d))) : 0;
  return v.toFixed(dd).replace(".", (1.5).toLocaleString().includes(",") ? "," : ".");
}
// thresholds: [{from: 0, color: red}, ...] → color for a value
function threshold(th, v, fallback) {
  if (!Array.isArray(th) || th.length === 0 || v === null) return fallback;
  let col = fallback;
  [...th].sort((a, b) => Number(a.from) - Number(b.from)).forEach((t) => { if (v >= Number(t.from)) col = color(t.color); });
  return col;
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])); }

class AodBase extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  getCardSize() { return 2; }
  _root() {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${base}${this.constructor.css || ""}</style><div class="card"></div>`;
    }
    return this.shadowRoot.querySelector(".card");
  }
  _render() { if (this._config) this._root().innerHTML = this.body(this._config, this._hass); }
  static getConfigElement() { const e = document.createElement("aod-card-editor"); e.schema = this.schema; e.cardType = this.cardType; return e; }
}

/* ---------- aod-ring ---------- */
class AodRing extends AodBase {
  static cardType = "aod-ring";
  static css = `
    .row { display: flex; align-items: center; gap: 20px; }
    .ring { position: relative; width: 92px; height: 92px; flex: none; }
    .ring svg { width: 92px; height: 92px; transform: rotate(-90deg); }
    .ring .pct { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 30px; }
    .ring .pct small { font-size: 13px; color: ${C.gray}; margin-left: 2px; }
    .side .word { font-size: 18px; margin-top: 2px; }
  `;
  static schema = [
    { name: "entity", required: true, selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
    { type: "grid", name: "", schema: [
      { name: "min", selector: { number: { mode: "box" } } },
      { name: "max", selector: { number: { mode: "box" } } },
    ] },
    { name: "thresholds", selector: { object: {} } },
    { name: "side_entity", selector: { entity: {} } },
    { name: "side_attribute", selector: { text: {} } },
    { type: "grid", name: "", schema: [
      { name: "side_unit", selector: { text: {} } },
      { name: "side_decimals", selector: { number: { mode: "box", min: 0, max: 3 } } },
    ] },
    { type: "grid", name: "", schema: [
      { name: "word_positive", selector: { text: {} } },
      { name: "word_negative", selector: { text: {} } },
      { name: "word_zero", selector: { text: {} } },
    ] },
    { name: "label", selector: { text: {} } },
  ];
  static getStubConfig(hass, entities) {
    const e = entities.find((x) => x.startsWith("sensor.") && hass.states[x].attributes.unit_of_measurement === "%") || entities[0];
    return { entity: e, min: 0, max: 100, thresholds: [{ from: 0, color: "red" }, { from: 25, color: "amber" }, { from: 50, color: "green" }] };
  }
  getCardSize() { return 3; }
  body(c, hass) {
    const v = num(hass, c.entity);
    const min = Number(c.min ?? 0), max = Number(c.max ?? 100);
    const pct = v === null ? null : Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100));
    const col = threshold(c.thresholds, v, pct === null ? C.track : pct >= 50 ? C.green : pct >= 25 ? C.amber : C.red);
    const r = 40, circ = 2 * Math.PI * r;
    const dash = pct === null ? 0 : (circ * pct) / 100;
    let side = "";
    if (c.side_entity) {
      const sv = num(hass, c.side_entity, c.side_attribute);
      const unit = c.side_unit ?? unitOf(hass, c.side_entity);
      const words = c.word_positive || c.word_negative || c.word_zero;
      let wc = C.white, word = "";
      if (words && sv !== null) {
        if (sv > 5) { wc = C.green; word = c.word_positive || ""; }
        else if (sv < -5) { wc = C.amber; word = c.word_negative || ""; }
        else { wc = C.gray; word = c.word_zero || ""; }
      }
      side = `<div class="side"><span class="num" style="color:${wc}">${sv === null ? "—" : fmt(words ? Math.abs(sv) : sv, c.side_decimals ?? 0)}</span>` +
        (sv !== null && unit ? `<span class="unit">${esc(unit)}</span>` : "") +
        (word ? `<div class="word" style="color:${wc}">${esc(word)}</div>` : "") + `</div>`;
    } else if (c.label) {
      side = `<div class="side"><div class="label">${esc(c.label)}</div><span class="num">${fmt(v)}</span><span class="unit">${esc(unitOf(hass, c.entity))}</span></div>`;
    }
    return `<div class="row"><div class="ring">
      <svg viewBox="0 0 92 92"><circle cx="46" cy="46" r="${r}" fill="none" stroke="${C.track}" stroke-width="8"/>
      <circle cx="46" cy="46" r="${r}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${dash} ${circ}"/></svg>
      <div class="pct">${v === null ? '<span class="dash">—</span>' : fmt(v, 0) + "<small>%</small>"}</div></div>${side}</div>`;
  }
}

/* ---------- aod-value ---------- */
class AodValue extends AodBase {
  static cardType = "aod-value";
  static css = `.head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; } ha-icon { --mdc-icon-size: 20px; color: ${C.gray}; } .num { font-size: 36px; }`;
  static schema = [
    { name: "entity", required: true, selector: { entity: {} } },
    { name: "attribute", selector: { text: {} } },
    { type: "grid", name: "", schema: [
      { name: "name", selector: { text: {} } },
      { name: "icon", selector: { icon: {} } },
    ] },
    { type: "grid", name: "", schema: [
      { name: "unit", selector: { text: {} } },
      { name: "decimals", selector: { number: { mode: "box", min: 0, max: 3 } } },
    ] },
    { name: "thresholds", selector: { object: {} } },
  ];
  static getStubConfig(hass, entities) {
    const e = entities.find((x) => x.startsWith("sensor.") && hass.states[x].attributes.device_class === "temperature") || entities[0];
    return { entity: e, grid_options: { columns: 6 } };
  }
  body(c, hass) {
    const v = num(hass, c.entity, c.attribute);
    const unit = c.unit ?? unitOf(hass, c.entity);
    const deg = unit === "°C" || unit === "°F";
    const col = threshold(c.thresholds, v, C.white);
    const val = v === null ? (text(hass, c.entity, c.attribute) ?? "—") : fmt(v, c.decimals ?? (deg ? 1 : undefined)) + (deg ? "°" : "");
    return `<div class="head">${c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : ""}<span class="label">${esc(c.name ?? nameOf(hass, c.entity))}</span></div>
      <span class="num" style="color:${col}">${esc(val)}</span>${v !== null && !deg && unit ? `<span class="unit">${esc(unit)}</span>` : ""}`;
  }
}

/* ---------- aod-bars ---------- */
class AodBars extends AodBase {
  static cardType = "aod-bars";
  static css = `
    .row { display: grid; grid-template-columns: 1fr 1fr auto; align-items: center; gap: 12px; margin-top: 12px; font-size: 15px; }
    .name { color: ${C.gray}; } .pct { font-weight: 500; min-width: 44px; text-align: right; }
    .bar { height: 4px; border-radius: 2px; background: ${C.barTrack}; } .bar div { height: 100%; border-radius: 2px; }
    ha-icon { --mdc-icon-size: 14px; color: ${C.green}; margin-right: 2px; display: inline-block; vertical-align: middle; }
  `;
  static schema = [
    { name: "title", selector: { text: {} } },
    { name: "entities", selector: { object: {} } },
    { type: "grid", name: "", schema: [
      { name: "low", selector: { number: { mode: "box", min: 0, max: 100 } } },
      { name: "warn", selector: { number: { mode: "box", min: 0, max: 100 } } },
    ] },
  ];
  static getStubConfig(hass, entities) {
    const list = entities.filter((x) => x.startsWith("sensor.") && hass.states[x].attributes.device_class === "battery").slice(0, 4);
    return { title: "Devices", entities: list.map((e) => ({ entity: e })), low: 15, warn: 40 };
  }
  getCardSize() { return 1 + ((this._config && this._config.entities) || []).length; }
  body(c, hass) {
    const low = Number(c.low ?? 15), warn = Number(c.warn ?? 40);
    const rows = (c.entities || []).map((it) => {
      const o = typeof it === "string" ? { entity: it } : it;
      const v = num(hass, o.entity);
      const st = o.state_entity || (o.entity.includes("battery_level") ? o.entity.replace("battery_level", "battery_state") : null);
      const ch = text(hass, st) === "charging";
      const col = ch ? C.devGreen : v !== null && v <= low ? C.devRed : v !== null && v <= warn ? C.devAmber : C.devBlue;
      return `<div class="row"><span class="name">${esc(o.name ?? nameOf(hass, o.entity))}</span>
        <div class="bar"><div style="width:${v === null ? 0 : Math.max(0, Math.min(100, v))}%;background:${col}"></div></div>
        <span class="pct">${ch ? '<ha-icon icon="mdi:flash"></ha-icon>' : ""}${v === null ? "—" : fmt(v, 0) + "%"}</span></div>`;
    }).join("");
    return `${c.title ? `<div class="label">${esc(c.title)}</div>` : ""}${rows}`;
  }
}

/* ---------- aod-text ---------- */
class AodText extends AodBase {
  static cardType = "aod-text";
  static css = `.t { font-size: 16px; color: ${C.gray}; }`;
  static schema = [{ name: "content", required: true, selector: { template: {} } }];
  static getStubConfig() { return { content: "{{ states('sun.sun') }}" }; }
  getCardSize() { return 1; }
  setConfig(config) { this._config = config; this._subscribe(); this._render(); }
  set hass(hass) { const first = !this._hass; this._hass = hass; if (first) this._subscribe(); this._render(); }
  async _subscribe() {
    if (!this._hass || !this._config || this._subscribedTo === this._config.content) return;
    this._subscribedTo = this._config.content;
    if (this._unsub) { try { (await this._unsub)(); } catch (e) { /* ignore */ } this._unsub = null; }
    this._unsub = this._hass.connection.subscribeMessage(
      (msg) => { this._rendered = msg.result; this._render(); },
      { type: "render_template", template: this._config.content, report_errors: true }
    ).catch((e) => { this._rendered = String(e.message || e); this._render(); });
  }
  disconnectedCallback() { if (this._unsub) { this._unsub.then((u) => u()).catch(() => {}); this._unsub = null; this._subscribedTo = null; } }
  connectedCallback() { if (this._hass && !this._unsub) this._subscribe(); }
  body() { return `<div class="t">${esc(this._rendered ?? "…")}</div>`; }
}

/* ---------- aod-heading / aod-divider ---------- */
class AodHeading extends AodBase {
  static cardType = "aod-heading";
  static schema = [{ name: "heading", required: true, selector: { text: {} } }];
  static getStubConfig() { return { heading: "Section" }; }
  getCardSize() { return 1; }
  body(c) { return `<div class="label">${esc(c.heading)}</div>`; }
}
class AodDivider extends AodBase {
  static cardType = "aod-divider";
  static schema = [];
  static getStubConfig() { return {}; }
  getCardSize() { return 1; }
  body() { return `<div style="height:2px;background:${C.track};margin:6px 0"></div>`; }
}

/* ---------- editor (shared) ---------- */
const LABELS = {
  entity: "Entity", min: "Min", max: "Max", thresholds: "Color thresholds (list of {from, color})",
  side_entity: "Entity shown next to the ring", side_attribute: "Attribute of that entity (optional)",
  side_unit: "Unit (empty = from entity)", side_decimals: "Decimals",
  word_positive: "Word when positive", word_negative: "Word when negative", word_zero: "Word near zero",
  label: "Label (when no side entity)", attribute: "Attribute (optional)", name: "Name", icon: "Icon",
  unit: "Unit (empty = from entity)", decimals: "Decimals (empty = auto)",
  title: "Title", entities: "Entities (list of {entity, name, state_entity})", low: "Red at or below, %", warn: "Amber at or below, %",
  content: "Template", heading: "Heading",
};
class AodCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => LABELS[s.name] || s.name;
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const cfg = { ...ev.detail.value };
        Object.keys(cfg).forEach((k) => { if (cfg[k] === "" || cfg[k] === undefined) delete cfg[k]; });
        cfg.type = "custom:" + this.cardType;
        this._config = cfg;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: cfg }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = this.schema;
    this._form.data = this._config;
  }
}

customElements.define("aod-card-editor", AodCardEditor);
const CARDS = [
  [AodRing, "AOD Ring", "Ring gauge with a value next to it, for the AOD panel"],
  [AodValue, "AOD Value", "Big number with a label, for the AOD panel"],
  [AodBars, "AOD Bars", "Thin bars for battery levels, for the AOD panel"],
  [AodText, "AOD Text", "One line of templated text, for the AOD panel"],
  [AodHeading, "AOD Heading", "Small heading, for the AOD panel"],
  [AodDivider, "AOD Divider", "Thin line, for the AOD panel"],
];
window.customCards = window.customCards || [];
for (const [cls, name, description] of CARDS) {
  customElements.define(cls.cardType, cls);
  window.customCards.push({ type: cls.cardType, name, description, preview: true, documentationURL: "https://github.com/sashko2000/ha-aod-cards" });
}
console.info(`%c HA-AOD-CARDS %c ${VERSION} `, "color:#000;background:#78e19b;font-weight:bold", "color:#fff;background:#333");
