/* THE SAMPLE REVIEWS. Every client, job, bidder and dollar here is made up.
   cost   what the missing work is worth, a made-up estimate
   cells  one per bidder: in, out, ns (not said), x (extra, another trade already has it) */
const SAMPLES = [
  { id: "electrical", tab: "Electrical", client: "Fernhollow Builders", job: "School addition, 22,000 SF",
    head: "The low bid isn’t low", trade: "Electrical and fire alarm",
    lead: "Bidder C came in $22,100 under Bidder A. Put the same work in all three and A is lowest, by $17,800. Nobody has the trench or the utility company’s charges.",
    bids: [612000, 655500, 589900],
    rows: [
      ["Power and lighting", 0, "in", "in", "in"],
      ["Fire alarm panel and devices", 48500, "in", "in", "out"],
      ["Conduit for the fire alarm", 14200, "out", "in", "out"],
      ["Trench and backfill", 11800, "out", "out", "out"],
      ["Utility company charges", 8000, "out", "out", "out"],
      ["Wiring to duct smoke detectors", 5200, "out", "in", "out"],
      ["Lighting controls programming", 7400, "ns", "in", "out"],
      ["Temporary power", 9600, "in", "in", "ns"],
      ["Generator start-up and load test", 6900, "in", "ns", "ns"],
      ["Off-hours shutdowns", 6500, "ns", "in", "ns"],
      ["Data cabling", 16000, "", "", "x"]
    ],
    ask: [["All three", "What’s your number for trench and backfill? Who pays the utility company?"],
      ["Bidder A", "Can you add the fire alarm conduit and the wiring to the duct detectors? Is controls programming in? Are the off-hours shutdowns?"],
      ["Bidder B", "Is the generator load test in your number?"],
      ["Bidder C", "Price the whole fire alarm system, please. Take the data cabling out, the technology vendor has it. Do you have temporary power, the load test and the shutdowns?"]],
    memo: "Hold the award until A and C answer. If the shutdowns and the programming aren’t in A’s number, A goes to $665,100, and that’s still under B. Give trench and backfill to the sitework sub if that price is better, but give it to somebody by name." },
  { id: "drywall", tab: "Drywall", client: "Quarry Lane Contracting", job: "Clinic fit-out, 8,400 SF",
    head: "The low bid holds up", trade: "Drywall and framing",
    lead: "Bidder A is still the lowest once the missing work goes back in, even if everything they didn’t mention turns out to be missing too. Patching after the other trades belongs to nobody yet.",
    bids: [186400, 214900, 198750],
    rows: [
      ["Framing, board and tape", 0, "in", "in", "in"],
      ["Firestopping at rated walls", 9800, "out", "in", "out"],
      ["Patching after other trades", 3500, "out", "out", "out"],
      ["Level 5 finish in the corridor", 6300, "ns", "in", "out"],
      ["Setting access panels", 2100, "ns", "in", "ns"],
      ["Blocking in the walls", 4600, "in", "in", "ns"],
      ["Addendum 2, three exam rooms", 12900, "in", "in", "ns"],
      ["Lifts and scaffold", 0, "in", "in", "in"],
      ["Ceiling grid", 8700, "", "x", ""]
    ],
    ask: [["All three", "What’s your number to come back and patch after the other trades?"],
      ["Bidder A", "Is the Level 5 finish in? Do you set the access panels? Can you add firestopping?"],
      ["Bidder B", "Take the ceiling grid out, please. The ceiling sub has it."],
      ["Bidder C", "Did you price addendum 2? Is the blocking in?"]],
    memo: "A is the one to talk to first. Get firestopping and patching in writing before the contract goes out. B gets within $1,600 of A if A left out the finish and the panels, so ask before you call it." },
  { id: "sitework", tab: "Sitework", client: "Pell Meadow Construction", job: "14 apartments, 3 acres",
    head: "The high bid costs the least", trade: "Sitework and utilities",
    lead: "Bidder C has the biggest number on the front page and the smallest one after leveling. A and B both leave out rock, and all three leave out the police details.",
    bids: [428000, 397500, 441200],
    rows: [
      ["Earthwork and utilities", 0, "in", "in", "in"],
      ["Rock removal", 35000, "out", "out", "in"],
      ["Hauling off unsuitable soil", 22000, "out", "out", "ns"],
      ["Police details", 9000, "out", "out", "out"],
      ["Dewatering", 12000, "ns", "out", "in"],
      ["Upkeep of erosion controls", 8500, "in", "out", "in"],
      ["Addendum 1, storm chambers", 27500, "in", "ns", "in"],
      ["Winter conditions", 10500, "ns", "out", "ns"],
      ["Striping and signs", 4800, "in", "ns", "in"],
      ["As-built survey", 3900, "in", "out", "ns"]
    ],
    ask: [["All three", "Who’s carrying the police details, and how many days?"],
      ["Bidder A", "What’s your unit price for rock? Is dewatering in? Winter conditions?"],
      ["Bidder B", "Did you see addendum 1? The storm chambers aren’t mentioned."],
      ["Bidder C", "Is unsuitable soil in your number, and up to how many yards? Is the as-built survey yours?"]],
    memo: "Rock is the swing item, and nobody knows the quantity yet. Get unit prices from all three. C stays lowest even if every open question goes against them and none goes against A." }
];
function level(s) {
  return s.bids.map((bid, b) => {
    const sum = k => s.rows.reduce((t, r) => t + (r[b + 2] === k ? r[1] : 0), 0);
    const out = sum("out"), ns = sum("ns"), x = sum("x");
    return { name: "Bidder " + "ABC"[b], bid, out, ns, x, level: bid + out - x, high: bid + out - x + ns };
  });
}

/* THE SAMPLE SCHEDULES. days = working days, after = the tasks that must finish first, by position from 0.
   Dates, float and the critical path are worked out from these, never typed in. Durations are made up. */
const DAYS_OFF = ["2027-01-01", "2027-05-31", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"];
const SCHEDULES = [
  { id: "buyout", tab: "Buyout", job: "School addition, electrical", start: "2027-01-11", tick: 4,
    head: "Every week before award is a week on the switchgear",
    say: "This is where a bid review earns its keep. The review takes three days. The switchgear takes months, and it can’t start until somebody signs.",
    tasks: [
      ["Bid review", 3, []], ["Bidders answer the questions", 4, [0]], ["Scope interviews", 3, [1]],
      ["Award approved", 5, [2]], ["Contract signed", 5, [3]], ["Switchgear submittal", 10, [4]],
      ["Engineer reviews it", 10, [5]], ["Switchgear built and shipped", 80, [6]], ["Fire alarm drawings", 15, [4]],
      ["Fire marshal review", 20, [8]], ["Rough-in", 45, [4]], ["Fire alarm devices", 15, [9, 10]],
      ["Set and connect the gear", 8, [7]], ["Test and energize", 5, [12, 11]] ] },
  { id: "fitout", tab: "Clinic fit-out", job: "Clinic fit-out, 8,400 SF", start: "2027-02-01", tick: 2,
    head: "Casework has to be ordered on day one",
    say: "The doors and casework aren’t on the critical path, but they only have two days of slack. Order them a week late and they run the job.",
    tasks: [
      ["Demolition", 5, []], ["Layout and top track", 3, [0]], ["Overhead ducts, pipe and conduit", 15, [1]],
      ["Wall framing", 8, [1]], ["In-wall rough and blocking", 10, [3]], ["Rough inspections", 2, [2, 4]],
      ["Hang, tape and sand", 12, [5]], ["Firestopping", 3, [6]], ["Ceiling grid", 6, [7]], ["Paint", 7, [6]],
      ["Doors and casework, order to delivery", 45, []], ["Install doors and casework", 8, [9, 10]],
      ["Flooring", 6, [9]], ["Devices, trim and ceiling tile", 6, [8, 11]], ["Punch list and final inspections", 5, [12, 13]] ] },
  { id: "lookahead", tab: "Three weeks", job: "14 apartments, sitework", start: "2027-04-05", tick: 1,
    head: "Three weeks a super can carry in a pocket",
    say: "Same math, small enough for the Monday meeting. The storm line runs the job. The water service has room to move.",
    tasks: [
      ["Erosion controls in", 2, []], ["Strip the topsoil", 2, [0]], ["Dig for the storm chambers", 4, [1]],
      ["Stone and chambers", 3, [2]], ["Engineer looks before backfill", 1, [3]], ["Backfill the chambers", 3, [4]],
      ["Police detail and road cut", 1, [1]], ["Water service", 3, [6]], ["Pressure test the water", 1, [7]] ] }
];
function plan(s) {
  const t = s.tasks.map(([name, days, after]) => ({ name, days, after })), n = t.length, left = t.map(() => null);
  const early = i => { const k = t[i]; if (k.es === undefined) { k.es = Math.max(0, ...k.after.map(a => early(a))); k.ef = k.es + k.days; } return k.ef; };
  t.forEach((_, i) => early(i)); const end = Math.max(...t.map(k => k.ef));
  const late = i => { if (left[i] === null) { const next = t.map((k, j) => k.after.includes(i) ? j : -1).filter(j => j >= 0); left[i] = next.length ? Math.min(...next.map(j => late(j) - t[j].days)) : end; } return left[i]; };
  t.forEach((k, i) => { k.float = late(i) - k.ef; });
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const work = [], d = new Date(...s.start.split("-").map((v, i) => i === 1 ? v - 1 : +v), 12);
  while (work.length < end) { if (d.getDay() % 6 && !DAYS_OFF.includes(iso(d))) work.push(new Date(d)); d.setDate(d.getDate() + 1); }
  t.forEach(k => { k.from = work[k.es]; k.to = work[k.ef - 1]; });
  return { tasks: t, end, work };
}
if (typeof module !== "undefined") module.exports = { SAMPLES, level, SCHEDULES, plan };
