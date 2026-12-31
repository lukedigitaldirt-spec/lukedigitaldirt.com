/* The words, prices and samples on the page. The ball lives in stage.js. */
{
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
  const usd = n => "$" + Math.round(n).toLocaleString("en-US");
  const SMALL = { trade: "drywall", bids: "2-3", space: "office", region: "ct", area: "s", value: "s", when: "std" }, job = { ...SMALL };
  const Q = id => SETTINGS.questions.find(q => q.id === id);
  $$("[data-from]").forEach(b => { b.textContent = money(priceFor(SETTINGS, SMALL).total); });
  const chips = (el, names, pick) => { const box = $(el); box.innerHTML = names.map((n, i) => `<button type="button" data-i="${i}">${esc(n)}</button>`).join(""); const set = i => { box.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", k === i)); pick(i); }; box.onclick = e => { const b = e.target.closest("button"); if (b) set(+b.dataset.i); }; set(0); };

  /* ---- who's got it? ---- */
  const PAIRS = [["Drywall", "Plumbing", "Firestopping", "Drywall says the hole belongs to whoever made it. Plumbing says rated walls are drywall."], ["Electrical", "Sitework", "Trench and backfill", "Electrical priced the pipe. Sitework priced the dirt they knew about."], ["Flooring", "GC", "Floor prep", "Flooring figures the slab shows up flat. The slab never shows up flat."], ["Mechanical", "Concrete", "Equipment pads", "The unit’s on the mechanical drawings. The pad under it is on nobody’s."], ["Electrical", "Fire alarm", "Conduit for the fire alarm", "“That’s the fire alarm guy.” “That’s electrical. It’s on page two.”"]];
  chips("#pairs", PAIRS.map(p => p[2]), i => { const [a, b, gap, say] = PAIRS[i]; $("#pair").innerHTML = `<div class="one"><b>${esc(a)}</b><span>Not in our number</span></div><div class="mid"><strong>${esc(gap)}</strong></div><div class="two"><b>${esc(b)}</b><span>Not in our number</span></div><p>${esc(say)}</p>`; });

  /* ---- the price ---- */
  $("#asks").innerHTML = SETTINGS.questions.map(q => `<label for="q-${q.id}">${esc(q.ask)}<select id="q-${q.id}" data-q="${q.id}">${q.options.map(o => `<option value="${o.id}" ${job[q.id] === o.id ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select></label>`).join("");
  function price() { const p = priceFor(SETTINGS, job); $("#total").textContent = (p.byHand ? "From " : "") + money(p.total); $("#how").textContent = p.byHand ? "It’s big enough that I want to see it before I give you a firm number." : `Back in ${p.back}, counted from when I have all your files.`; $("#pay").textContent = p.byHand ? "Send my files" : "Buy it, " + money(p.total); $("#paid").textContent = ""; }
  $("#asks").onchange = e => { job[e.target.dataset.q] = e.target.value; price(); };
  $("#order").onsubmit = e => { e.preventDefault(); $("#paid").textContent = "Checkout opens here on the real site. It isn’t hooked up yet, so nothing was charged."; }; price();

  /* ---- a finished review ---- */
  const SAY = { in: "In", out: "Out", ns: "Not said", x: "Extra", "": "" }, order = [1, 0, 2];
  chips("#review-tabs", order.map(i => SAMPLES[i].tab), k => {
    const s = SAMPLES[order[k]], l = level(s), top = Math.max(...l.map(b => b.high)), low = Math.min(...l.map(b => b.level)), first = Math.min(...l.map(b => b.bid));
    $("#review").innerHTML = `<h3>${esc(s.head)}</h3><p class="lead">${esc(s.lead)}</p>
      <div class="bars">${l.map(b => `<div><b>${esc(b.name)}</b><div class="bar" style="--bid:${b.bid / top * 100}%;--add:${Math.max(0, b.level - b.bid) / top * 100}%"><i></i><i></i></div><span>${usd(b.bid)}${b.bid === first ? ", the low bid" : ""}</span><strong>${usd(b.level)}${b.level === low ? ", lowest for real" : ""}</strong></div>`).join("")}</div>
      <p class="key"><span><i></i>What they bid</span><span><i class="hot"></i>What they left out</span></p>
      <div class="cols"><table><caption class="hide">What each bidder included</caption><thead><tr><th scope="col">${esc(s.trade)}</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th></tr></thead><tbody>${s.rows.map(r => `<tr${r.slice(2).every(c => c === "out") ? ' class="none"' : ""}><th scope="row">${esc(r[0])}${r[1] ? `<small>about ${usd(r[1])}</small>` : ""}</th>${r.slice(2).map(c => `<td class="${c || "na"}">${SAY[c]}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <div><h4>The questions to send</h4>${s.ask.map(([w, t]) => `<p><b>${esc(w)}.</b> ${esc(t)}</p>`).join("")}<h4>My note to you</h4><p>${esc(s.memo)}</p></div></div>
      <p class="fine">A made-up job for ${esc(s.client)}, a made-up client. The names and dollars are samples.</p>`;
  });

  /* ---- a finished schedule ---- */
  const day = d => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  chips("#gantt-tabs", SCHEDULES.map(s => s.tab), i => {
    const s = SCHEDULES[i], p = plan(s), pct = v => v / p.end * 100, step = s.tick * 5 * (innerWidth < 700 ? 2 : 1), heads = [];
    for (let k = 0; k < p.end; k += step) if (p.end - k > step * .6) heads.push(`<span style="left:${pct(k)}%">${day(p.work[k])}</span>`);
    $("#gantt").innerHTML = `<h3>${esc(s.head)}</h3><p class="lead">${esc(s.say)}</p><div class="g" style="--w:${pct(step)}%"><div class="axis" aria-hidden="true">${heads.join("")}</div>${p.tasks.map(k => `<div class="t"><span>${esc(k.name)}<small>${day(k.from)}${k.days > 1 ? " to " + day(k.to) : ""}, ${k.float ? k.float + (k.float === 1 ? " day" : " days") + " of slack" : "no slack"}</small></span><div aria-hidden="true"><i class="${k.float ? "" : "hot"}" style="left:${pct(k.es)}%;width:${Math.max(1.2, pct(k.days))}%"></i></div></div>`).join("")}</div>
      <p class="key"><span><i class="hot"></i>No slack, a late day here moves the finish</span><span><i></i>Has slack</span></p><p class="fine">${esc(s.job)}. A made-up job, ${p.end} working days.</p>`;
  });

  /* ---- color version ---- */
  const looks = v => { document.documentElement.dataset.look = v; window.stageLook?.(v); };
  $("#look").onchange = e => { looks(e.target.value); const u = new URL(location); u.searchParams.set("color", e.target.value); try { history.replaceState(null, "", u); } catch {} };
  const asked = new URLSearchParams(location.search).get("color"); if (asked === "yellow") { $('#look [value="yellow"]').checked = true; document.documentElement.dataset.look = "yellow"; }

  /* ---- links land inside the section, not in front of it ---- */
  document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = $(a.hash); if (!t) return; e.preventDefault(); const to = t.querySelector(".inside") || t; scrollTo(0, to.getBoundingClientRect().top + scrollY + (t.id === "story" ? innerHeight * .3 : t.id === "hero" ? 0 : -innerHeight * .04)); const f = to.querySelector("h1,h2"); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } });
}
