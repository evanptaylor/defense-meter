/* =============================================================================
   THE DEFENSE METER — DATA
   -----------------------------------------------------------------------------
   Every figure here is a PUBLIC number. Nothing is real-time telemetry: the
   per-second rates are the annual appropriation spread evenly across the year
   (a "burn rate"), the way a national debt clock works. Sources are listed in
   the methodology section and in README.md.

   To update for a new fiscal year, change the toplines + unit costs below.
   Live data can be pulled from https://api.usaspending.gov (see README).
============================================================================= */

const SECONDS_PER_YEAR = 365 * 24 * 60 * 60; // 31,536,000

const VIEWS = {
  dod: {
    id: "dod",
    label: "DoD appropriation",
    sublabel: "FY2026 enacted defense appropriations bill",
    annual: 838.7e9,                 // $838.7B  (Senate/House Approps FY2026)
    note: "Enacted FY2026 Department of Defense appropriation, spread evenly across the year."
  },
  national: {
    id: "national",
    label: "Total national defense",
    sublabel: "incl. nuclear weapons & defense-related spending",
    annual: 1.0e12,                  // >$1.0T  (national-defense topline, function 050)
    note: "Broader national-defense topline (DoD + Dept. of Energy nuclear weapons + defense-related), which exceeds $1 trillion. Approximate, spread evenly across the year."
  }
};

/* ---- WHERE IT GOES: appropriation by title -------------------------------
   Approximate shares of the DoD appropriation, by the standard budget titles.
   These sum to the DoD topline ($838.7B). They are scaled proportionally when
   the "Total national defense" view is selected.                            */
const CATEGORIES = [
  { key: "om",     name: "Operation & Maintenance", blurb: "Fuel, training, repairs, bases, contractors — keeping the force running day to day.", annual: 300.0e9 },
  { key: "mp",     name: "Military Personnel",       blurb: "Pay, housing, and benefits for ~1.3 million active-duty troops.",                       annual: 185.0e9 },
  { key: "proc",   name: "Procurement",              blurb: "Buying the hardware: aircraft, ships, missiles, vehicles, ammunition.",                annual: 170.0e9 },
  { key: "rdte",   name: "Research & Development",   blurb: "Designing the next generation — RDT&E, from hypersonics to the B-21.",                 annual: 145.0e9 },
  { key: "milcon", name: "Construction & Housing",   blurb: "Building and maintaining bases, runways, and family housing.",                         annual: 18.0e9 },
  { key: "other",  name: "Defense-wide & Other",     blurb: "Defense agencies, working-capital funds, and everything else.",                        annual: 20.7e9 }
];

/* ---- WHAT IT BUYS: approximate public unit costs -------------------------
   Sourced from public DoD budget-justification ("J-book") procurement docs,
   GAO reports, and reporting. Treated as round, approximate figures.
   `tier` controls grouping; `receipt:true` items also print on the live
   "your visit, itemized" receipt.                                            */
const ITEMS = [
  { name: "Ford-class aircraft carrier", cost: 13.0e9,  unit: "ship",    tier: "big",    receipt: false },
  { name: "Columbia-class submarine",    cost: 9.4e9,   unit: "boat",    tier: "big",    receipt: false },
  { name: "B-21 Raider bomber",          cost: 700e6,   unit: "aircraft",tier: "big",    receipt: false },
  { name: "Virginia-class submarine",    cost: 4.3e9,   unit: "boat",    tier: "big",    receipt: false },
  { name: "F-35A stealth fighter",       cost: 80e6,    unit: "jet",     tier: "mid",    receipt: true  },
  { name: "M1 Abrams tank",              cost: 10e6,    unit: "tank",    tier: "mid",    receipt: false },
  { name: "Patriot PAC-3 interceptor",   cost: 4.0e6,   unit: "missile", tier: "mid",    receipt: false },
  { name: "Tomahawk cruise missile",     cost: 1.9e6,   unit: "missile", tier: "mid",    receipt: true  },
  { name: "AIM-120 air-to-air missile",  cost: 1.0e6,   unit: "missile", tier: "mid",    receipt: true  },
  { name: "Javelin anti-tank missile",   cost: 200e3,   unit: "missile", tier: "small",  receipt: true  },
  { name: "Hellfire missile",            cost: 150e3,   unit: "missile", tier: "small",  receipt: true  },
  { name: "JDAM guidance kit",           cost: 30e3,    unit: "kit",     tier: "small",  receipt: true  },
  { name: "155mm artillery shell",       cost: 3.0e3,   unit: "shell",   tier: "small",  receipt: true  },
  { name: "5.56mm rifle round",          cost: 0.45,    unit: "round",   tier: "tiny",   receipt: true  }
];

/* ---- WHERE IT LANDS: defense $ by state ----------------------------------
   DoD Office of Local Defense Community Cooperation, "Defense Spending by
   State, FY2024" (total defense spending: contracts + grants + personnel).
   Only the top-10 states are published with totals here; `spend` is $ billions.
   row/col position the state on a stylized tile-grid US map.                 */
const STATES = [
  { abbr:"AK", name:"Alaska",        row:0, col:0,  spend:null },
  { abbr:"ME", name:"Maine",         row:0, col:10, spend:null },
  { abbr:"VT", name:"Vermont",       row:1, col:9,  spend:null },
  { abbr:"NH", name:"New Hampshire", row:1, col:10, spend:null },
  { abbr:"WA", name:"Washington",    row:2, col:0,  spend:null },
  { abbr:"ID", name:"Idaho",         row:2, col:1,  spend:null },
  { abbr:"MT", name:"Montana",       row:2, col:2,  spend:null },
  { abbr:"ND", name:"North Dakota",  row:2, col:3,  spend:null },
  { abbr:"MN", name:"Minnesota",     row:2, col:4,  spend:null },
  { abbr:"WI", name:"Wisconsin",     row:2, col:5,  spend:null },
  { abbr:"MI", name:"Michigan",      row:2, col:7,  spend:null },
  { abbr:"NY", name:"New York",      row:2, col:8,  spend:null },
  { abbr:"MA", name:"Massachusetts", row:2, col:10, spend:16.6 },
  { abbr:"OR", name:"Oregon",        row:3, col:0,  spend:null },
  { abbr:"NV", name:"Nevada",        row:3, col:1,  spend:null },
  { abbr:"WY", name:"Wyoming",       row:3, col:2,  spend:null },
  { abbr:"SD", name:"South Dakota",  row:3, col:3,  spend:null },
  { abbr:"IA", name:"Iowa",          row:3, col:4,  spend:null },
  { abbr:"IL", name:"Illinois",      row:3, col:5,  spend:null },
  { abbr:"IN", name:"Indiana",       row:3, col:6,  spend:null },
  { abbr:"OH", name:"Ohio",          row:3, col:7,  spend:null },
  { abbr:"PA", name:"Pennsylvania",  row:3, col:8,  spend:24.3 },
  { abbr:"NJ", name:"New Jersey",    row:3, col:9,  spend:null },
  { abbr:"CT", name:"Connecticut",   row:3, col:10, spend:19.7 },
  { abbr:"CA", name:"California",     row:4, col:0,  spend:63.2 },
  { abbr:"UT", name:"Utah",          row:4, col:1,  spend:null },
  { abbr:"CO", name:"Colorado",      row:4, col:2,  spend:null },
  { abbr:"NE", name:"Nebraska",      row:4, col:3,  spend:null },
  { abbr:"MO", name:"Missouri",      row:4, col:4,  spend:null },
  { abbr:"KY", name:"Kentucky",      row:4, col:5,  spend:null },
  { abbr:"WV", name:"West Virginia", row:4, col:6,  spend:null },
  { abbr:"VA", name:"Virginia",      row:4, col:7,  spend:76.2 },
  { abbr:"MD", name:"Maryland",      row:4, col:8,  spend:29.7 },
  { abbr:"DE", name:"Delaware",      row:4, col:9,  spend:null },
  { abbr:"RI", name:"Rhode Island",  row:4, col:10, spend:null },
  { abbr:"AZ", name:"Arizona",       row:5, col:1,  spend:17.1 },
  { abbr:"NM", name:"New Mexico",    row:5, col:2,  spend:null },
  { abbr:"KS", name:"Kansas",        row:5, col:3,  spend:null },
  { abbr:"AR", name:"Arkansas",      row:5, col:4,  spend:null },
  { abbr:"TN", name:"Tennessee",     row:5, col:5,  spend:null },
  { abbr:"NC", name:"North Carolina",row:5, col:6,  spend:null },
  { abbr:"SC", name:"South Carolina",row:5, col:7,  spend:null },
  { abbr:"DC", name:"Washington DC", row:5, col:8,  spend:null },
  { abbr:"OK", name:"Oklahoma",      row:6, col:3,  spend:null },
  { abbr:"LA", name:"Louisiana",     row:6, col:4,  spend:null },
  { abbr:"MS", name:"Mississippi",   row:6, col:5,  spend:null },
  { abbr:"AL", name:"Alabama",       row:6, col:6,  spend:17.0 },
  { abbr:"GA", name:"Georgia",       row:6, col:7,  spend:null },
  { abbr:"HI", name:"Hawaii",        row:7, col:0,  spend:null },
  { abbr:"TX", name:"Texas",         row:7, col:3,  spend:47.4 },
  { abbr:"FL", name:"Florida",       row:7, col:7,  spend:34.8 }
];

/* ---- The Beltway cluster: top contractors by FY obligations --------------
   Approximate recent annual prime-contract obligations. Note how many of the
   biggest contractors sit within ~25 miles of the Pentagon.                  */
const CONTRACTORS = [
  { name:"Lockheed Martin",   obligations:69e9, hq:"Bethesda, MD",     beltway:true  },
  { name:"RTX (Raytheon)",    obligations:45e9, hq:"Arlington, VA",    beltway:true  },
  { name:"Boeing",            obligations:28e9, hq:"Arlington, VA",    beltway:true  },
  { name:"General Dynamics",  obligations:25e9, hq:"Reston, VA",       beltway:true  },
  { name:"Northrop Grumman",  obligations:23e9, hq:"Falls Church, VA", beltway:true  }
];

const SOURCES = [
  { label:"FY2026 enacted DoD appropriation — $838.7B", url:"https://www.appropriations.senate.gov/imo/media/doc/fy26_defense_conference_bill_summary.pdf" },
  { label:"National-defense topline over $1T — House Appropriations", url:"https://appropriations.house.gov/news/press-releases/committee-approves-fy26-defense-appropriations-act" },
  { label:"Defense Spending by State, FY2024 — DoD OLDCC", url:"https://oldcc.gov/sites/default/files/2025-11/oldcc_dsbs_fy2024_abridged_nov25.pdf" },
  { label:"U.S. personnel stationed abroad (Dec 2025) — DoD / USAFacts", url:"https://usafacts.org/articles/where-are-us-military-members-stationed-and-why/" },
  { label:"~750 overseas bases in ~80 countries — Quincy Institute", url:"https://quincyinst.org/2021/09/30/drawdown-improving-u-s-and-global-security-through-military-base-closures-abroad/" },
  { label:"U.S. military aid to Israel & the FMF program — CRS", url:"https://www.congress.gov/crs-product/RL33222" },
  { label:"Live federal award data — USASpending.gov API", url:"https://api.usaspending.gov/" }
];

/* ---- BEYOND U.S. BORDERS: the global footprint --------------------------
   Overseas basing + troops + security assistance. Troop counts are active-duty
   (DoD/DMDC, recent, approximate). FMF figures are recent annual amounts;
   wartime supplementals (e.g. Ukraine) are separate and vary year to year.   */
const GLOBAL = {
  bases: 750,            // ~750 overseas bases (Quincy Institute / Vine, 2021)
  countries: 80,         // across ~80 countries & territories
  troopsAbroad: 170000,  // ~170k active-duty abroad (DMDC, mid-2025); ~221.6k incl. civilians (Dec 2025)
  baseCostAnnual: 55e9   // ~$55B/yr estimated overseas base-structure cost (Quincy/Cato)
};

const TROOPS_ABROAD = [  // active-duty personnel, DoD/DMDC, recent (approx.)
  { country:"Japan",          troops:55000 },
  { country:"Germany",        troops:35000 },
  { country:"South Korea",    troops:26000 },
  { country:"Italy",          troops:12400 },
  { country:"United Kingdom", troops:9400  },
  { country:"Bahrain",        troops:3800  },
  { country:"Spain",          troops:3400  }
];

const SECURITY_AID = [   // Foreign Military Financing, recent annual amounts (approx.)
  { country:"Israel", amount:3.8e9, note:"FY2019–28 MOU" },
  { country:"Egypt",  amount:1.3e9, note:"since Camp David" },
  { country:"Jordan", amount:0.43e9, note:"FMF grant" },
  { country:"All other recipients", amount:4.5e9, note:"combined" }
];
