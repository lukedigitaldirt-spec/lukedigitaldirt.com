/* ==========================================================================
   SCOPEHOUND CAD & 4D TECHNICAL ANIMATION ENGINE (js/cad-engine.js)
   Zero-dependency HTML5 Canvas procedural schematics:
   1. Hero 3D Point-Cloud -> 9-Story Wireframe + Slewing Tower Crane & Radius
   2. 6-Activity Construction Operations Blueprint Simulator (SiteLogix 10-ft Grid)
   3. Connected Project Controls Dependency Constellation
   ========================================================================== */

(function () {
  'use strict';

  const COLORS = {
    amber: '#f5a623',
    amberDim: 'rgba(245, 166, 35, 0.24)',
    amberGlow: 'rgba(245, 166, 35, 0.65)',
    cyan: '#38bdf8',
    cyanDim: 'rgba(56, 189, 248, 0.22)',
    green: '#34d399',
    red: '#f87171',
    white: '#f3f5f8',
    wire: 'rgba(243, 245, 248, 0.22)',
    wireStrong: 'rgba(243, 245, 248, 0.45)',
    grid: 'rgba(255, 255, 255, 0.06)',
    muted: '#8e96a8',
    panelBg: 'rgba(9, 11, 16, 0.86)'
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Speed of one canvas animation this frame: 1 = run, 0 = hold the current picture.
  function motionRate(canvas) {
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return 0;
    // The simulator follows its own PLAY/PAUSE button, so reduced-motion visitors can still opt in.
    if (canvas.id === 'ops-blueprint-canvas') {
      return document.getElementById('ops-play-btn').textContent === 'PAUSE' ? 1 : 0;
    }
    return reducedMotion ? 0 : 1;
  }

  function setupHiDPICanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(280, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  /* ========================================================================
     1. HERO 3D POINT-CLOUD & TOWER CRANE WIREFRAME ASSEMBLY
     ======================================================================== */
  function initHeroCanvas() {
    const canvas = document.getElementById('hero-cad-canvas');
    if (!canvas) return;

    let mode = {
      showRadius: true,
      pointCloudOnly: false,
      assembly: reducedMotion ? 1 : 0,
      targetAssembly: 1,
      yaw: -0.62,
      slewAngle: 0.45,
      trolleyPos: 0.68,
      time: 0
    };

    // Build structural 3D model vertices & edges
    const points = [];
    const edges = [];

    function addLineWithPoints(p1, p2, tag, density) {
      edges.push({ a: p1, b: p2, tag: tag || 'structure' });
      const steps = density || 6;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        points.push({
          tx: p1[0] + (p2[0] - p1[0]) * t,
          ty: p1[1] + (p2[1] - p1[1]) * t,
          tz: p1[2] + (p2[2] - p1[2]) * t,
          sx: (Math.random() - 0.5) * 420,
          sy: (Math.random() - 0.5) * 340,
          sz: (Math.random() - 0.5) * 420,
          tag: tag || 'structure',
          size: Math.random() > 0.82 ? 1.9 : 1.15
        });
      }
    }

    // 10-ft SiteLogix Ground Parcel Grid (-115..115, y=0, -85..85)
    for (let gx = -110; gx <= 110; gx += 22) {
      edges.push({ a: [gx, 0, -88], b: [gx, 0, 88], tag: 'grid' });
    }
    for (let gz = -88; gz <= 88; gz += 22) {
      edges.push({ a: [-110, 0, gz], b: [110, 0, gz], tag: 'grid' });
    }
    // Perimeter fence
    addLineWithPoints([-110, 0, -88], [110, 0, -88], 'perimeter', 10);
    addLineWithPoints([110, 0, -88], [110, 0, 88], 'perimeter', 8);
    addLineWithPoints([110, 0, 88], [-110, 0, 88], 'perimeter', 10);
    addLineWithPoints([-110, 0, 88], [-110, 0, -88], 'perimeter', 8);

    // 9-Story Stepped Building Structure
    const floors = 9;
    const floorH = 15;
    for (let f = 0; f <= floors; f++) {
      const y = f * floorH;
      // Podium floors 0..3 wider, tower floors 4..9 stepped back
      const xMin = -68;
      const xMax = f <= 3 ? 42 : 16;
      const zMin = -50;
      const zMax = f <= 3 ? 46 : 24;

      // Floor slab perimeter
      if (f > 0) {
        addLineWithPoints([xMin, y, zMin], [xMax, y, zMin], 'slab', 8);
        addLineWithPoints([xMax, y, zMin], [xMax, y, zMax], 'slab', 6);
        addLineWithPoints([xMax, y, zMax], [xMin, y, zMax], 'slab', 8);
        addLineWithPoints([xMin, y, zMax], [xMin, y, zMin], 'slab', 6);
      }

      // Columns connecting f to f+1
      if (f < floors) {
        const nextMaxX = (f + 1) <= 3 ? 42 : 16;
        const nextMaxZ = (f + 1) <= 3 ? 46 : 24;
        const useXMax = Math.min(xMax, nextMaxX);
        const useZMax = Math.min(zMax, nextMaxZ);
        const colsX = [xMin, (xMin + useXMax) / 2, useXMax];
        const colsZ = [zMin, (zMin + useZMax) / 2, useZMax];
        colsX.forEach((cx) => {
          colsZ.forEach((cz) => {
            addLineWithPoints([cx, y, cz], [cx, y + floorH, cz], 'column', 3);
          });
        });
      }
    }

    // Concrete elevator core rising slightly above roof
    const coreH = floors * floorH + 14;
    const cX1 = -34, cX2 = -14, cZ1 = -20, cZ2 = 0;
    addLineWithPoints([cX1, 0, cZ1], [cX1, coreH, cZ1], 'core', 10);
    addLineWithPoints([cX2, 0, cZ1], [cX2, coreH, cZ1], 'core', 10);
    addLineWithPoints([cX2, 0, cZ2], [cX2, coreH, cZ2], 'core', 10);
    addLineWithPoints([cX1, 0, cZ2], [cX1, coreH, cZ2], 'core', 10);
    addLineWithPoints([cX1, coreH, cZ1], [cX2, coreH, cZ1], 'core', 3);
    addLineWithPoints([cX2, coreH, cZ1], [cX2, coreH, cZ2], 'core', 3);
    addLineWithPoints([cX2, coreH, cZ2], [cX1, coreH, cZ2], 'core', 3);
    addLineWithPoints([cX1, coreH, cZ2], [cX1, coreH, cZ1], 'core', 3);

    // Tower Crane Mast stationed at (58, 0, -10)
    const craneBase = [58, 0, -10];
    const mastH = 166;
    const mHalf = 4.5;
    const mastCorners = [
      [craneBase[0] - mHalf, craneBase[2] - mHalf],
      [craneBase[0] + mHalf, craneBase[2] - mHalf],
      [craneBase[0] + mHalf, craneBase[2] + mHalf],
      [craneBase[0] - mHalf, craneBase[2] + mHalf]
    ];
    mastCorners.forEach((mc) => {
      addLineWithPoints([mc[0], 0, mc[1]], [mc[0], mastH, mc[1]], 'crane', 14);
    });
    for (let my = 16; my <= mastH; my += 18) {
      addLineWithPoints([craneBase[0] - mHalf, my, craneBase[2] - mHalf], [craneBase[0] + mHalf, my, craneBase[2] + mHalf], 'crane', 2);
    }

    function project(x, y, z, w, h) {
      const cosY = Math.cos(mode.yaw);
      const sinY = Math.sin(mode.yaw);
      const rx = x * cosY - z * sinY;
      const rz = x * sinY + z * cosY;
      const pitch = 0.44;
      const py = y * Math.cos(pitch) - rz * Math.sin(pitch);
      const scale = Math.min(w, h) / 335;
      return {
        x: w * 0.50 + rx * scale,
        y: h * 0.73 - py * scale
      };
    }

    function drawCallout(ctx, anchor, dx, dy, code, label, color) {
      const ex = anchor.x + dx;
      const ey = anchor.y + dy;
      ctx.save();
      ctx.strokeStyle = color || COLORS.amber;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = color || COLORS.amber;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex + (dx >= 0 ? 14 : -14), ey);
      ctx.stroke();

      ctx.font = '600 10px "JetBrains Mono", monospace';
      const fullText = code + '  ' + label;
      const tw = ctx.measureText(fullText).width + 12;
      const bx = dx >= 0 ? ex + 14 : ex - 14 - tw;
      const by = ey - 10;

      ctx.fillStyle = COLORS.panelBg;
      ctx.fillRect(bx, by, tw, 20);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.strokeRect(bx, by, tw, 20);

      ctx.fillStyle = color || COLORS.amber;
      ctx.fillText(code, bx + 6, by + 13);
      const cw = ctx.measureText(code + '  ').width;
      ctx.fillStyle = COLORS.white;
      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.fillText(label, bx + 6 + cw, by + 13);
      ctx.restore();
    }

    // Interactive HUD buttons
    const btnSequence = document.getElementById('hud-btn-sequence');
    const btnRadius = document.getElementById('hud-btn-radius');
    const btnCloud = document.getElementById('hud-btn-cloud');
    const hudPct = document.getElementById('hero-assembly-pct');

    if (btnRadius) {
      btnRadius.addEventListener('click', () => {
        mode.showRadius = !mode.showRadius;
        btnRadius.classList.toggle('active', mode.showRadius);
      });
    }
    if (btnCloud) {
      btnCloud.addEventListener('click', () => {
        mode.pointCloudOnly = !mode.pointCloudOnly;
        btnCloud.classList.toggle('active', mode.pointCloudOnly);
      });
    }
    if (btnSequence) {
      btnSequence.addEventListener('click', () => {
        mode.assembly = reducedMotion ? 1 : 0.02;
      });
    }

    // Subtle pointer parallax
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      mode.yaw = -0.62 + nx * 0.32;
    });

    function render() {
      const { ctx, w, h } = setupHiDPICanvas(canvas);
      ctx.clearRect(0, 0, w, h);

      mode.time += 0.014 * motionRate(canvas);
      if (mode.assembly < mode.targetAssembly) {
        mode.assembly = Math.min(1, mode.assembly + 0.012 * motionRate(canvas));
      }
      const ease = 1 - Math.pow(1 - mode.assembly, 3);
      if (hudPct) {
        hudPct.textContent = Math.round(ease * 100) + '%';
      }

      mode.slewAngle = 0.55 + Math.sin(mode.time * 0.65) * 0.62;
      mode.trolleyPos = 0.58 + Math.sin(mode.time * 0.95) * 0.24;

      // 1. Draw wireframe edges once assembly > 0.35 (unless pointCloudOnly)
      if (!mode.pointCloudOnly && ease > 0.28) {
        const wireAlpha = Math.min(1, (ease - 0.28) / 0.65);
        edges.forEach((edge) => {
          const pA = project(edge.a[0], edge.a[1], edge.a[2], w, h);
          const pB = project(edge.b[0], edge.b[1], edge.b[2], w, h);
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          if (edge.tag === 'grid') {
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.09 * wireAlpha})`;
            ctx.lineWidth = 0.75;
          } else if (edge.tag === 'perimeter') {
            ctx.strokeStyle = `rgba(56, 189, 248, ${0.34 * wireAlpha})`;
            ctx.lineWidth = 1.1;
          } else if (edge.tag === 'crane') {
            ctx.strokeStyle = `rgba(245, 166, 35, ${0.55 * wireAlpha})`;
            ctx.lineWidth = 1.15;
          } else if (edge.tag === 'core') {
            ctx.strokeStyle = `rgba(243, 245, 248, ${0.36 * wireAlpha})`;
            ctx.lineWidth = 1.1;
          } else {
            ctx.strokeStyle = `rgba(243, 245, 248, ${0.20 * wireAlpha})`;
            ctx.lineWidth = 0.9;
          }
          ctx.stroke();
        });
      }

      // 2. Draw Crane Working Radius & Keep-out Zone on Ground Plane (y=0)
      const jibLen = 108;
      const counterLen = 34;
      const jibDirX = Math.cos(mode.slewAngle);
      const jibDirZ = Math.sin(mode.slewAngle);

      if (mode.showRadius && ease > 0.45) {
        const rAlpha = Math.min(1, (ease - 0.45) / 0.55);

        // Full 360 crane radius ring on ground
        ctx.save();
        ctx.beginPath();
        for (let deg = 0; deg <= 360; deg += 5) {
          const rad = (deg * Math.PI) / 180;
          const gx = craneBase[0] + Math.cos(rad) * jibLen;
          const gz = craneBase[2] + Math.sin(rad) * jibLen;
          const gp = project(gx, 0, gz, w, h);
          if (deg === 0) ctx.moveTo(gp.x, gp.y);
          else ctx.lineTo(gp.x, gp.y);
        }
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = `rgba(245, 166, 35, ${0.55 * rAlpha})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.setLineDash([]);

        // Active Slew Sector Wedge
        ctx.beginPath();
        const cGround = project(craneBase[0], 0, craneBase[2], w, h);
        ctx.moveTo(cGround.x, cGround.y);
        for (let a = mode.slewAngle - 0.28; a <= mode.slewAngle + 0.28; a += 0.05) {
          const sp = project(craneBase[0] + Math.cos(a) * jibLen, 0, craneBase[2] + Math.sin(a) * jibLen, w, h);
          ctx.lineTo(sp.x, sp.y);
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(245, 166, 35, ${0.09 * rAlpha})`;
        ctx.fill();

        // Hatched Keep-Out Exclusion Zone Polygon around Crane Base & Gate B
        const kz = [
          [38, -32],
          [86, -32],
          [86, 16],
          [38, 16]
        ];
        ctx.beginPath();
        kz.forEach((pt, idx) => {
          const kp = project(pt[0], 0, pt[1], w, h);
          if (idx === 0) ctx.moveTo(kp.x, kp.y);
          else ctx.lineTo(kp.x, kp.y);
        });
        ctx.closePath();
        ctx.fillStyle = `rgba(248, 113, 113, ${0.11 * rAlpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.62 * rAlpha})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Diagonal hatch lines inside Keep-Out Zone
        for (let hx = 42; hx <= 82; hx += 8) {
          const hp1 = project(hx, 0, -32, w, h);
          const hp2 = project(Math.max(38, hx - 16), 0, -16, w, h);
          ctx.beginPath();
          ctx.moveTo(hp1.x, hp1.y);
          ctx.lineTo(hp2.x, hp2.y);
          ctx.strokeStyle = `rgba(248, 113, 113, ${0.35 * rAlpha})`;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Draw Point-Cloud Nodes (interpolated from scatter to target)
      points.forEach((pt) => {
        const cx = pt.sx + (pt.tx - pt.sx) * ease;
        const cy = pt.sy + (pt.ty - pt.sy) * ease;
        const cz = pt.sz + (pt.tz - pt.sz) * ease;
        const sp = project(cx, cy, cz, w, h);

        if (pt.tag === 'crane') {
          ctx.fillStyle = COLORS.amber;
        } else if (pt.tag === 'perimeter') {
          ctx.fillStyle = COLORS.cyan;
        } else {
          ctx.fillStyle = mode.pointCloudOnly ? 'rgba(243,245,248,0.82)' : 'rgba(243,245,248,0.62)';
        }
        ctx.fillRect(sp.x - pt.size * 0.5, sp.y - pt.size * 0.5, pt.size, pt.size);
      });

      // 4. Draw Dynamic Slewing Crane Jib, Counter-Jib, Trolley & Hook Drop
      if (ease > 0.35) {
        const cTop = [craneBase[0], mastH, craneBase[2]];
        const apex = [craneBase[0], mastH + 20, craneBase[2]];
        const jibTip = [
          craneBase[0] - jibDirX * jibLen,
          mastH,
          craneBase[2] - jibDirZ * jibLen
        ];
        const counterTip = [
          craneBase[0] + jibDirX * counterLen,
          mastH,
          craneBase[2] + jibDirZ * counterLen
        ];
        const trolley3D = [
          craneBase[0] - jibDirX * (jibLen * mode.trolleyPos),
          mastH,
          craneBase[2] - jibDirZ * (jibLen * mode.trolleyPos)
        ];
        const hookY = 72 + Math.sin(mode.time * 1.3) * 18;
        const hook3D = [trolley3D[0], hookY, trolley3D[2]];
        const dropGround3D = [trolley3D[0], 0, trolley3D[2]];

        const pTop = project(cTop[0], cTop[1], cTop[2], w, h);
        const pApex = project(apex[0], apex[1], apex[2], w, h);
        const pJibTip = project(jibTip[0], jibTip[1], jibTip[2], w, h);
        const pCounter = project(counterTip[0], counterTip[1], counterTip[2], w, h);
        const pTrolley = project(trolley3D[0], trolley3D[1], trolley3D[2], w, h);
        const pHook = project(hook3D[0], hook3D[1], hook3D[2], w, h);
        const pDrop = project(dropGround3D[0], dropGround3D[1], dropGround3D[2], w, h);

        ctx.save();
        // Main Jib & Counter-jib
        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pCounter.x, pCounter.y);
        ctx.lineTo(pJibTip.x, pJibTip.y);
        ctx.stroke();

        // Apex mast & pendant cables
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pApex.x, pApex.y);
        ctx.moveTo(pApex.x, pApex.y);
        ctx.lineTo(pJibTip.x, pJibTip.y);
        ctx.moveTo(pApex.x, pApex.y);
        ctx.lineTo(pCounter.x, pCounter.y);
        ctx.stroke();

        // Hoist line & load block
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pTrolley.x, pTrolley.y);
        ctx.lineTo(pHook.x, pHook.y);
        ctx.stroke();

        // Projected vertical plumb line to slab/ground
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = COLORS.amberDim;
        ctx.beginPath();
        ctx.moveTo(pHook.x, pHook.y);
        ctx.lineTo(pDrop.x, pDrop.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Hook load box
        ctx.fillStyle = COLORS.amber;
        ctx.fillRect(pHook.x - 4, pHook.y - 4, 8, 8);

        // 5. Floating CAD Leader Callouts (Trunk Tools Cortex style)
        if (ease > 0.78 && w > 480) {
          drawCallout(ctx, pJibTip, -24, -26, 'CRN-01', 'RADIUS 145\'-0"', COLORS.amber);
          const pStepback = project(16, 4 * floorH, 24, w, h);
          drawCallout(ctx, pStepback, -34, -18, 'S-204', 'L5 STEPBACK SEQUENCE', COLORS.cyan);
          const pKeepOut = project(78, 0, -24, w, h);
          drawCallout(ctx, pKeepOut, 18, 22, 'LOG-03', 'KEEP-OUT & GATE B', COLORS.red);
          const pGridCorner = project(-110, 0, 88, w, h);
          drawCallout(ctx, pGridCorner, 14, 18, 'SLX-10', '10-FT SITELOGIX GRID', COLORS.cyan);
        }
        ctx.restore();
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  /* ========================================================================
     2. INTERACTIVE 6-ACTIVITY CONSTRUCTION OPERATIONS BLUEPRINT SIMULATOR
     ======================================================================== */
  const ACTIVITIES = [
    {
      id: 'abatement',
      sheet: 'SHEET DEM-101 · OCCUPIED WING SEPARATION',
      title: 'Abatement & Selective Demolition',
      desc: 'Models containment partitions, negative-air exhaust routing, dedicated debris chutes, and zero-cross-traffic resident/staff egress before demolition crews mobilize.',
      kv: [
        { k: 'NEGATIVE AIR', v: '-0.03 IN WC' },
        { k: 'CONTAINMENT', v: '4 PHASES' },
        { k: 'HAUL ROUTE', v: 'GATE C DEDICATED' },
        { k: 'EGRESS SEPARATION', v: '100% ISOLATED' }
      ],
      clash: 'Caught debris container swing blocking active campus fire lane during Phase 2 curtain drop.',
      buyers: 'GCs · Institutional Owners\' Reps · Developers'
    },
    {
      id: 'excavation',
      sheet: 'SHEET EXC-201 · MASS EARTHWORK & SHORING',
      title: 'Mass Excavation, Shoring & Haul Loops',
      desc: 'Sequences soldier-pile tieback benches, excavator swing envelopes, soil swell haul counts, and one-way truck loops through wheel-wash bays.',
      kv: [
        { k: 'BENCH DEPTH', v: '-28\'-0" EL' },
        { k: 'CUT VOLUME', v: '14,800 CY' },
        { k: 'TRUCK CYCLES', v: '18 LOADS / DAY' },
        { k: 'SHORING', v: 'TIEBACK LAGGING' }
      ],
      clash: 'Resolved haul truck queue deadlocking concrete delivery at single wheel-wash choke point.',
      buyers: 'Site Contractors · Commercial GCs · Urban Developers'
    },
    {
      id: 'crane',
      sheet: 'SHEET CRN-301 · DUAL CRANE & CRITICAL PICKS',
      title: 'Crane Radius, Load Paths & Keep-Out Zones',
      desc: 'Maps main tower crane and mobile assist radii, boom clearances, outrigger bearing loads, and hatched exclusion zones before the first critical pick.',
      kv: [
        { k: 'PRIMARY SLEW', v: '145\'-0" RAD' },
        { k: 'MOBILE ASSIST', v: '85\'-0" RAD' },
        { k: 'TIP CAPACITY', v: '78% UTILIZED' },
        { k: 'LINE SETBACK', v: '15\'-0" CLEAR' }
      ],
      clash: 'Eliminated blind overlap between mobile assist crane tail-swing and perimeter utility trench.',
      buyers: 'GCs · Steel & Precast Erectors · Tight-Lot Residential'
    },
    {
      id: 'concrete',
      sheet: 'SHEET CON-104 · PUMP STAGING & POUR SEQUENCING',
      title: 'Foundation & Deck Concrete Pour Logistics',
      desc: 'Verifies concrete boom-pump outrigger footprints, reach polygons across pour strips, washout pit placement, and dual-mixer staging turnover.',
      kv: [
        { k: 'BOOM REACH', v: '47M Z-FOLD' },
        { k: 'POUR RATE', v: '95 CY / HR' },
        { k: 'STAGING QUEUE', v: '2 MIXER BAYS' },
        { k: 'POUR STRIPS', v: '3 SEQUENCES' }
      ],
      clash: 'Prevented pump outrigger pad from bearing over uncompacted storm-drain backfill zone.',
      buyers: 'Concrete Subs · GCs · High-End Custom Residential'
    },
    {
      id: 'superstructure',
      sheet: 'SHEET SUP-401 · VERTICAL TRADE TRAIN',
      title: 'Superstructure & Exterior Enclosure Train',
      desc: 'Synchronizes steel erection, metal deck pours, safety-deck buffers, material buck-hoist cycles, and unitized curtainwall installation floor by floor.',
      kv: [
        { k: 'ERECTION PACE', v: '4 DAYS / FLOOR' },
        { k: 'SAFETY BUFFER', v: '2 FLOORS DECKED' },
        { k: 'HOIST DEMAND', v: '84 PICKS / SHIFT' },
        { k: 'ENCLOSURE LAG', v: 'L-3 BEHIND STEEL' }
      ],
      clash: 'Re-sequenced curtainwall crate stocking to night shift after hoist capacity hit 118% at Level 6.',
      buyers: 'Commercial GCs · Developers · Owners\' Reps'
    },
    {
      id: 'fitout',
      sheet: 'SHEET A-115 · 15TH-FLOOR FIT-OUT (291 LINES -> 8 ZONES)',
      title: 'Interior Fit-Out & MEP Zone Sequencing',
      desc: 'Condenses dense P6 and MS Project schedules into visual floor-plate trade trains, flagging overhead MEP duct/beam conflicts before framing locks access.',
      kv: [
        { k: 'SCHEDULE LINES', v: '291 ACTIVITIES' },
        { k: 'BUILD ZONES', v: '8 SEQUENCES' },
        { k: 'DURATION', v: '90 WORK DAYS' },
        { k: 'CLASHES CLOSED', v: '14 PRE-ROUGH' }
      ],
      clash: 'Resolved main supply trunk conflict at Grid C4 prior to ceiling grid and partition framing.',
      buyers: 'Corporate Fit-Out GCs · Owners\' Reps · Tenants'
    }
  ];

  function initOperationsSimulator() {
    const canvas = document.getElementById('ops-blueprint-canvas');
    if (!canvas) return;

    let currentIdx = 0;
    let progress = 0.42; // 0..1 schedule scrubber
    let playing = !reducedMotion;
    let t = 0;

    const slider = document.getElementById('ops-day-slider');
    const dayReadout = document.getElementById('ops-day-readout');
    const playBtn = document.getElementById('ops-play-btn');
    const tabBtns = document.querySelectorAll('.ops-tab');

    const elSheet = document.getElementById('tel-sheet');
    const elTitle = document.getElementById('tel-title');
    const elDesc = document.getElementById('tel-desc');
    const elKv = document.getElementById('tel-kv');
    const elClash = document.getElementById('tel-clash');
    const elBuyers = document.getElementById('tel-buyers');

    function updateTelemetry(idx) {
      const act = ACTIVITIES[idx];
      if (!act) return;
      if (elSheet) elSheet.textContent = act.sheet;
      if (elTitle) elTitle.textContent = act.title;
      if (elDesc) elDesc.textContent = act.desc;
      if (elClash) elClash.textContent = act.clash;
      if (elBuyers) elBuyers.textContent = 'BUILT FOR: ' + act.buyers;
      if (elKv) {
        elKv.innerHTML = act.kv
          .map(
            (item) =>
              `<div class="kv-box"><div class="kv-label">${item.k}</div><div class="kv-val">${item.v}</div></div>`
          )
          .join('');
      }
    }

    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        currentIdx = idx;
        tabBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
        updateTelemetry(idx);
      });
    });

    if (slider) {
      slider.addEventListener('input', (e) => {
        playing = false;
        if (playBtn) playBtn.textContent = 'PLAY';
        progress = parseFloat(e.target.value) / 90;
      });
    }

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        playing = !playing;
        playBtn.textContent = playing ? 'PAUSE' : 'PLAY';
      });
    }

    updateTelemetry(0);
    if (playBtn && !playing) playBtn.textContent = 'PLAY';

    function drawBlueprintGrid(ctx, w, h) {
      const step = 28;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Column Grid Bubbles (A..F, 1..5)
      ctx.font = '600 10px "JetBrains Mono", monospace';
      const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
      cols.forEach((c, i) => {
        const cx = 64 + (i * (w - 128)) / (cols.length - 1);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.arc(cx, 22, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = COLORS.cyan;
        ctx.fillText(c, cx - 3, 25);
      });
      ctx.restore();
    }

    function drawBadge(ctx, x, y, text, color) {
      ctx.save();
      ctx.font = '600 10px "JetBrains Mono", monospace';
      const tw = ctx.measureText(text).width + 12;
      ctx.fillStyle = 'rgba(8, 10, 15, 0.88)';
      ctx.fillRect(x, y, tw, 19);
      ctx.strokeStyle = color || COLORS.amber;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, tw, 19);
      ctx.fillStyle = color || COLORS.amber;
      ctx.fillText(text, x + 6, y + 13);
      ctx.restore();
    }

    function renderScene() {
      const { ctx, w, h } = setupHiDPICanvas(canvas);
      ctx.clearRect(0, 0, w, h);
      t += 0.02 * motionRate(canvas);

      if (playing) {
        progress = (progress + 0.0018 * motionRate(canvas)) % 1;
        const dayNum = Math.max(1, Math.round(progress * 90));
        if (slider) slider.value = String(dayNum);
        if (dayReadout) dayReadout.textContent = 'DAY ' + String(dayNum).padStart(2, '0') + ' / 90';
      } else {
        const dayNum = Math.max(1, Math.round(progress * 90));
        if (dayReadout) dayReadout.textContent = 'DAY ' + String(dayNum).padStart(2, '0') + ' / 90';
      }

      drawBlueprintGrid(ctx, w, h);

      const padX = 56;
      const padY = 48;
      const bw = w - padX * 2;
      const bh = h - padY * 2;

      const id = ACTIVITIES[currentIdx].id;

      /* --- SCENE 1: ABATEMENT & SELECTIVE DEMO --- */
      if (id === 'abatement') {
        // Left half: Occupied Wing (green protected) | Right half: Abatement Zones D1..D4
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(padX, padY, bw, bh);

        // Occupied clean wing
        const splitX = padX + bw * 0.42;
        ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
        ctx.fillRect(padX, padY, bw * 0.42, bh);
        drawBadge(ctx, padX + 12, padY + 12, 'OCCUPIED WING · CLEAN EGRESS', COLORS.green);

        // Clean egress pulsing arrows
        const arrowY = padY + bh * 0.55;
        ctx.strokeStyle = COLORS.green;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX + bw * 0.34, arrowY);
        ctx.lineTo(padX - 18, arrowY);
        ctx.stroke();

        // Double containment airlock barrier
        ctx.strokeStyle = COLORS.red;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(splitX, padY);
        ctx.lineTo(splitX, padY + bh);
        ctx.stroke();
        ctx.setLineDash([]);
        drawBadge(ctx, splitX - 54, padY + bh - 28, 'NEGATIVE-AIR BARRIER', COLORS.red);

        // 4 Selective Demo Zones sequential progression
        const demoW = bw * 0.58;
        const zW = demoW / 2;
        const zH = bh / 2;
        for (let z = 0; z < 4; z++) {
          const zx = splitX + (z % 2) * zW;
          const zy = padY + Math.floor(z / 2) * zH;
          const activePhase = Math.floor(progress * 4);
          const isCleared = z < activePhase;
          const isCurrent = z === activePhase;

          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.strokeRect(zx + 4, zy + 4, zW - 8, zH - 8);
          if (isCurrent) {
            ctx.fillStyle = 'rgba(245, 166, 35, 0.18)';
            ctx.fillRect(zx + 4, zy + 4, zW - 8, zH - 8);
          } else if (isCleared) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
            ctx.fillRect(zx + 4, zy + 4, zW - 8, zH - 8);
          }
          drawBadge(
            ctx,
            zx + 12,
            zy + 12,
            `ZONE D${z + 1} · ${isCleared ? 'CLEARED' : isCurrent ? 'ACTIVE ABATEMENT' : 'STAGED'}`,
            isCurrent ? COLORS.amber : isCleared ? COLORS.cyan : COLORS.muted
          );
        }

        // Debris chute & covered container on exterior right
        const chuteX = padX + bw;
        const chuteY = padY + bh * 0.35;
        ctx.strokeStyle = COLORS.amber;
        ctx.strokeRect(chuteX + 6, chuteY, 34, 68);
        const packetY = chuteY + ((t * 28) % 60);
        ctx.fillStyle = COLORS.amber;
        ctx.fillRect(chuteX + 19, packetY, 8, 8);
      }

      /* --- SCENE 2: MASS EXCAVATION & SHORING --- */
      if (id === 'excavation') {
        // Soldier-pile perimeter & tiebacks
        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 2;
        ctx.strokeRect(padX + 20, padY + 18, bw - 40, bh - 36);

        // Tieback spikes around perimeter
        for (let tx = padX + 36; tx < padX + bw - 30; tx += 28) {
          ctx.strokeStyle = 'rgba(245,166,35,0.5)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx, padY + 18);
          ctx.lineTo(tx - 6, padY + 4);
          ctx.moveTo(tx, padY + bh - 18);
          ctx.lineTo(tx + 6, padY + bh - 4);
          ctx.stroke();
          ctx.fillStyle = COLORS.amber;
          ctx.fillRect(tx - 2, padY + 16, 4, 4);
          ctx.fillRect(tx - 2, padY + bh - 20, 4, 4);
        }

        // Topographic Cut Contours shrinking deeper with progress
        const benches = 4;
        for (let b = 1; b <= benches; b++) {
          const inset = b * 22;
          const activeBench = progress * benches >= b - 0.3;
          ctx.strokeStyle = activeBench ? COLORS.cyan : 'rgba(255,255,255,0.14)';
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(padX + 20 + inset, padY + 18 + inset * 0.75, bw - 40 - inset * 2, bh - 36 - inset * 1.5);
          ctx.setLineDash([]);
        }

        // Excavator in center pit with rotating boom
        const exX = w * 0.48;
        const exY = h * 0.52;
        const boomAngle = -0.7 + Math.sin(t * 1.6) * 0.85;
        ctx.save();
        ctx.translate(exX, exY);
        ctx.strokeStyle = COLORS.amber;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(boomAngle);
        ctx.fillStyle = COLORS.amber;
        ctx.fillRect(-10, -8, 20, 16);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(42, 0);
        ctx.stroke();
        ctx.strokeRect(40, -5, 8, 10);
        ctx.restore();

        // One-way Haul Loop + Wheel Wash at Gate A
        const haulY = padY + bh - 34;
        const truckX = padX + 40 + ((progress * 2.5) % 1) * (bw - 110);
        ctx.fillStyle = COLORS.cyan;
        ctx.fillRect(truckX, haulY - 6, 22, 12);
        drawBadge(ctx, padX + bw - 175, padY + bh - 44, 'WHEEL WASH + GATE A', COLORS.cyan);
        drawBadge(ctx, padX + 28, padY + 26, `CUT EL: -${Math.round(8 + progress * 20)}'-0"`, COLORS.amber);
      }

      /* --- SCENE 3: CRANE RADIUS & CRITICAL PICKS --- */
      if (id === 'crane') {
        // Building footprint
        const bx = w * 0.30;
        const by = h * 0.26;
        const bWidth = w * 0.34;
        const bHeight = h * 0.46;
        ctx.strokeStyle = COLORS.white;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx, by, bWidth, bHeight);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(bx, by, bWidth, bHeight);

        // Tower Crane 1 (Right of building)
        const c1x = bx + bWidth + 34;
        const c1y = by + bHeight * 0.5;
        const r1 = Math.min(w, h) * 0.38;

        // Mobile Assist Crane 2 (Left)
        const c2x = bx - 36;
        const c2y = by + bHeight * 0.65;
        const r2 = Math.min(w, h) * 0.24;

        // Radii circles
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = COLORS.amber;
        ctx.beginPath();
        ctx.arc(c1x, c1y, r1, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = COLORS.cyan;
        ctx.beginPath();
        ctx.arc(c2x, c2y, r2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Hatched Keep-out zone under pick trajectory
        ctx.fillStyle = 'rgba(248, 113, 113, 0.14)';
        ctx.strokeStyle = COLORS.red;
        ctx.fillRect(c1x - 26, c1y + 24, 58, 52);
        ctx.strokeRect(c1x - 26, c1y + 24, 58, 52);

        // Rotating booms
        const a1 = Math.PI + Math.sin(t * 0.9) * 0.55;
        const a2 = -0.35 + Math.cos(t * 0.8) * 0.45;

        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(c1x, c1y);
        ctx.lineTo(c1x + Math.cos(a1) * r1, c1y + Math.sin(a1) * r1);
        ctx.stroke();

        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c2x, c2y);
        ctx.lineTo(c2x + Math.cos(a2) * r2, c2y + Math.sin(a2) * r2);
        ctx.stroke();
        ctx.restore();

        drawBadge(ctx, c1x - 45, c1y - 26, "TC-01 · R=145'", COLORS.amber);
        drawBadge(ctx, c2x - 48, c2y + 16, "MC-02 · R=85'", COLORS.cyan);
        drawBadge(ctx, c1x - 26, c1y + 82, 'KEEP-OUT ZONE', COLORS.red);
      }

      /* --- SCENE 4: CONCRETE POURS & PUMP STAGING --- */
      if (id === 'concrete') {
        const sx = padX + 40;
        const sy = padY + 24;
        const sw = bw - 140;
        const sh = bh - 88;

        // 3 Pour Strips
        const stripW = sw / 3;
        for (let s = 0; s < 3; s++) {
          const px = sx + s * stripW;
          const fillRatio = Math.max(0, Math.min(1, progress * 3 - s));
          ctx.strokeStyle = COLORS.wireStrong;
          ctx.strokeRect(px, sy, stripW, sh);
          if (fillRatio > 0) {
            ctx.fillStyle = 'rgba(245, 166, 35, 0.22)';
            ctx.fillRect(px, sy, stripW * fillRatio, sh);
          }
          drawBadge(ctx, px + 8, sy + 10, `POUR 1${String.fromCharCode(65 + s)} · ${Math.round(fillRatio * 100)}%`, COLORS.amber);
        }

        // Pump Truck + 4 Deployed Outriggers at bottom center
        const pumpX = sx + sw * 0.5;
        const pumpY = sy + sh + 34;
        ctx.fillStyle = COLORS.cyan;
        ctx.fillRect(pumpX - 24, pumpY - 9, 48, 18);
        // Outrigger legs & bearing pads
        const pads = [
          [-34, -20],
          [34, -20],
          [-34, 20],
          [34, 20]
        ];
        pads.forEach((p) => {
          ctx.strokeStyle = COLORS.cyan;
          ctx.beginPath();
          ctx.moveTo(pumpX, pumpY);
          ctx.lineTo(pumpX + p[0], pumpY + p[1]);
          ctx.stroke();
          ctx.strokeRect(pumpX + p[0] - 5, pumpY + p[1] - 5, 10, 10);
        });

        // Articulated Z-Boom reaching active pour point
        const targetX = sx + Math.min(sw - 12, progress * sw);
        const targetY = sy + sh * (0.35 + Math.sin(t * 2) * 0.2);
        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pumpX, pumpY);
        ctx.lineTo((pumpX + targetX) * 0.5 - 18, (pumpY + targetY) * 0.5);
        ctx.lineTo(targetX, targetY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(targetX, targetY, 5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.amber;
        ctx.fill();

        drawBadge(ctx, pumpX + 46, pumpY - 10, 'OUTRIGGER BEARING VERIFIED', COLORS.cyan);
      }

      /* --- SCENE 5: SUPERSTRUCTURE & ENCLOSURE TRAIN --- */
      if (id === 'superstructure') {
        const levels = 8;
        const bLeft = w * 0.24;
        const bRight = w * 0.70;
        const baseLine = h - 54;
        const lvlH = (h - 115) / levels;

        const topBuilt = Math.max(2, Math.ceil(progress * levels));

        for (let lv = 0; lv < levels; lv++) {
          const yTop = baseLine - (lv + 1) * lvlH;
          const isSteel = lv <= topBuilt;
          const isDecked = lv <= topBuilt - 2;
          const isClad = lv <= topBuilt - 4;

          ctx.strokeStyle = isSteel ? COLORS.wireStrong : 'rgba(255,255,255,0.08)';
          ctx.strokeRect(bLeft, yTop, bRight - bLeft, lvlH);

          if (isClad) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
            ctx.fillRect(bLeft, yTop, bRight - bLeft, lvlH);
          } else if (isDecked) {
            ctx.fillStyle = 'rgba(245, 166, 35, 0.16)';
            ctx.fillRect(bLeft, yTop, bRight - bLeft, lvlH);
          }

          ctx.fillStyle = COLORS.muted;
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText('L0' + (lv + 1), bLeft - 30, yTop + lvlH * 0.65);
        }

        // Exterior Buck Hoist cycling vertically on right face
        const hoistX = bRight + 8;
        ctx.strokeStyle = COLORS.amber;
        ctx.strokeRect(hoistX, baseLine - levels * lvlH, 18, levels * lvlH);
        const carY = baseLine - 22 - Math.abs(Math.sin(t * 1.1)) * (Math.min(levels, topBuilt) * lvlH - 22);
        ctx.fillStyle = COLORS.amber;
        ctx.fillRect(hoistX + 2, carY, 14, 18);

        drawBadge(ctx, bRight + 36, baseLine - levels * lvlH + 10, 'STEEL ERECTION HEAD', COLORS.white);
        drawBadge(ctx, bRight + 36, baseLine - Math.max(1, topBuilt - 2) * lvlH, '2-FLOOR DECK BUFFER', COLORS.amber);
        drawBadge(ctx, bRight + 36, baseLine - 34, 'CURTAINWALL + HOIST', COLORS.cyan);
      }

      /* --- SCENE 6: 15TH-FLOOR FIT-OUT & MEP (TRUNK TOOLS A-101 STYLE) --- */
      if (id === 'fitout') {
        const fx = padX + 16;
        const fy = padY + 14;
        const fw = bw - 32;
        const fh = bh - 28;

        // Outer Curtainwall
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(fx, fy, fw, fh);

        // Central Elevator/MEP Core
        const cx = fx + fw * 0.34;
        const cy = fy + fh * 0.30;
        const cw = fw * 0.32;
        const ch = fh * 0.40;
        ctx.strokeStyle = COLORS.wireStrong;
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(cx, cy, cw, ch);
        ctx.strokeRect(cx, cy, cw, ch);
        drawBadge(ctx, cx + 10, cy + ch * 0.42, 'CORE + MEP RISER', COLORS.muted);

        // 8 Perimeter Fit-Out Sequence Zones around Core
        const zones = [
          [fx, fy, fw * 0.34, fh * 0.5],
          [fx + fw * 0.34, fy, fw * 0.32, fh * 0.3],
          [fx + fw * 0.66, fy, fw * 0.34, fh * 0.5],
          [fx + fw * 0.66, fy + fh * 0.5, fw * 0.34, fh * 0.5],
          [fx + fw * 0.34, fy + fh * 0.7, fw * 0.32, fh * 0.3],
          [fx, fy + fh * 0.5, fw * 0.34, fh * 0.5],
          [fx + 14, fy + 14, fw * 0.18, fh * 0.22],
          [fx + fw * 0.80, fy + fh * 0.74, fw * 0.18, fh * 0.22]
        ];

        const activeSeq = Math.min(7, Math.floor(progress * 8));
        zones.slice(0, 6).forEach((z, idx) => {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 1;
          ctx.strokeRect(z[0], z[1], z[2], z[3]);

          if (idx === activeSeq % 6) {
            ctx.fillStyle = 'rgba(245, 166, 35, 0.18)';
            ctx.fillRect(z[0] + 2, z[1] + 2, z[2] - 4, z[3] - 4);
            ctx.strokeStyle = COLORS.amber;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(z[0] + 2, z[1] + 2, z[2] - 4, z[3] - 4);
          } else if (idx < activeSeq % 6) {
            ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
            ctx.fillRect(z[0] + 2, z[1] + 2, z[2] - 4, z[3] - 4);
          }

          ctx.fillStyle = COLORS.white;
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillText(`SEQ 0${idx + 1}`, z[0] + 10, z[1] + 18);
        });

        // Overhead MEP Main Loop & Highlighted Clash Resolution Box
        ctx.strokeStyle = COLORS.amber;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(fx + fw * 0.22, fy + fh * 0.18, fw * 0.56, fh * 0.64);
        ctx.setLineDash([]);

        const clashX = fx + fw * 0.66 - 14;
        const clashY = fy + fh * 0.30 - 14;
        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 2;
        ctx.strokeRect(clashX, clashY, 28, 28);
        drawBadge(ctx, clashX - 88, clashY - 24, 'M-102 / S-201 DUCT CLEARANCE', COLORS.amber);
      }

      requestAnimationFrame(renderScene);
    }

    requestAnimationFrame(renderScene);
  }

  /* ========================================================================
     3. CONNECTED PROJECT CONTROLS CONSTELLATION (CORTEX GRAPH)
     ======================================================================== */
  const SCENARIOS = [
    {
      activeNodes: [0, 3, 4, 1],
      tags: ['BULLETIN 04', 'M-102 DUCT', 'ACT-1140', 'ZONE SEQ-03'],
      chain: 'GATE: Bulletin 04 MEP reroute cross-checked against Level 3 ceiling schedule and 4D zone access -> Flagged for PM sign-off.'
    },
    {
      activeNodes: [0, 1, 5, 2],
      tags: ['P6-CRN-08', 'SLEW 145 FT', 'GATE B', 'STEEL DIV-05'],
      chain: 'GATE: 4-day crane pick shift tested against curtainwall hoist deliveries and Gate B staging -> Recovery sequence verified.'
    },
    {
      activeNodes: [2, 3, 4, 0],
      tags: ['13-TRADE MATRIX', 'DIV-26 EXCL', 'SPEC 26 05 00', 'GMP CONTINGENCY'],
      chain: 'GATE: Electrical bid exclusion on temporary power caught against Division 01 logistics plan before subcontract award.'
    },
    {
      activeNodes: [1, 5, 0, 3],
      tags: ['PARCEL 10-FT GRID', 'FAA PART 107', 'CON-104 PUMP', 'NEIGHBOR SETBACK'],
      chain: 'GATE: Tight-lot pump outrigger footprint verified against latest aerial orthomosaic and street permit window.'
    }
  ];

  function initConstellationGraph() {
    const canvas = document.getElementById('constellation-canvas');
    if (!canvas) return;

    let activeScenario = 0;
    let tick = 0;

    const domains = [
      { label: 'P6 / MS PROJECT', sub: '2,834 BENCHMARKS', angle: -Math.PI / 2 },
      { label: 'SITELOGIX 4D', sub: '10-FT SPATIAL GRID', angle: -Math.PI / 6 },
      { label: '13-TRADE MATRIX', sub: 'BID LEVELING & GMP', angle: Math.PI / 6 },
      { label: 'DRAWINGS & BIM', sub: 'CAD / GEOMETRY', angle: Math.PI / 2 },
      { label: 'RFIs & SUBMITTALS', sub: 'SPEC TRACEABILITY', angle: (5 * Math.PI) / 6 },
      { label: 'REALITY CAPTURE', sub: 'PART 107 / 360 KPI', angle: (-5 * Math.PI) / 6 }
    ];

    // Background satellite artifacts
    const satellites = [];
    for (let i = 0; i < 44; i++) {
      satellites.push({
        a: (i / 44) * Math.PI * 2 + (Math.random() - 0.5) * 0.1,
        rFactor: 0.62 + (i % 3) * 0.11,
        size: 1.6 + (i % 2)
      });
    }

    const btns = document.querySelectorAll('.scenario-btn');
    const chainEl = document.getElementById('governance-readout');

    btns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        activeScenario = idx;
        btns.forEach((b, i) => b.classList.toggle('active', i === idx));
        if (chainEl) {
          chainEl.innerHTML = '<strong>HUMAN-IN-THE-LOOP VERIFIED //</strong> ' + SCENARIOS[idx].chain;
        }
      });
    });

    function draw() {
      const { ctx, w, h } = setupHiDPICanvas(canvas);
      ctx.clearRect(0, 0, w, h);
      tick += 0.016 * motionRate(canvas);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const radius = Math.min(w, h) * 0.34;

      // Outer orbital rings
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      [0.45, 0.74, 1.0].forEach((f) => {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Satellite nodes & faint spokes
      satellites.forEach((s) => {
        const sx = cx + Math.cos(s.a + tick * 0.04) * (radius * s.rFactor);
        const sy = cy + Math.sin(s.a + tick * 0.04) * (radius * s.rFactor);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(sx - 1, sy - 1, s.size, s.size);
      });

      const nodeCoords = domains.map((d) => ({
        x: cx + Math.cos(d.angle) * radius,
        y: cy + Math.sin(d.angle) * radius,
        label: d.label,
        sub: d.sub
      }));

      // Faint mesh between all domains
      for (let i = 0; i < nodeCoords.length; i++) {
        for (let j = i + 1; j < nodeCoords.length; j++) {
          ctx.strokeStyle = 'rgba(255,255,255,0.05)';
          ctx.beginPath();
          ctx.moveTo(nodeCoords[i].x, nodeCoords[i].y);
          ctx.quadraticCurveTo(cx, cy, nodeCoords[j].x, nodeCoords[j].y);
          ctx.stroke();
        }
      }

      // Active scenario Bezier arcs & traveling signal pulses
      const scen = SCENARIOS[activeScenario];
      for (let k = 0; k < scen.activeNodes.length - 1; k++) {
        const nA = nodeCoords[scen.activeNodes[k]];
        const nB = nodeCoords[scen.activeNodes[k + 1]];

        ctx.strokeStyle = k % 2 === 0 ? COLORS.amber : COLORS.cyan;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(nA.x, nA.y);
        ctx.quadraticCurveTo(cx, cy, nB.x, nB.y);
        ctx.stroke();

        // Pulse dot along quadratic Bezier
        const u = (tick * 0.75 + k * 0.28) % 1;
        const px = (1 - u) * (1 - u) * nA.x + 2 * (1 - u) * u * cx + u * u * nB.x;
        const py = (1 - u) * (1 - u) * nA.y + 2 * (1 - u) * u * cy + u * u * nB.y;
        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      // Central Governance Hub
      ctx.fillStyle = '#0c1018';
      ctx.strokeStyle = COLORS.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.amber;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GOVERNED', cx, cy - 2);
      ctx.fillStyle = COLORS.white;
      ctx.fillText('CORE', cx, cy + 10);

      // Domain Nodes + Active Artifact Tags
      nodeCoords.forEach((n, idx) => {
        const activePos = scen.activeNodes.indexOf(idx);
        const isActive = activePos !== -1;

        ctx.beginPath();
        ctx.arc(n.x, n.y, isActive ? 8 : 5, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? COLORS.amber : '#1b2230';
        ctx.fill();
        ctx.strokeStyle = isActive ? '#ffffff' : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        const labelY = n.y < cy ? n.y - 20 : n.y + 22;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillStyle = isActive ? COLORS.white : COLORS.muted;
        ctx.fillText(n.label, n.x, labelY);

        if (isActive && scen.tags[activePos]) {
          const tagText = scen.tags[activePos];
          const tw = ctx.measureText(tagText).width + 10;
          const ty = n.y < cy ? labelY - 22 : labelY + 8;
          ctx.fillStyle = 'rgba(245, 166, 35, 0.16)';
          ctx.fillRect(n.x - tw / 2, ty, tw, 16);
          ctx.strokeStyle = COLORS.amber;
          ctx.strokeRect(n.x - tw / 2, ty, tw, 16);
          ctx.fillStyle = COLORS.amber;
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.fillText(tagText, n.x, ty + 11);
        }
      });

      ctx.textAlign = 'left';
      requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  /* ========================================================================
     4. AUDIENCE MATRIX SWITCHER & MOBILE NAV
     ======================================================================== */
  const AUDIENCES = [
    {
      title: 'General Contractors & Trade Partners',
      pain: 'Win competitive pursuits with visual 4D logistics proof and catch gate bottlenecks, crane radius overlaps, and trade stacking before mobilization erodes fee.',
      items: [
        'P6 & MS Project schedule conversion into day-by-day 4D site simulations',
        'Tower & mobile crane working radius, load path, and keep-out studies',
        '13-trade bid scope leveling matrices to eliminate subcontractor exclusions',
        'Occupied-facility abatement, demolition, and clean-egress phasing plans'
      ]
    },
    {
      title: 'Real Estate Developers',
      pain: 'Gain independent visibility into preconstruction GMP accuracy, parcel logistics feasibility, and real schedule risk before locking capital commitments.',
      items: [
        'Preconstruction GMP audit and multi-trade bid normalization across pursuits',
        'Multi-phase parcel logistics feasibility on constrained urban footprints',
        'Schedule benchmark validation backed by 2,834 standardized historical activities',
        'Executive stakeholder films for municipal approvals, lenders, and boards'
      ]
    },
    {
      title: 'Owners\' Representatives',
      pain: 'Serve as a steady communication highway across owners, architects, and GCs with source-of-truth project records and indisputable progress verification.',
      items: [
        'Source-of-truth RFI, bulletin, and submittal impact tracking before change orders land',
        'Weekly schedule-linked 4D look-ahead audits and recovery sequencing',
        'Integrated FAA Part 107 volumetric & 360 progress baselines tied to pay apps',
        'Occupied campus and rapid-turnaround closeout governance to Certificate of Occupancy'
      ]
    },
    {
      title: 'Custom & High-End Residential Builders',
      pain: 'Coordinate tight-lot staging, material deliveries, excavation shoring, and neighbor access on zero-lot-line and coastal parcels without jobsite chaos.',
      items: [
        '10-ft grid SiteLogix staging for concrete pumps, cranes, and material laydown',
        'Neighboring property setback, street permit, and delivery window sequencing',
        'Clean visual phasing walkthroughs that build immediate homeowner confidence',
        'Streamlined estimating scope checks across specialty residential trades'
      ]
    },
    {
      title: 'ConTech & AEC Startups',
      pain: 'Bridge software engineering and real field operations with production-tested construction logic, spatial data pipelines, and governed AI workflows.',
      items: [
        'Domain architecture for schedule parsing, drawing analysis, and bid-leveling tools',
        'Human-in-the-loop LLM & Python validation pipelines built for real jobsite data',
        'Custom 2D/4D spatial canvas prototyping and Procore / M365 / Airtable integrations',
        'Field-grounded product stress-testing from actual superintendent and PM execution'
      ]
    }
  ];

  function initUIControls() {
    const audBtns = document.querySelectorAll('.aud-tab');
    const audTitle = document.getElementById('aud-title');
    const audPain = document.getElementById('aud-pain');
    const audList = document.getElementById('aud-list');

    audBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        audBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
        const data = AUDIENCES[idx];
        if (!data) return;
        if (audTitle) audTitle.textContent = data.title;
        if (audPain) audPain.textContent = data.pain;
        if (audList) {
          audList.innerHTML = data.items.map((li) => `<li>${li}</li>`).join('');
        }
      });
    });

    const mobileBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('primary-nav-links');
    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener('click', () => {
        navLinks.classList.toggle('open');
      });
    }

    // Film lightbox modal handler for rendered 4D .mp4 assets
    const modal = document.getElementById('film-modal');
    const modalVideo = document.getElementById('film-modal-video');
    const modalTitle = document.getElementById('film-modal-title');
    const modalClose = document.getElementById('film-modal-close');

    document.querySelectorAll('[data-film-src]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        if (!modal || !modalVideo) return;
        const src = trigger.getAttribute('data-film-src');
        const poster = trigger.getAttribute('data-film-poster') || '';
        const label = trigger.getAttribute('data-film-title') || '4D SIMULATION FILM';
        if (modalTitle) modalTitle.textContent = label;
        if (poster) modalVideo.setAttribute('poster', poster);
        modalVideo.src = src;
        modal.classList.add('open');
        modalVideo.play().catch(() => {});
      });
    });

    function closeFilmModal() {
      if (!modal || !modalVideo) return;
      modalVideo.pause();
      modalVideo.removeAttribute('src');
      modal.classList.remove('open');
    }

    if (modalClose) modalClose.addEventListener('click', closeFilmModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeFilmModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeFilmModal();
    });

    // Dual-mode form handler: uses fetch if data-endpoint is populated, otherwise opens a structured mailto draft to luke@scope-hound.com
    const form = document.getElementById('scopehound-intake-form');
    const status = document.getElementById('form-status');
    if (form && status) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const endpoint = (form.getAttribute('data-endpoint') || '').trim();
        const fd = new FormData(form);
        const payload = Object.fromEntries(fd.entries());

        if (endpoint) {
          try {
            status.style.display = 'block';
            status.textContent = 'TRANSMITTING SCOPING REQUEST...';
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error('Endpoint status ' + res.status);
            status.textContent = 'AUDIT REQUEST LOGGED // ScopeHound will respond within 1 business day.';
            form.reset();
            return;
          } catch (err) {
            // Fall through to structured mailto fallback
          }
        }

        const subject = encodeURIComponent(
          `[ScopeHound Inquiry] ${payload.focus || 'Project Scoping'} - ${payload.company || payload.name || ''}`
        );
        const bodyLines = [
          `Name: ${payload.name || ''}`,
          `Work Email: ${payload.email || ''}`,
          `Company: ${payload.company || ''}`,
          `Organization Type: ${payload.organization_type || ''}`,
          `Primary Focus: ${payload.focus || ''}`,
          '',
          'Project Context / Timeline:',
          payload.notes || '(None provided)'
        ];
        const body = encodeURIComponent(bodyLines.join('\n'));
        window.location.href = `mailto:luke@scope-hound.com?subject=${subject}&body=${body}`;
        status.style.display = 'block';
        status.textContent = 'EMAIL DRAFT OPENED TO LUKE@SCOPE-HOUND.COM // Send the pre-filled message to complete your request.';
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeroCanvas();
    initOperationsSimulator();
    initConstellationGraph();
    initUIControls();
  });
})();