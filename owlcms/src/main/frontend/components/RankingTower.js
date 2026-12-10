import { html, LitElement } from "lit";
import { stylesheetHref } from "./stylesheetHref.js";

/*******************************************************************************
 * Ranking tower: a narrow vertical ranking of the athletes in the current
 * group for the lift in progress (snatch, then clean & jerk), meant as a video
 * overlay. Each row shows rank, start number, last name, one colored marker
 * per attempt and the best lift so far.
 *
 * Uses the same data as the scoreboard (RankingTower.java extends Results):
 * the ranking is computed here from the athletes' attempts.
 *******************************************************************************/
class RankingTower extends LitElement {
  static get is() {
    return "rankingtower-template";
  }

  render() {
    const lift = this.currentLift();
    const rows = this.rankedRows(lift);
    return html`
      <link rel="stylesheet" type="text/css" .href="${stylesheetHref(this, "colors")}" />
      <link rel="stylesheet" type="text/css" .href="${stylesheetHref(this, "rankingtower")}" />
      <div class="${"wrapper " + (this.darkMode ?? "dark")}" style="${this.colorOverride ?? ""}">
        <div class="tower" style="${this.towerStyles(rows)}">
          <div class="towerHeader">
            <div class="eventlogo"></div>
            <div class="towerTitle">
              <div class="competitionName">${this.competitionName}</div>
              <div class="groupDescription">${this.groupDescription}</div>
            </div>
          </div>
          <div class="liftName" .innerHTML="${lift === "cj" ? this.t?.Clean_and_Jerk : this.t?.Snatch}"></div>
          <div class="towerRow towerHead">
            <div class="rank" .innerHTML="${this.t?.Rank ?? ""}"></div>
            <div class="startNumber"></div>
            <div class="name" .innerHTML="${this.t?.Name ?? ""}"></div>
            <div class="attempts"></div>
            <div class="best" .innerHTML="${this.t?.Best ?? ""}"></div>
          </div>
          ${rows.map(
            (r) => html`
              <div class="${"towerRow " + r.classes}">
                <div class="rank">${r.rank}</div>
                <div class="startNumber"><span>${r.startNumber}</span></div>
                <div class="name">${r.name}</div>
                <div class="attempts">
                  ${r.attempts.map((a) => html`<span class="${"attempt " + a}"></span>`)}
                </div>
                <div class="best">${r.best > 0 ? r.best : "–"}</div>
              </div>
            `
          )}
        </div>

        <!-- hidden elements required because we subclass the results page -->
        <div class="notused" style="display:none">
          <timer-element id="timer"></timer-element>
          <timer-element id="breakTimer"></timer-element>
          <decision-element id="decisions"></decision-element>
          <timer-element id="decisionSectionTimer"></timer-element>
          <timer-element id="decisionSectionBreakTimer"></timer-element>
          <timer-element id="decisionSectionStopwatch"></timer-element>
          <decision-element id="decisionSectionReferee"></decision-element>
        </div>
      </div>
    `;
  }

  static get properties() {
    return {
      competitionName: {},
      groupDescription: {},
      athletes: { type: Object },
      mode: {},
      darkMode: {},
      colorOverride: {},
      video: {},
      t: { type: Object },
      javaComponentId: {},
      stylesDir: {},
      autoVersion: {},
    };
  }

  constructor() {
    super();
    this.mode = "WAIT";
  }

  towerStyles(rows) {
    return "display: " + (this.mode === "WAIT" || rows.length === 0 ? "none" : "block");
  }

  realAthletes() {
    return (this.athletes ?? []).filter((a) => a && !a.isSpacer);
  }

  /** "sn" or "cj": the lift in progress. */
  currentLift() {
    const athletes = this.realAthletes();
    // the cell of the current (or else next) athlete tells which lift is in progress
    for (const marker of ["current", "next"]) {
      for (const a of athletes) {
        if ((a.cattempts ?? []).some((c) => (c?.className ?? "").includes(marker))) return "cj";
        if ((a.sattempts ?? []).some((c) => (c?.className ?? "").includes(marker))) return "sn";
      }
    }
    // otherwise: clean & jerk as soon as one has been attempted
    const cjStarted = athletes.some((a) =>
      (a.cattempts ?? []).some((c) => c?.liftStatus === "good" || c?.liftStatus === "fail"));
    return cjStarted ? "cj" : "sn";
  }

  static weightOf(cell) {
    const n = parseInt(String(cell?.stringValue ?? "").replace(/[()]/g, ""), 10);
    return Number.isFinite(n) ? n : 0;
  }

  /** attempt marker classes: good, fail, current, next, pending */
  static markerOf(cell) {
    const status = cell?.liftStatus ?? "empty";
    const cls = cell?.className ?? "";
    if (status === "good") return "good";
    if (status === "fail") return "fail";
    if (cls.includes("current")) return "current";
    if (cls.includes("next")) return "next";
    return "pending";
  }

  rankedRows(lift) {
    const rows = this.realAthletes().map((a) => {
      const cells = (lift === "cj" ? a.cattempts : a.sattempts) ?? [];
      let best = 0;
      let bestAttempt = 99;
      cells.forEach((c, i) => {
        if (c?.liftStatus === "good") {
          const w = RankingTower.weightOf(c);
          if (w > best || (w === best && i < bestAttempt)) {
            best = w;
            bestAttempt = i;
          }
        }
      });
      const attempts = [0, 1, 2].map((i) => RankingTower.markerOf(cells[i]));
      const done = attempts.every((m) => m === "good" || m === "fail");
      const highlight = (a.classname ?? "").includes("current") ? "current"
        : (a.classname ?? "").includes("next") ? "next" : "";
      return {
        startNumber: a.startNumber,
        name: RankingTower.lastName(a.fullName),
        attempts,
        best,
        bestAttempt,
        classes: [highlight, done && !highlight ? "done" : ""].join(" ").trim(),
      };
    });
    // best lift first; on equal weight, the one who lifted it first; then start number
    rows.sort((x, y) => y.best - x.best || x.bestAttempt - y.bestAttempt
      || (parseInt(x.startNumber, 10) || 0) - (parseInt(y.startNumber, 10) || 0));
    let rank = 0;
    rows.forEach((r) => {
      r.rank = r.best > 0 ? ++rank : "–";
    });
    return rows;
  }

  /** owlcms sends "LASTNAME Firstname"; the tower shows the last name only. */
  static lastName(fullName) {
    const s = String(fullName ?? "").trim();
    const words = s.split(/\s+/);
    const upper = words.filter((w) => w === w.toUpperCase() && /\p{L}/u.test(w));
    return upper.length > 0 ? upper.join(" ") : s;
  }
}

customElements.define(RankingTower.is, RankingTower);
