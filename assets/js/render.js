/* Builds every page from content/site.json.
   Each HTML file is a thin shell with <body data-page="key">; this script draws the banner, ticker,
   nav, sections, footer and download modal, applies the theme, and starts the animations.
   With ?preview the page waits for draft content from the admin editor instead of fetching. */
(function(){
"use strict";
var PAGE=document.body.dataset.page||'home';
var PREVIEW=/[?&]preview\b/.test(location.search)&&window.parent!==window;
var qp=location.search.match(/[?&]page=([\w-]+)/);if(PREVIEW&&qp)PAGE=qp[1];
var app=document.getElementById('app'),bg=document.getElementById('bg');
var uploads={},drift=null,driftKey='',firstRender=true,io=null;

/* ── helpers ── */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function href(u){u=String(u||'#').trim();return /^\s*javascript:/i.test(u)?'#':esc(u);}
function src(p){return esc(uploads[p]||p||'');}
function ext(u){return /^https?:/i.test(u||'')&&u.indexOf(location.host)<0;}
// light inline markup: **bold**, [text](url), line breaks
function md(s){
  return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,function(m,t,u){return'<a href="'+href(u.replace(/&amp;/g,'&'))+'"'+(ext(u)?' target="_blank" rel="noopener"':'')+'>'+t+'</a>';})
    .replace(/\n/g,'<br>');
}
function btns(list,cls){
  if(!list||!list.length)return'';
  return'<div class="cta-row '+(cls||'')+'">'+list.map(function(b){
    return'<a class="btn'+(b.style==='ghost'?' ghost':'')+'" href="'+href(b.href)+'"'+(ext(b.href)?' target="_blank" rel="noopener"':'')+'>'+esc(b.label)+'</a>';
  }).join('')+'</div>';
}
function head(s){
  if(!s.eyebrow&&!s.title&&!s.lead)return'';
  return'<div class="sec-head rev"><div>'+(s.eyebrow?'<div class="eyebrow">'+esc(s.eyebrow)+'</div>':'')+
    (s.title?'<h2 class="display">'+md(s.title)+'</h2>':'')+'</div>'+(s.lead?'<p class="lead">'+md(s.lead)+'</p>':'')+'</div>';
}
function cols(s,n){return'c'+Math.min(4,Math.max(1,+s.columns||Math.min(3,n||3)));}
function slug(s){return String(s||'').toLowerCase().trim();}
// calendar dates as UTC midnight stamps, so a schedule date never shifts with the viewer's time zone
function dayStamp(iso){var p=String(iso||'').split('-');return Date.UTC(+p[0],(+p[1]||1)-1,+p[2]||1);}
function shortDate(iso){return new Date(dayStamp(iso)).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});}

/* ── section renderers ── */
var R={
  hero:function(s){
    var text=(s.eyebrow?'<div class="eyebrow">'+esc(s.eyebrow)+'</div>':'')+'<h1 class="display">'+md(s.title)+'</h1>'+
      (s.lead?'<p class="lead">'+md(s.lead)+'</p>':'')+
      (s.tags&&s.tags.length?'<div class="tags">'+s.tags.map(function(t){return'<span>'+esc(t)+'</span>';}).join('')+'</div>':'')+btns(s.buttons);
    if(s.full)return'<section class="hero-full"><div class="wrap">'+text+'</div>'+(s.hint?'<div class="hero-hint">'+esc(s.hint)+'</div>':'')+'</section>';
    if(s.figure&&s.figure.src)return'<section class="hero"><div class="wrap hero-split"><div>'+text+'</div><figure class="rev"><img src="'+src(s.figure.src)+'" alt="'+esc(s.figure.alt)+'">'+
      (s.figure.caption?'<figcaption>'+esc(s.figure.caption)+'</figcaption>':'')+'</figure></div></section>';
    return'<section class="hero"><div class="wrap">'+text+'</div></section>';
  },
  stats:function(s){
    return'<section class="tight"><div class="wrap"><div class="stats rev">'+(s.items||[]).map(function(i){
      return'<div class="stat"><b>'+esc(i.value)+'</b><span>'+esc(i.label)+'</span></div>';}).join('')+'</div></div></section>';
  },
  cards:function(s){
    var items=s.items||[],body;
    if(s.flip){
      body=items.map(function(i,k){
        return'<div class="flip rev" tabindex="0" aria-label="'+esc(i.title)+': hover or tap to see it work"><div class="flip-inner">'+
          '<div class="face card"><div class="kicker">'+('0'+(k+1)).slice(-2)+' / '+esc(i.kicker)+'</div><h3 class="display">'+esc(i.title)+'</h3><p>'+md(i.text)+'</p><span class="hint">HOVER ↻</span></div>'+
          '<div class="face card back"><canvas data-anim="'+esc(i.anim)+'" aria-hidden="true"></canvas><span class="cap">'+esc(i.caption)+'</span></div></div></div>';
      }).join('');
    }else{
      body=items.map(function(i){
        return'<div class="card rev">'+(i.status?'<span class="status'+(/ran|live|used/i.test(i.status)?' live':'')+'">'+esc(i.status)+'</span>':'')+
          (i.shape?'<canvas class="icon" data-shape="'+esc(i.shape)+'" aria-hidden="true"></canvas>':'')+
          (i.kicker?'<div class="kicker">'+esc(i.kicker)+'</div>':'')+'<h3 class="display">'+esc(i.title)+'</h3>'+(i.text?'<p>'+md(i.text)+'</p>':'')+
          (i.href?'<a class="link" href="'+href(i.href)+'"'+(ext(i.href)?' target="_blank" rel="noopener"':'')+'>'+esc(i.linkLabel||'Open →')+'</a>':'')+'</div>';
      }).join('');
    }
    return'<section><div class="wrap">'+head(s)+'<div class="grid '+cols(s,items.length)+'">'+body+'</div>'+btns(s.buttons,'rev')+'</div></section>';
  },
  kit:function(s){
    return'<section><div class="wrap">'+head(s)+'<div class="kit">'+(s.items||[]).map(function(i){
      return'<div class="kit-item rev"><canvas data-shape="'+esc(i.shape)+'" aria-hidden="true"></canvas><div><h3 class="display">'+esc(i.label)+'</h3>'+(i.text?'<p>'+md(i.text)+'</p>':'')+'</div></div>';
    }).join('')+'</div></div></section>';
  },
  witness:function(s){
    return'<section><div class="wrap">'+head(s)+'<div class="witness rev" data-witness><div class="wg-stage"><canvas aria-label="Agent-to-agent transactions waiting at a human witness gate"></canvas></div>'+
      '<div class="wg-side"><div><div class="eyebrow" style="margin-bottom:8px;">At the gate</div><div class="wg-head">—</div></div>'+
      '<div class="wg-btns"><button class="btn small" data-ok>Witness</button><button class="btn small ghost" data-no>Reject</button></div><div class="ledger" aria-live="polite"></div></div></div></div></section>';
  },
  vault:function(s){
    var h=Object.assign({},s);
    if(s.requestHref)h.lead=(s.lead||'')+' ['+(s.requestLabel||'Request it.')+']('+s.requestHref+')';
    return'<section><div class="wrap">'+head(h)+'<div class="grid c4">'+(s.items||[]).map(function(i){
      return'<div class="card dl rev"><div><div class="kicker">'+esc(i.kind)+'</div><h3 class="display">'+esc(i.title)+'</h3></div><div><div class="meta">LOCKED · '+esc(i.meta)+'</div>'+
        '<button class="btn small" style="margin-top:12px;" data-vault="'+esc(i.src)+'" data-file="'+esc(i.file)+'" data-name="'+esc(i.kind+' — '+i.title)+'">Download</button></div></div>';
    }).join('')+'</div></div></section>';
  },
  video:function(s){
    return'<section class="tight"><div class="wrap">'+head(s)+'<div class="vid-frame rev"><video src="'+src(s.src)+'"'+(s.poster?' poster="'+src(s.poster)+'"':'')+
      ' autoplay muted loop playsinline preload="metadata" aria-label="'+esc(s.label)+'"></video>'+(s.badge?'<div class="badge">'+esc(s.badge)+'</div>':'')+'</div></div></section>';
  },
  // scroll-scrubbed video: the section is tall, the frame sticks, and the playhead follows the scroll
  scrub:function(s){
    return'<section class="scrub" data-scrub><div class="scrub-sticky"><div class="wrap scrub-grid">'+
      '<div class="scrub-copy">'+(s.eyebrow?'<div class="eyebrow">'+esc(s.eyebrow)+'</div>':'')+(s.title?'<h2 class="display">'+md(s.title)+'</h2>':'')+
      (s.lead?'<p class="lead">'+md(s.lead)+'</p>':'')+btns(s.buttons)+'</div>'+
      '<div class="vid-frame scrub-frame"><video src="'+src(s.src)+'"'+(s.poster?' poster="'+src(s.poster)+'"':'')+
      ' muted playsinline preload="auto" aria-label="'+esc(s.label)+'"></video>'+(s.badge?'<div class="badge">'+esc(s.badge)+'</div>':'')+
      '<div class="scrub-bar" aria-hidden="true"><span></span></div></div>'+
      '</div></div></section>';
  },
  // hero over the page-long film background: copy only, the film is behind it
  'film-hero':function(s){
    return'<section class="film-hero"><div class="wrap film-copy">'+(s.eyebrow?'<div class="eyebrow">'+esc(s.eyebrow)+'</div>':'')+'<h1 class="display">'+md(s.title)+'</h1>'+
      (s.lead?'<p class="lead">'+md(s.lead)+'</p>':'')+btns(s.buttons)+'</div>'+
      (s.badge?'<div class="badge film-badge">'+esc(s.badge)+'</div>':'')+'</section>';
  },
  // pinned chapters: the build's sequences on one schedule; the playhead and the install chain follow the scroll
  chapters:function(s){
    var items=s.items||[],a0=dayStamp(s.axisStart||'2025-07-28'),a1=dayStamp(s.axisEnd||'2025-11-28'),span=a1-a0;
    function pc(iso){return (Math.max(0,Math.min(span,dayStamp(iso)-a0))/span*100).toFixed(3);}
    var months=[],m=new Date(a0);m=Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,1);
    for(;m<a1;){months.push(m);var dm=new Date(m);m=Date.UTC(dm.getUTCFullYear(),dm.getUTCMonth()+1,1);}
    var axis=months.map(function(t){var p=(t-a0)/span*100;
      return'<span class="ch-month" style="left:calc(var(--lane) + 12px + (100% - var(--lane) - 12px) * '+(p/100).toFixed(4)+')">'+esc(new Date(t).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}))+'</span>';}).join('');
    var lanes=items.map(function(c,k){
      var l=pc(c.start),w=(pc(c.finish)-l).toFixed(3);
      var ins=(c.chain||[]).filter(function(x){return x.ins;}).map(function(x){return'<i class="ch-ins" data-date="'+dayStamp(x.date)+'" style="left:'+pc(x.date)+'%"></i>';}).join('');
      return'<div class="ch-lane" data-lane="'+k+'" style="--c:'+esc(c.color)+'"><span class="ch-lane-name">'+esc(c.name)+'</span><div class="ch-track">'+
        '<span class="ch-bar" style="left:'+l+'%;width:'+w+'%"></span>'+
        '<span class="ch-fill" data-start="'+dayStamp(c.start)+'" data-finish="'+dayStamp(c.finish)+'" style="left:'+l+'%;background:'+esc(c.color)+'"></span>'+ins+'</div></div>';
    }).join('');
    var panels=items.map(function(c,k){
      var chain=(c.chain||[]).map(function(x){
        return'<li data-date="'+dayStamp(x.date)+'"'+(x.ins?' class="ins"':'')+'><span class="d">'+esc(shortDate(x.date))+'</span><span>'+md(x.label)+'</span></li>';}).join('');
      return'<article class="ch-panel" data-panel="'+k+'" data-name="'+esc(c.title||c.name)+'">'+
        '<div class="ch-kicker"><i style="background:'+esc(c.color)+'"></i>Sequence '+(k+1)+' of '+items.length+'</div>'+
        '<h3 class="display">'+esc(c.title||c.name)+'</h3>'+
        '<p class="ch-meta">'+esc(shortDate(c.start))+' – '+esc(shortDate(c.finish))+', 2025'+(c.days?' · '+esc(c.days)+' work days':'')+'</p>'+
        (c.text?'<p>'+md(c.text)+'</p>':'')+
        '<ol class="chain">'+chain+'</ol></article>';
    }).join('');
    return'<section class="chapters" data-chapters data-axis-start="'+esc(s.axisStart||'2025-07-28')+'" data-axis-end="'+esc(s.axisEnd||'2025-11-28')+'" style="--n:'+Math.max(1,items.length)+'" aria-label="'+esc(s.title||'Build sequence')+'"><div class="ch-sticky"><div class="wrap ch-grid">'+
      '<div class="ch-main">'+(s.eyebrow?'<div class="eyebrow">'+esc(s.eyebrow)+'</div>':'')+
      (s.title?'<h2 class="display">'+md(s.title)+'</h2>':'')+(s.lead?'<p class="lead">'+md(s.lead)+'</p>':'')+
      '<div class="ch-timeline" style="--lane:150px">'+
        '<div class="ch-axis" aria-hidden="true">'+axis+'</div>'+
        lanes+
        '<span class="ch-playhead" aria-hidden="true"></span></div>'+
      '<p class="ch-clock" aria-live="polite">'+esc(s.note||'Planned dates')+'</p></div>'+
      '<div class="ch-side">'+panels+'</div>'+
      '</div></div></section>';
  },
  // chapter opener: one shared header for every part of the single-page story (the shell adds the id)
  chapter:function(s){
    return'<section class="chapter"><div class="wrap">'+(s.eyebrow?'<div class="eyebrow">'+esc(s.eyebrow)+'</div>':'')+
      '<h2 class="display chapter-title">'+md(s.title)+'</h2>'+(s.lead?'<p class="lead chapter-lead">'+md(s.lead)+'</p>':'')+'</div></section>';
  },
  roadmap:function(s){
    var L={done:'✓ Done',now:'● Now',next:'○ Next'};
    return'<section><div class="wrap">'+head(s)+'<div class="roadmap rev">'+(s.items||[]).map(function(i){
      return'<div class="rm '+esc(i.status)+'"><b>'+(L[i.status]||esc(i.status))+'</b><h3 class="display">'+esc(i.label)+'</h3></div>';}).join('')+'</div>'+btns(s.buttons,'rev')+'</div></section>';
  },
  skills:function(s){
    var f=['All'].concat(s.filters||[]);
    return'<section class="tight"><div class="wrap">'+head(s)+'<div class="chips" role="group" aria-label="Filter">'+f.map(function(x,k){
      return'<button class="chip" aria-pressed="'+(k?'false':'true')+'" data-f="'+esc(k?slug(x):'all')+'">'+esc(x)+'</button>';}).join('')+'</div>'+
      '<div class="grid c3">'+(s.items||[]).map(function(i){var tags=i.tags||[];
        return'<div class="card skill rev" data-tags="'+esc(tags.map(slug).join(' '))+'"><div><div class="kicker">'+esc(tags.join(' · '))+'</div><h3 class="display" style="margin-top:12px;">'+esc(i.name)+'</h3><p>'+md(i.text)+'</p></div>'+
          '<a class="btn small" href="'+href(i.file)+'" download>'+esc(i.button||'Download .zip')+'</a></div>';}).join('')+'</div></div></section>';
  },
  steps:function(s){
    var items=s.items||[];
    return'<section><div class="wrap">'+head(s)+'<div class="grid steps '+cols(s,items.length)+'">'+items.map(function(i,k){
      return'<div class="card rev"><b>'+(k+1)+'</b><h3 class="display">'+esc(i.title)+'</h3><p>'+md(i.text)+'</p></div>';}).join('')+'</div>'+
      (s.note?'<p class="note rev">'+md(s.note)+'</p>':'')+'</div></section>';
  },
  issues:function(s){
    var items=(s.items||[]).slice().sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
    var list=items.length?items.map(function(i){
      var d=i.date?new Date(i.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
      return'<a class="issue rev" href="'+href(i.url)+'" target="_blank" rel="noopener"><div class="no">Issue '+esc(i.no)+'</div><div><h3 class="display">'+esc(i.title)+'</h3><div class="meta">'+esc([i.track,d].filter(Boolean).join(' · '))+'</div></div><div class="go">Read →</div></a>';
    }).join(''):'<div class="empty">'+md(s.empty||'Nothing here yet.')+'</div>';
    return'<section class="tight"><div class="wrap">'+head(s)+list+btns(s.buttons)+'</div></section>';
  },
  text:function(s){
    var paras=String(s.body||'').split(/\n\s*\n/).filter(Boolean).map(function(p){return'<p>'+md(p)+'</p>';}).join('');
    return'<section><div class="wrap">'+head(s)+'<div class="text-body rev">'+paras+'</div>'+btns(s.buttons,'rev')+'</div></section>';
  },
  gallery:function(s){
    return'<section><div class="wrap">'+head(s)+'<div class="gallery">'+(s.items||[]).map(function(i){
      return'<figure class="rev"><img src="'+src(i.src)+'" alt="'+esc(i.alt)+'" loading="lazy">'+(i.caption?'<figcaption>'+esc(i.caption)+'</figcaption>':'')+'</figure>';}).join('')+'</div></div></section>';
  },
  buttons:function(s){return'<section class="tight"><div class="wrap">'+head(s)+btns(s.items,'rev')+'</div></section>';}
};

/* ── page shell ── */
function shell(data,page){
  var site=data.site||{},t=site.ticker||{},f=site.footer||{},out='';
  // the 4D film behind every page (its poster shows under reduced motion)
  if(site.film&&site.film.src){
    out+='<div class="film-bg" aria-hidden="true"'+(site.film.poster?' style="background-image:url(&quot;'+src(site.film.poster)+'&quot;)"':'')+'><video src="'+src(site.film.src)+'"'+
      (site.film.poster?' poster="'+src(site.film.poster)+'"':'')+' muted playsinline preload="auto"></video><div class="film-scrim"></div></div>';
  }
  if(page.banner)out+='<div class="banner" role="note"><span class="pulse-dot"></span>'+esc(page.banner)+'</div>';
  if(t.show!==false&&(t.items||[]).length){
    var run='<span class="k">'+esc(t.label)+'</span>'+t.items.map(function(x){return'<span>'+esc(x)+'</span>';}).join('');
    out+='<a class="ticker" href="'+href(t.href||'#')+'" aria-label="'+esc(t.label)+'"><div class="ticker-track" aria-hidden="true">'+run+run+'</div></a>';
  }
  out+='<header class="nav"><a class="brand" href="index.html"><span class="brand-mark">'+esc(site.mark)+'</span><span class="brand-name">'+esc(site.brand)+'</span></a>'+
    '<button class="nav-toggle" aria-expanded="false" aria-controls="nav-links">Menu</button><ul class="nav-links" id="nav-links">'+
    (site.nav||[]).map(function(n){return'<li><a href="'+href(n.href)+'"'+(n.href===page.file?' aria-current="page"':'')+'>'+esc(n.label)+'</a></li>';}).join('')+'</ul></header>';
  out+='<main>'+(page.sections||[]).map(function(s,i){
    if(s.hidden||!R[s.type])return'';
    var html=R[s.type](s);
    return html.replace(/^<section/,'<section data-si="'+i+'"'+(s.id?' id="'+esc(s.id)+'"':''));
  }).join('')+'</main>';
  out+='<footer class="foot"><div class="wrap foot-grid"><div>'+(site.tagline?'<div class="tagline">'+esc(site.tagline)+'</div>':'')+
    '<div class="brand-name" style="margin-bottom:10px;">'+esc(site.brand)+'</div><small class="cred">'+md(f.cred)+'</small>'+
    ((f.links||[]).length?'<div class="foot-links">'+f.links.map(function(l){return'<a href="'+href(l.href)+'"'+(ext(l.href)?' target="_blank" rel="noopener"':'')+'>'+esc(l.label)+'</a>';}).join('')+'</div>':'')+
    '</div><small class="no-copy">'+md(String(f.legal||'').replace('{year}',new Date().getFullYear()))+'</small></div></footer>';
  out+='<div class="modal" id="vault" role="dialog" aria-modal="true" aria-labelledby="vault-title"><form class="modal-box"><div class="eyebrow" style="margin-bottom:10px;">Password required</div>'+
    '<h3 class="display" id="vault-title" data-title>Download</h3><label for="vault-pw">Password</label><input id="vault-pw" type="password" autocomplete="off" spellcheck="false">'+
    '<div class="modal-msg" role="status"></div><div class="modal-actions"><button class="btn" type="submit">Unlock &amp; download</button><button class="btn ghost" type="button" data-close>Cancel</button></div></form></div>';
  return out;
}

/* ── theme ── */
function lum(hex){var h=String(hex||'').replace('#','');if(h.length===3)h=h.split('').map(function(c){return c+c;}).join('');var n=parseInt(h,16);
  if(isNaN(n))return .5;var c=[n>>16&255,n>>8&255,n&255].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function theme(site){
  var c=(site.theme||{}).colors||{},root=document.documentElement.style;
  ['bg','surface','ink','muted','line','accent'].forEach(function(k){if(c[k])root.setProperty('--'+k,c[k]);});
  root.setProperty('--on-accent',lum(c.accent)>.45?'#111111':'#ffffff');
  var m=document.querySelector('meta[name="theme-color"]');if(m&&c.bg)m.content=c.bg;
}

/* ── scroll-scrubbed video ── */
var scrubOnScroll=null,scrubRaf=0,scrubPaints=[];
function initScrub(){
  if(scrubOnScroll){window.removeEventListener('scroll',scrubOnScroll);window.removeEventListener('resize',scrubOnScroll);scrubOnScroll=null;}
  scrubPaints=[];
  var secs=app.querySelectorAll('[data-scrub]');if(!secs.length)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    secs.forEach(function(sec){var v=sec.querySelector('video');if(v){v.loop=true;v.muted=true;v.setAttribute('autoplay','');v.play().catch(function(){});}});
    return;
  }
  secs.forEach(function(sec){
    var v=sec.querySelector('video'),bar=sec.querySelector('.scrub-bar span');if(!v)return;
    v.pause();
    var target=-1;
    function paint(){
      var r=sec.getBoundingClientRect(),travel=sec.offsetHeight-window.innerHeight;
      var p=travel>0?Math.min(1,Math.max(0,-r.top/travel)):0;
      if(bar)bar.style.width=(p*100).toFixed(2)+'%';
      if(v.duration&&isFinite(v.duration)){var t=p*v.duration;if(Math.abs(t-target)>0.02&&v.readyState>=2){target=t;v.currentTime=t;}}
    }
    scrubPaints.push(paint);
    v.addEventListener('loadedmetadata',paint);
    v.addEventListener('seeked',function(){target=v.currentTime;});
  });
  scrubOnScroll=function(){if(!scrubRaf)scrubRaf=requestAnimationFrame(function(){scrubRaf=0;scrubPaints.forEach(function(f){f();});});};
  window.addEventListener('scroll',scrubOnScroll,{passive:true});window.addEventListener('resize',scrubOnScroll);scrubOnScroll();
}

/* ── pinned chapters (GSAP ScrollTrigger) ── */
// Desktop with motion only. Elsewhere the section stays a plain stacked list with every step shown.
var chapterCtx=null;
function initChapters(){
  if(chapterCtx){chapterCtx.revert();chapterCtx=null;}
  var secs=app.querySelectorAll('[data-chapters]');
  if(!secs.length||!window.gsap||!window.ScrollTrigger)return;
  if(matchMedia('(max-width: 760px)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  gsap.registerPlugin(ScrollTrigger);
  chapterCtx=gsap.context(function(){
    secs.forEach(function(sec){
      sec.classList.add('is-scrub');
      var a0=dayStamp(sec.dataset.axisStart),a1=dayStamp(sec.dataset.axisEnd),span=a1-a0;
      var n=sec.querySelectorAll('.ch-panel').length;
      var panels=[].slice.call(sec.querySelectorAll('.ch-panel'));
      var lanes=[].slice.call(sec.querySelectorAll('.ch-lane'));
      var fills=[].slice.call(sec.querySelectorAll('.ch-fill'));
      var steps=[].slice.call(sec.querySelectorAll('.chain li'));
      var marks=[].slice.call(sec.querySelectorAll('.ch-ins'));
      var clock=sec.querySelector('.ch-clock'),last=-1;
      function paint(p){
        var cur=a0+p*span;
        sec.style.setProperty('--p',p.toFixed(4));
        fills.forEach(function(f){
          var s=+f.dataset.start,e=+f.dataset.finish,c=Math.min(Math.max(cur,s),e);
          f.style.width=((c-s)/span*100).toFixed(3)+'%';
        });
        steps.forEach(function(li){li.classList.toggle('done',+li.dataset.date<=cur);});
        marks.forEach(function(m){m.classList.toggle('done',+m.dataset.date<=cur);});
        var k=Math.min(n-1,Math.floor(p*n));
        if(k!==last){
          last=k;
          panels.forEach(function(el,i){el.classList.toggle('on',i===k);});
          lanes.forEach(function(el,i){el.classList.toggle('on',i===k);});
        }
        if(clock)clock.textContent='Planned '+new Date(cur).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})+' · '+(panels[k]?panels[k].dataset.name:'');
      }
      ScrollTrigger.create({trigger:sec,start:'top top',end:'bottom bottom',
        onUpdate:function(self){paint(self.progress);},
        onRefresh:function(self){paint(self.progress);}});
    });
  },app);
}

/* ── page-long 4D film (GSAP ScrollTrigger) ── */
// One film behind the whole page: its playhead follows the scroll from top to bottom, and the frame slowly pans.
var filmCtx=null;
function initFilm(){
  if(filmCtx){filmCtx.revert();filmCtx=null;}
  var bgEl=app.querySelector('.film-bg');
  if(!bgEl||!window.gsap||!window.ScrollTrigger)return;
  var v=bgEl.querySelector('video');
  if(!v)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){v.remove();return;}
  gsap.registerPlugin(ScrollTrigger);
  filmCtx=gsap.context(function(){
    v.pause();
    var target=-1,state={p:0};
    function seek(){
      if(!v.duration||!isFinite(v.duration)||v.readyState<2)return;
      var t=state.p*v.duration;
      if(Math.abs(t-target)>0.03){target=t;v.currentTime=t;}
    }
    v.addEventListener('loadedmetadata',seek);
    v.addEventListener('seeked',function(){target=v.currentTime;});
    gsap.to(state,{p:1,ease:'none',onUpdate:seek,
      scrollTrigger:{trigger:app,start:'top top',end:'bottom bottom',scrub:0.8}});
    gsap.fromTo(bgEl.querySelector('video'),{scale:1.04,xPercent:0,yPercent:0},
      {scale:1.14,xPercent:-3,yPercent:-2,ease:'none',
       scrollTrigger:{trigger:app,start:'top top',end:'bottom bottom',scrub:0.8}});
    seek();
  },app);
}

/* ── nav: highlight the chapter in view ── */
function initNavSpy(){
  var links=[].slice.call(app.querySelectorAll('.nav-links a[href^="#"]'));
  if(!links.length||!('IntersectionObserver' in window))return;
  var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;
    links.forEach(function(a){a.removeAttribute('aria-current');});
    var a=map[e.target.id];if(a)a.setAttribute('aria-current','true');
  });},{rootMargin:'-45% 0px -50% 0px'});
  Object.keys(map).forEach(function(id){var el=document.getElementById(id);if(el)spy.observe(el);});
}

/* ── mount ── */
function mount(data){
  var page=(data.pages||{})[PAGE];
  if(!page){app.innerHTML='<main><section><div class="wrap"><h1 class="display">Page not found.</h1><p class="lead"><a href="index.html">Home</a></p></div></section></main>';return;}
  var site=data.site||{};
  theme(site);
  if(!PREVIEW){document.title=page.title||site.brand||'';var d=document.querySelector('meta[name="description"]');if(d)d.content=page.description||'';}
  app.innerHTML=shell(data,page);

  // icons + card/witness animations
  var line=getComputedStyle(document.documentElement).getPropertyValue('--line').trim();
  app.querySelectorAll('canvas[data-shape]').forEach(function(c){Shapes.icon(c,c.dataset.shape,line);});
  if(window.CardAnims)CardAnims.init(app);
  if(window.Witness)app.querySelectorAll('[data-witness]').forEach(Witness.init);
  initScrub();
  initChapters();
  initFilm();
  initNavSpy();

  // reveal on scroll
  if(io)io.disconnect();
  if(PREVIEW||matchMedia('(prefers-reduced-motion: reduce)').matches)app.querySelectorAll('.rev').forEach(function(el){el.classList.add('vis');});
  else{io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('vis');io.unobserve(e.target);}});},{threshold:.08});
    app.querySelectorAll('.rev').forEach(function(el){io.observe(el);});}

  // floating objects: restart only when the background settings or hero mode change
  var first=(page.sections||[]).filter(function(s){return!s.hidden;})[0],hero=!!(first&&first.type==='hero'&&first.full);
  var filmHero=!!(first&&first.type==='film-hero');
  // with the page film behind, the floating objects stop; otherwise they run as before
  var filmOn=!!app.querySelector('.film-bg');
  document.body.classList.toggle('film-on',filmOn);
  if(filmOn){if(drift){drift.stop();drift=null;driftKey='';}}
  else{
    var key=JSON.stringify(site.background||{})+hero;
    if(key!==driftKey){if(drift)drift.stop();driftKey=key;drift=Drift.start(bg,site.background,{hero:hero});}
    else if(drift)drift.recolor();
  }

  // dark-to-light intro on the landing hero (text or film)
  if((hero||filmHero)&&firstRender&&!PREVIEW&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    var v=document.createElement('div');v.className='intro-veil';document.body.appendChild(v);
    requestAnimationFrame(function(){requestAnimationFrame(function(){v.classList.add('gone');});});
    setTimeout(function(){v.remove();},3000);
  }
  firstRender=false;
  if(location.hash&&!PREVIEW){var el=document.getElementById(location.hash.slice(1));if(el)setTimeout(function(){el.scrollIntoView();},50);}
}

/* ── interactions (delegated, survive re-renders) ── */
document.addEventListener('click',function(e){
  var t=e.target;
  var tog=t.closest('.nav-toggle');
  if(tog){var l=document.getElementById('nav-links'),o=l.classList.toggle('open');tog.setAttribute('aria-expanded',o);return;}
  var chip=t.closest('.chip');
  if(chip){var wrap=chip.closest('section'),f=chip.dataset.f;
    wrap.querySelectorAll('.chip').forEach(function(c){c.setAttribute('aria-pressed',c===chip);});
    wrap.querySelectorAll('.skill').forEach(function(k){k.hidden=f!=='all'&&(' '+k.dataset.tags+' ').indexOf(' '+f+' ')<0;});return;}
  var vb=t.closest('[data-vault]');if(vb){openVault(vb);return;}
  if(t.closest('[data-close]')||t.id==='vault'){closeVault();return;}
  if(PREVIEW){
    var a=t.closest('a');if(a){e.preventDefault();var h=a.getAttribute('href')||'';if(/^[\w-]+\.html/.test(h))parent.postMessage({type:'sh-nav',file:h.split('#')[0]},location.origin);}
    var sec=t.closest('section[data-si]');if(sec)parent.postMessage({type:'sh-select',index:+sec.dataset.si},location.origin);
  }
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeVault();});

/* Password-protected downloads.
   Each PDF is stored AES-256-GCM encrypted (salt16 | iv12 | ciphertext). The key is derived from the
   password in the browser, so the password is never in the source. */
var current=null,lastFocus=null,cachedPw=null;
function openVault(btn){
  var m=document.getElementById('vault');if(!m)return;
  current=btn;lastFocus=btn;m.querySelector('[data-title]').textContent=btn.dataset.name;
  var msg=m.querySelector('.modal-msg');msg.textContent='';msg.className='modal-msg';
  var inp=m.querySelector('input');inp.value=cachedPw||'';m.classList.add('open');setTimeout(function(){inp.focus();},30);
}
function closeVault(){var m=document.getElementById('vault');if(m&&m.classList.contains('open')){m.classList.remove('open');if(lastFocus)lastFocus.focus();}}
document.addEventListener('submit',function(e){
  if(!e.target.closest('#vault'))return;
  e.preventDefault();
  var m=document.getElementById('vault'),inp=m.querySelector('input'),msg=m.querySelector('.modal-msg'),pw=inp.value.trim();if(!pw||!current)return;
  msg.textContent='Unlocking…';msg.className='modal-msg';
  decrypt(current.dataset.vault,pw).then(function(buf){
    cachedPw=pw;
    var url=URL.createObjectURL(new Blob([buf],{type:'application/pdf'})),a=document.createElement('a');
    a.href=url;a.download=current.dataset.file;document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},4000);
    msg.textContent='Downloaded. Thanks for looking.';setTimeout(closeVault,1200);
  }).catch(function(err){
    msg.textContent=err&&err.name==='OperationError'?'Wrong password.':'Could not load the file. Try again.';msg.className='modal-msg bad';inp.select();
  });
});
function decrypt(path,pw){
  return fetch(path).then(function(r){if(!r.ok)throw new Error('fetch');return r.arrayBuffer();}).then(function(buf){
    var salt=buf.slice(0,16),iv=buf.slice(16,28),ct=buf.slice(28),enc=new TextEncoder();
    return crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']).then(function(base){
      return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
    }).then(function(key){return crypto.subtle.decrypt({name:'AES-GCM',iv:iv},key,ct);});
  });
}

/* ── load ── */
if(PREVIEW){
  document.body.classList.add('preview');
  window.addEventListener('message',function(e){
    if(e.origin!==location.origin||!e.data||e.data.type!=='sh-preview')return;
    uploads=e.data.uploads||{};
    var y=window.scrollY;mount(e.data.data);window.scrollTo(0,y);
    if(e.data.focus!=null){var s=app.querySelector('section[data-si="'+e.data.focus+'"]');if(s)s.scrollIntoView({block:'center'});}
  });
  parent.postMessage({type:'sh-ready',page:PAGE},location.origin);
}else{
  fetch('content/site.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();}).then(mount)
    .catch(function(){app.innerHTML='<main><section><div class="wrap"><h1 class="display">Could not load this page.</h1><p class="lead">Refresh to try again.</p></div></section></main>';});
}
})();
