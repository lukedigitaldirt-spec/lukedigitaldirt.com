/* Turns answers into a price. No page code here, so it can be tested alone.
   answers looks like { trade: "concrete", bids: "2-3", ... } */
function priceFor(settings, answers) {
  const lines = [], noChange = [];
  let total = settings.start, percent = 0, byHand = false, answered = 0, back = "";
  for (const q of settings.questions) {
    const o = q.options.find(o => o.id === answers[q.id]);
    if (!o) continue;
    answered++;
    if (o.byHand) byHand = true;
    if (o.back) back = o.back;
    if (o.percent) { percent += o.percent; lines.push({ id: q.id, label: o.label, percent: o.percent }); }
    else if (o.add) { total += o.add; lines.push({ id: q.id, label: o.label, amount: o.add }); }
    else noChange.push({ id: q.id, label: o.label });
  }
  const rush = Math.round(total * percent / 100 / 5) * 5; // to the nearest $5
  for (const l of lines) if (l.percent) l.amount = rush;
  return { start: settings.start, total: total + rush, lines, noChange, byHand, back,
           answered, done: answered === settings.questions.length };
}
const money = n => "$" + Math.round(n).toLocaleString("en-US");
if (typeof module !== "undefined") module.exports = { priceFor, money };
