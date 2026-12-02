/* ==== ui.js — 화면·상호작용 ==== */
(function () {
  const SB = window.SB;
  SB.img = function (n) { return (SB.assetMap && SB.assetMap[n]) || "assets/" + n + ".webp"; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const $ = (s) => document.querySelector(s);

  const META_KEY = "skybreaker_meta_v1";
  const RUN_KEY = "skybreaker_run_v1";
  const DEFAULT_META = { ach: [], unlocked: ["amberstone", "gull"], runs: 0, wins: 0, best: { sector: 0, asc: 0 }, settings: { sound: true, music: true, auto: false, speed: 1 }, total: { runs: 0, wins: 0, kills: 0, bosses: 0, dmg: 0, blocked: 0, dodges: 0, fires: 0, ticks: 0, scrap: 0, repairs: 0, events: 0, shops: 0, relics: 0, stormlords: 0, winShips: {} } };

  function loadMeta() {
    try {
      const m = JSON.parse(localStorage.getItem(META_KEY) || "null");
      return Object.assign({}, DEFAULT_META, m || {}, { settings: Object.assign({}, DEFAULT_META.settings, (m && m.settings) || {}) });
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT_META)); }
  }
  function saveMeta() {
    try { localStorage.setItem(META_KEY, JSON.stringify(UI.meta)); } catch (e) {}
  }

  const UI = {
    screen: "title", run: null, battle: null, meta: loadMeta(),
    selRoom: "gun", selCrew: null, auto: false, autoTimer: null,
    event: null, eventNode: null, reward: null, pendingBattle: null,
    mapTab: "crew", codexTab: "weapon", asc: 0, lastGain: 0, busy: false,
    logOpen: false,
  };
  window.UI = UI;

  /* ---------- 공통 ---------- */
  function toast(msg, ms) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    // 전투 중에는 상단 상태 바·적 함선 패널을 가리지 않도록 하늘 띠 위쪽에 띄운다.
    const lane = UI.screen === "battle" ? document.querySelector(".lane") : null;
    if (lane) {
      const r = lane.getBoundingClientRect();
      t.style.top = Math.round(r.top + 6) + "px";
    } else {
      t.style.top = "";
    }
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), ms || 1700);
  }
  function modal(title, body, actions) {
    const w = $("#modal");
    w.hidden = false;
    w.innerHTML = `<div class="modal"><div class="m-title">${title}</div><div class="m-body">${body}</div>
      <div class="m-actions">${actions.map((a, i) => `<button class="btn ${a.ghost ? "ghost" : ""}" data-act="modal:${i}">${a.label}</button>`).join("")}</div></div>`;
    modal._actions = actions;
  }
  function closeModal() { const w = $("#modal"); w.hidden = true; w.innerHTML = ""; modal._actions = null; }

  function banner(text, cls) {
    const el = document.createElement("div");
    el.className = "banner" + (cls ? " " + cls : "");
    el.innerHTML = "<span>" + text + "</span>";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }
  function showBossIntro(E) {
    const def = E.def || {};
    const el = document.createElement("div");
    el.className = "boss-intro";
    el.innerHTML = `<div class="bi-bar t"></div><div class="bi-bar b"></div>
      <div class="bi-warn">구역 보스 접근</div>
      <img class="bi-sprite" src="${SB.img(E.sprite)}" alt="">
      <div class="bi-name">${esc(E.name)}</div>
      <div class="bi-taunt">${def.taunt ? "“" + esc(def.taunt) + "”" : esc(def.desc || "")}</div>
      <div class="bi-tip">탭하여 계속</div>`;
    const close = () => { if (el.isConnected) el.remove(); };
    el.addEventListener("pointerdown", close);
    document.body.appendChild(el);
    const app = document.getElementById("app");
    if (app) { app.classList.add("shake"); setTimeout(() => app.classList.remove("shake"), 420); }
    sfx("boss");
    setTimeout(close, 2100);
  }

  function screenFlash() {
    const el = document.createElement("div");
    el.className = "hitflash";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 450);
  }

  function sfx(n) { if (UI.meta.settings.sound !== false) SB.Audio.sfx(n); }

  function pipRow(cur, total, cap) {
    let h = "";
    for (let i = 0; i < total; i++) {
      if (i < (cur || 0)) h += '<i class="pip on"></i>';
      else if (cap != null && i >= cap) h += '<i class="pip dmg"></i>';
      else h += '<i class="pip"></i>';
    }
    return h;
  }

  /* ---------- 라우팅 ---------- */
  function go(name) {
    clearToast();
    if (name !== "battle") SB.Audio.setMood("sail");
    UI.selCrew = null;
    UI.screen = name;
    render();
  }
  function clearToast() {
    const t = $("#toast");
    if (!t) return;
    t.classList.remove("show");
    t.textContent = "";
    clearTimeout(toast._t);
  }

  function render() {
    const el = $("#screen");
    let html = "";
    let scroll = false;
    switch (UI.screen) {
      case "title": html = viewTitle(); break;
      case "shipselect": html = viewShipSelect(); break;
      case "map": html = viewMap(); break;
      case "battle": html = viewBattle(); break;
      case "event": html = viewEvent(); break;
      case "shop": html = viewShop(); scroll = true; break;
      case "repair": html = viewRepair(); scroll = true; break;
      case "reward": html = viewReward(); scroll = true; break;
      case "result": html = viewResult(); scroll = true; break;
      case "codex": html = viewCodex(); scroll = true; break;
      case "ach": html = viewAch(); scroll = true; break;
      case "settings": html = viewSettings(); scroll = true; break;
      default: html = viewTitle();
    }
    el.className = "screen" + (scroll ? " scroll" : "");
    el.innerHTML = html;
    if (UI.screen === "battle") afterBattleRender();
  }

  /* ---------- 타이틀 ---------- */
  function viewTitle() {
    const saved = localStorage.getItem(RUN_KEY);
    return `<div class="title-screen">
      <img class="title-art" src="${SB.img("bg_title")}" alt="">
      <div class="title-veil"></div>
      <div class="title-inner">
        <img class="title-emblem" src="${SB.img("ui_emblem")}" alt="">
        <div class="title-logo">
          <div class="en">SKY BREAKER</div>
          <div class="ko">스카이 브레이커</div>
          <div class="tag">천공 함교 전술 로그라이트</div>
        </div>
        <div class="title-menu">
          ${saved ? '<button class="btn wide" data-act="continue">이어하기</button>' : ""}
          <button class="btn wide ${saved ? "ghost" : ""}" data-act="nav:shipselect">새 항해</button>
          <button class="btn wide ghost" data-act="daily">오늘의 항해 <span class="badge-new">시드</span></button>
          <div class="row" style="gap:6px">
            <button class="btn ghost grow small" data-act="nav:codex">도감</button>
            <button class="btn ghost grow small" data-act="nav:ach">업적</button>
            <button class="btn ghost grow small" data-act="nav:settings">설정</button>
          </div>
        </div>
        <div class="title-foot">v${SB.VERSION} · 16비트 천공 함교 로그라이트<br>동력을 나누고, 선원을 배치하고, 급소를 부수세요.</div>
      </div>
    </div>`;
  }

  /* ---------- 함선 선택 ---------- */
  function viewShipSelect() {
    return `<div class="screen" style="flex:1;min-height:0;display:flex;flex-direction:column">
      <div class="topbar"><button class="icon-btn" data-act="nav:title">←</button><div class="tb-title">함선 선택</div><div class="grow"></div>
        <div class="tiny muted">승천 ${UI.asc}</div></div>
      <div class="ship-list">
        ${SB.SHIPS.map((s) => {
          const locked = s.unlock && !UI.meta.unlocked.includes(s.id) && !UI.meta.ach.includes(s.unlock);
          const lockName = (SB.ACH.find((a) => a.id === s.unlock) || {}).name || "";
          return `<div class="ship-card panel ${UI.shipPick === s.id ? "sel" : ""} ${locked ? "locked" : ""}" data-act="pickship:${s.id}">
            <img class="ship-thumb" src="${SB.img(s.sprite)}" alt="">
            <div class="ship-meta">
              <div><span class="nm">${s.name}</span><span class="tg">${s.tag}</span>${locked ? '<span class="locktag">잠김</span>' : ""}</div>
              <div class="ds">${locked ? `업적 「${lockName}」을 달성하면 해금됩니다.` : s.desc}</div>
              <div class="perk"><b>◆ ${s.perkName}</b> ${s.perkDesc}</div>
              <div class="ship-stats"><span>선체 <b>${s.hull}</b></span><span>동력 <b>${s.reactor}</b></span><span>무기 <b>${s.slots}</b></span><span>선원 <b>${s.crew.length}</b></span></div>
            </div>
          </div>`;
        }).join("")}
      </div>
      <div class="panel" style="margin:0 12px 10px;padding:8px 10px">
        <div class="row"><div class="grow">
          <div class="tiny muted">승천 단계</div>
          <div style="font-weight:800;color:#ffe6b8">${SB.ASC[UI.asc].name}</div>
          <div class="tiny muted">${SB.ASC[UI.asc].desc}</div>
        </div>
          <button class="icon-btn" data-act="asc:-1">−</button><b class="num" style="width:22px;text-align:center">${UI.asc}</b><button class="icon-btn" data-act="asc:1">+</button>
        </div>
      </div>
      <div style="padding:0 12px 12px"><button class="btn wide" data-act="startrun">출항</button></div>
    </div>`;
  }

  /* ---------- 지도 ---------- */
  function nodePos(c, r, n) {
    const x = 9 + c * 13.4;
    // 고정 슬롯: 열에 노드가 몇 개든 항상 같은 세로 간격을 쓴다(겹침 방지)
    const y = n === 1 ? 50 : n === 2 ? 27 + r * 46 : 16 + r * 34;
    return { x, y }; 
  }

  function viewMap() {
    const run = UI.run;
    if (!run) { go("title"); return ""; }
    const cols = run.map.cols;
    const avail = new Set(SB.availableNodes(run).map((n) => n.id));
    let lines = "";
    cols.forEach((col, ci) => {
      if (ci === cols.length - 1) return;
      col.forEach((nd) => {
        const p = nodePos(ci, nd.r, col.length);
        nd.next.forEach((ni) => {
          const t = cols[ci + 1][ni];
          if (!t) return;
          const q = nodePos(ci + 1, t.r, cols[ci + 1].length);
          const done = nd.visited && t.visited;
          lines += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${done ? "#e8b34a" : "#8c855f"}" stroke-width="1.4" stroke-dasharray="${done ? "0" : "2.5 2.5"}" vector-effect="non-scaling-stroke" opacity="${done ? .9 : .65}"/>`;
        });
      });
    });
    let nodesHtml = "";
    cols.forEach((col, ci) => {
      col.forEach((nd) => {
        const p = nodePos(ci, nd.r, col.length);
        const info = SB.NODE_INFO[nd.type];
        // 노드 종류 클래스는 화면 클래스(.battle 등)와 겹치지 않게 nt- 접두사를 쓴다
        const cls = ["nt-" + nd.type, avail.has(nd.id) ? "avail" : "", nd.visited ? "done" : "", run.node && run.node.id === nd.id ? "cur" : ""].filter(Boolean).join(" ");
        const label = nd.type === "battle" ? "교전" : nd.type === "elite" ? "정예" : nd.type === "event" ? "사건" : nd.type === "shop" ? "상점" : nd.type === "repair" ? "정비" : "보스";
        nodesHtml += `<button class="node ${cls}" data-act="node:${nd.id}" style="left:${p.x}%;top:${p.y}%">
          <div class="nd"><img src="${SB.img(info.icon)}" alt=""></div><span class="lb">${label}</span></button>`;
      });
    });
    const sector = run.map.sector;
    const step = run.col + 1;
    const hint = avail.size
      ? (run.col < 0 ? "항로를 골라 <b>출항</b>하세요." : "다음 항로를 고르세요. 한 번 지나간 길로는 돌아갈 수 없습니다.")
      : "이 구역의 끝입니다.";
    return `<div class="map-screen">
      <img class="map-bg" src="${SB.img("bg_map")}" alt=""><div class="map-bg-veil" style="background:radial-gradient(80% 60% at 50% 45%, rgba(9,25,32,.25), rgba(6,18,24,.88) 90%), linear-gradient(180deg, ${sector.id === 1 ? "rgba(40,60,40,.62)" : sector.id === 2 ? "rgba(18,32,55,.68)" : "rgba(60,24,20,.68)"} 0%, rgba(8,20,27,.35) 45%, rgba(6,16,22,.95) 100%)"></div>
      <div class="map-body">
        <div class="status-bar">
          <div class="hull-mini"><div class="lb"><span>선체</span><span class="num">${run.hull} / ${run.hullMax}</span></div>
            <div class="bar hull"><i style="width:${(run.hull / run.hullMax) * 100}%"></i></div></div>
          <div class="sector-tag">${sector.name}<span class="muted"> · ${step}/7</span></div>
          <div class="scrap"><img src="${SB.img("r_coin")}" alt="">${run.scrap}</div>
          <button class="icon-btn" data-act="nav:settings">⚙</button>
        </div>
        <div class="map-canvas">
          <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
          ${nodesHtml}
        </div>
        <div class="map-hint">${hint}${run.refitHeal > 0 && run.col < 0 ? `<br><span style="color:#8fd08a">구역 정비 지원 — 선체 +${run.refitHeal} · 구획 1칸 수리 완료</span>` : ""}${run.dailyMods ? "<br><span style=\"color:#79b6c9\">오늘의 조건</span> " + run.dailyMods.map((m) => `<b>${m.name}</b> ${m.desc}`).join(" · ") : ""}</div>
        <div class="map-bottom"><div style="flex:1">
          <div class="map-tabs">
            ${[["crew", "선원"], ["weapon", "무기"], ["relic", "유물"], ["ship", "함선"]].map(([k, n]) => `<div class="tab ${UI.mapTab === k ? "on" : ""}" data-act="maptab:${k}">${n}</div>`).join("")}
          </div>
          <div class="map-tabbody">${mapTabBody(run)}</div>
        </div></div>
      </div>
    </div>`;
  }

  function mapTabBody(run) {
    if (UI.mapTab === "crew") {
      return run.crew.map((c, i) => {
        const cc = SB.CREW_CLASSES[c.cls];
        return `<div class="inv-row"><img src="${SB.img(cc.icon)}" alt=""><div class="grow"><div class="nm">${esc(c.name)} <span class="tiny muted">${cc.name} · ${SB.ROOM[c.room].name}</span></div><div class="ds">${cc.desc}</div></div><div class="num small" style="color:${c.hp < c.maxHp ? "#e0785c" : "#8fd08a"}">${c.hp}/${c.maxHp}</div></div>`;
      }).join("");
    }
    if (UI.mapTab === "weapon") {
      return run.weapons.map((w) => {
        const d = SB.WEAPONS[w.id];
        return `<div class="inv-row"><img src="${SB.img(d.icon)}" alt=""><div class="grow"><div class="nm">${d.name}</div><div class="ds">동력 ${d.power} · 충전 ${SB.chargeTicks(run, d.id)} · 피해 ${d.dmg}${d.shots > 1 ? "×" + d.shots : ""}</div></div></div>`;
      }).join("") + (run.weapons.length < run.slots ? `<div class="inv-row muted tiny">빈 포문 ${run.slots - run.weapons.length}개 — 전투 보상으로 채우세요</div>` : "");
    }
    if (UI.mapTab === "relic") {
      if (!run.relics.length) return '<div class="inv-row muted tiny">아직 유물이 없습니다.</div>';
      return run.relics.map((id) => { const r = SB.RELICS[id]; return `<div class="inv-row"><img src="${SB.img(r.icon)}" alt=""><div class="grow"><div class="nm">${r.name}</div><div class="ds">${r.desc}</div></div></div>`; }).join("");
    }
    const ship = SB.SHIP[run.shipId];
    const perkRow = `<div class="inv-row"><img src="${SB.img("ui_emblem")}" alt=""><div class="grow"><div class="nm">${ship.name} <span class="tiny muted">고유 성능</span></div><div class="ds"><b style="color:#ffe6b8">◆ ${ship.perkName}</b> ${ship.perkDesc}${run.shipMod ? ` · <span style="color:#8fd08a">개조: ${ship.mod.name}</span>` : ` · <span style="color:#e8b34a">개조 가능: ${ship.mod.name} (정비소 ${ship.mod.cost})</span>`}</div></div></div>`;
    return perkRow + SB.ROOMS.map((r) => {
      const dmg = run.systems[r.id].dmg;
      return `<div class="inv-row"><img src="${SB.img(r.icon)}" alt=""><div class="grow"><div class="nm">${r.name} <span class="tiny muted">최대 ${run.caps[r.id]}</span></div><div class="ds">${r.desc}${dmg ? ` · <span style="color:#e0785c">손상 ${dmg}칸</span>` : ""}</div></div>
        ${dmg ? `<button class="btn small ghost" data-act="fixsys:${r.id}">수리 10</button>` : ""}</div>`;
    }).join("") + `<div class="inv-row"><img src="${SB.img("r_gear")}" alt=""><div class="grow"><div class="nm">에테르 반응로</div><div class="ds">총 동력 ${run.reactor} · 남은 ${SB.freePower(run)}</div></div></div>`;
  }

  /* ---------- 전투 ---------- */
  const US_ANCHOR = { helm: [54, 30], ward: [44, 52], gun: [68, 58], boiler: [34, 54], workshop: [24, 46] };
  const THEM_ANCHOR = { helm: [42, 26], ward: [32, 50], gun: [52, 55], boiler: [64, 58], workshop: [70, 48] };
  const COACH = [
    "적의 <b>급소 칩</b>(조타·방벽·포대·보일러)을 누르면 그곳을 조준합니다. 적 선체를 0으로 만들면 승리!",
    "무기를 누르면 <b>장전</b>됩니다. 포대 동력이 모자라면 알아서 채워 드려요.",
    "이제 <b>일제사격</b>! 준비된 무기가 한꺼번에 날아갑니다.",
  ];
  const TAGNAME = { pierce: "관통", precise: "정밀", fire: "화재", breach: "파공", hull: "선체", aoe: "광역", sbreak: "방벽분쇄", repair: "수리", buff: "회피", wardAdd: "방벽", drone: "드론", ion: "이온", spread: "산포", loot: "인양" };

  function abilitiesFor(run) {
    const list = [
      { id: "overcharge", name: "과열 장전", d: "충전 +2", cost: 2 },
      { id: "dodge", name: "비상 회피", d: "회피 +35%", cost: 2 },
      { id: "ward", name: "응급 방벽", d: "방벽 +2", cost: 2 },
    ];
    if (run.shipId === "ironside") list.push({ id: "armor", name: "장갑 태세", d: "피해 -2", cost: 2 });
    else if (run.shipId === "gull") list.push({ id: "dive", name: "급강하", d: "회피 +50%", cost: 2 });
    else if (run.shipId === "swan") list.push({ id: "drone", name: "수리 드론", d: "2칸 수리", cost: 2 });
    return list;
  }

  function setCoach(n) {
    UI.coach = (n == null || n > 2) ? null : n;
    render();
  }

  function viewBattle() {
    const b = UI.battle, run = UI.run;
    if (!b) { go("map"); return ""; }
    const E = b.enemy;
    const ship = SB.SHIP[run.shipId];
    const tele = SB.telegraph(b);
    const eff = (s) => SB.effCap(run, s);
    const sid = run.map.sector.id;
    const soon = tele[0];
    const incoming = !!soon && soon.left === 0;

    /* 적 위협 — 가장 급한 한 건만 한 줄로 */
    const threat = soon
      ? `<span class="threat ${incoming ? "hot" : ""}">${incoming ? "⚠" : "▸"} ${SB.ROOM[soon.room].short} ${soon.dmg}${soon.shots > 1 ? "×" + soon.shots : ""} 피해 · ${incoming ? "이번 턴" : soon.left + "턴 뒤"}</span>${tele.length > 1 ? `<span class="threat more">+${tele.length - 1}</span>` : ""}`
      : `<span class="threat calm">적 포문 침묵</span>`;

    /* 적 급소 = 표적 (아래 칩으로 고르고, 조준선은 적 함선 위에 뜬다) */
    const TARGETS = ["helm", "ward", "gun", "boiler"];
    const tchips = TARGETS.map((rid) => {
      const r = SB.ROOM[rid];
      const sel = b.target === rid;
      const cells = E.cells[rid] || 0, max = E.maxCells[rid];
      return `<button class="tchip ${sel ? "sel" : ""} ${cells <= 0 ? "dead" : ""}" data-act="target:${rid}" aria-label="${r.name} 표적">
        <img src="${SB.img(r.icon)}" alt="">
        <span class="tn">${r.short}</span>
        <span class="tc">${pipRow(cells, max, max)}</span>
        ${E.fire[rid] ? `<img class="tmk" src="${SB.img("w_flame")}" alt="화재">` : ""}
        ${E.breach[rid] ? `<img class="tmk" src="${SB.img("s_hull")}" alt="파공">` : ""}
        ${E.ion && E.ion[rid] ? `<img class="tmk io" src="${SB.img("w_ion")}" alt="이온">` : ""}
      </button>`;
    }).join("");

    const esm = TARGETS.map((rid) => {
      const a2 = THEM_ANCHOR[rid];
      let h = "";
      if (E.fire[rid]) h += `<img class="sst fi" data-room="${rid}" data-dy="-5" src="${SB.img("w_flame")}" alt="화재" style="left:${a2[0]}%;top:${a2[1]}%">`;
      if (E.breach[rid]) h += `<img class="sst br" data-room="${rid}" data-dy="7" src="${SB.img("s_hull")}" alt="파공" style="left:${a2[0]}%;top:${a2[1]}%">`;
      if (E.ion && E.ion[rid]) h += `<img class="sst io" data-room="${rid}" data-dx="7" src="${SB.img("w_ion")}" alt="이온" style="left:${a2[0]}%;top:${a2[1]}%">`;
      return h;
    }).join("");

    const aimRoom = TARGETS.includes(b.target) ? b.target : "gun";
    const aimA = THEM_ANCHOR[aimRoom] || [50, 50];
    const aimSnap = UI.lastTarget !== undefined && UI.lastTarget !== aimRoom;
    UI.lastTarget = aimRoom;
    const aim = `<div class="aim ${aimSnap ? "snap" : ""}" data-room="${aimRoom}" style="left:${aimA[0]}%;top:${aimA[1]}%">
        <span class="aim-ring"></span><span class="aim-dot"></span>
        <span class="aim-l"></span><span class="aim-r"></span><span class="aim-t"></span><span class="aim-b"></span>
        <b class="aim-lb">${SB.ROOM[aimRoom].short}</b>
      </div>`;

    /* 내 구획 = 동력 타일 (탭 = +1, 왼쪽 − = −1) */
    const tiles = SB.ROOMS.map((r) => {
      const p = run.power[r.id] || 0, cap = run.caps[r.id];
      const dmg = run.systems[r.id].dmg, ion = run.systems[r.id].ion;
      const danger = tele.some((t) => t.room === r.id && t.left <= 1);
      const crew = b.crew.map((c, i) => ({ c, i })).filter((o) => o.c.hp > 0 && o.c.room === r.id);
      return `<div class="ptile ${danger ? "danger" : ""} ${UI.selCrew != null ? "pick" : ""}" data-act="power:${r.id}:1" role="button" aria-label="${r.name} 동력 +1">
        <button class="pminus" data-act="power:${r.id}:-1" ${p <= 0 ? "disabled" : ""} aria-label="${r.name} 동력 -1">−</button>
        <div class="pbody">
          <img class="picon" src="${SB.img(r.icon)}" alt="">
          <span class="pname">${r.short}</span>
          <span class="pnum">${p}<s>/${cap}</s></span>
          <span class="pcells">${pipRow(p, Math.max(cap, p), eff(r.id))}</span>
        </div>
        ${crew.length ? `<span class="pcrew">${crew.map((o) => `<span class="cr" data-act="crew:${o.i}"><img src="${SB.img(SB.CREW_CLASSES[o.c.cls].icon)}" alt="${SB.CREW_CLASSES[o.c.cls].name}"></span>`).join("")}</span>` : ""}
        ${dmg ? '<span class="pdmask"></span>' : ""}
        ${ion ? `<span class="pion">이온 ${ion}</span>` : ""}
        ${danger ? '<span class="pdanger"></span>' : ""}
      </div>`;
    }).join("");

    /* 무기 카드 */
    const wrows = b.weapons.map((inst, i) => {
      const d = SB.WEAPONS[inst.id];
      const need = SB.chargeTicks(run, inst.id);
      const powered = !!run.weapons[i].powered;
      const willFire = powered && inst.charge + 1 >= need;
      const kind = d.tags.includes("repair") ? "수리" : d.tags.includes("buff") ? "회피" : d.tags.includes("ion") ? "이온" : d.tags.includes("loot") ? "인양" : d.tags.includes("spread") ? "산포" : d.tags.includes("wardAdd") ? "방벽" : "피해";
      const val = (kind === "피해" || kind === "이온" || kind === "인양") ? d.dmg + (d.shots > 1 ? "×" + d.shots : "") : "";
      const state = d.drone ? (willFire ? "발진 준비" : "자율 충전") : !powered ? "동력 " + d.power + " 필요" : willFire ? "발사 준비" : `충전 ${Math.min(inst.charge, need)}/${need}`;
      return `<div class="wcard ${willFire ? "ready" : ""} ${powered ? "on" : "off"} ${d.drone ? "drone" : ""} ${UI.coach === 1 && i === 0 ? "want" : ""}" data-act="weapon:${i}" role="button" aria-label="${d.name}">
        <img class="wicon" src="${SB.img(d.icon)}" alt="">
        <div class="wmid">
          <div class="wtitle"><b>${d.name}</b><span class="wkind">${kind}${val ? " " + val : ""}</span></div>
          <div class="wcharge">${pipRow(Math.min(inst.charge, need), need, need)}<span class="wstate">${state}</span></div>
        </div>
        <span class="wgo">${willFire ? "발사!" : d.drone ? "자율" : powered ? "충전 중" : "장전"}</span>
      </div>`;
    }).join("") || `<div class="wcard off" style="justify-content:center"><span class="wstate">장착된 무기가 없습니다 — 포대를 수리하거나 무기를 얻으세요</span></div>`;

    const steam = `<div class="steam-row">
      <div class="steam-meter">증기<b>${b.steam}</b><s>/${b.steamMax}</s></div>
      ${abilitiesFor(run).map((a) => `<button class="sbtn" data-act="steam:${a.id}" ${b.steam < a.cost ? "disabled" : ""}><b>${a.name}</b><span>${a.d}</span></button>`).join("")}
    </div>`;

    const readyCount = b.weapons.filter((inst, i) => run.weapons[i].powered && inst.charge + 1 >= SB.chargeTicks(run, inst.id)).length;
    const last = b.log.length ? b.log[b.log.length - 1] : null;

    const sky = sid === 2
      ? "radial-gradient(120% 80% at 50% 10%, #6b7f9e 0%, #405672 40%, #24344a 75%, #131c2a 100%)"
      : sid === 3
      ? "radial-gradient(120% 80% at 50% 10%, #b06a45 0%, #7a3f30 40%, #3d201c 75%, #1a0e0c 100%)"
      : "radial-gradient(120% 80% at 50% 10%, #f2cc7b 0%, #d9a45f 40%, #9b7550 75%, #4a3a30 100%)";
    const isle = sid === 1 ? "sky_isle_a" : "sky_isle_b";

    return `<div class="battle" style="--sky:${sky}">
      <img class="battle-bg" src="${SB.img(run.map.sector.bg)}" alt=""><div class="battle-shade"></div>

      <div class="enemy-hud">
        <div class="eh-row">
          <div class="eh-name">${esc(E.name)}${E.boss ? '<span class="botag">보스</span>' : E.elite ? '<span class="botag">정예</span>' : ""}${E.enraged ? '<span class="botag rage">격노</span>' : ""}</div>
          <div class="eh-hull"><div class="bar enemy"><i style="width:${(E.hull / E.hullMax) * 100}%"></i><span>${E.hull} / ${E.hullMax}</span></div></div>
          <button class="icon-btn hud-btn" data-act="battlehelp" aria-label="전투 도움말">?</button>
          <button class="icon-btn hud-btn" data-act="pause" aria-label="일시정지">Ⅱ</button>
        </div>
        <div class="eh-sub">
          <span class="chip">방벽 <b>${E.ward}</b></span>
          <span class="chip">회피 <b>${E.evade}%</b></span>
          ${threat}
        </div>
        <div class="eh-targets ${UI.coach === 0 ? "want" : ""}">${tchips}</div>
      </div>

      <div class="lane s${sid} ${incoming ? "incoming" : ""}">
        <div class="sky-far" style="background-image:url('${SB.img(run.map.sector.bg)}')"></div>
        <div class="sky-haze"></div>
        <div class="weather"></div>
        <img class="sky-isle" src="${SB.img(isle)}" alt="">
        <img class="sky-wisp w1" src="${SB.img("sky_wisp_a")}" alt="">
        <img class="sky-cloud c1" src="${SB.img("sky_cloud_c")}" alt="">
        <img class="sky-wisp w2" src="${SB.img("sky_wisp_b")}" alt="">
        <img class="sky-cloud c2" src="${SB.img("sky_cloud_b")}" alt="">
        <img class="sky-cloud c3" src="${SB.img("sky_cloud_a")}" alt="">
        <img class="sky-cloud c2 c2b" src="${SB.img("sky_cloud_c")}" alt="">
        <img class="sky-cloud c3 c3b" src="${SB.img("sky_cloud_b")}" alt="">
        <div class="speedline l1"></div>
        <div class="speedline l2"></div>
        <div class="sea"></div>
        <div class="shipbox us"><img class="ship us" src="${SB.img(ship.sprite)}" alt="">
          ${SB.ROOMS.map((r) => {
            const a2 = US_ANCHOR[r.id];
            let h = "";
            if (b.fires[r.id]) h += `<img class="sst fi" data-room="${r.id}" data-dy="-5" src="${SB.img("w_flame")}" alt="화재" style="left:${a2[0]}%;top:${a2[1]}%">`;
            if (b.breaches[r.id]) h += `<img class="sst br" data-room="${r.id}" data-dy="7" src="${SB.img("s_hull")}" alt="파공" style="left:${a2[0]}%;top:${a2[1]}%">`;
            if (run.systems[r.id].ion) h += `<img class="sst io" data-room="${r.id}" data-dx="7" src="${SB.img("w_ion")}" alt="이온" style="left:${a2[0]}%;top:${a2[1]}%">`;
            return h;
          }).join("")}
        </div>
        <div class="shipbox them ${UI.coach === 0 ? "want" : ""}">
          <img class="ship them" src="${SB.img(E.sprite)}" alt="">
          ${esm}
          ${aim}
        </div>
        <div class="turn-flag"><span>턴</span><b>${b.tick}</b></div>
        ${incoming ? '<div class="incoming-tag">적 포격 준비</div>' : ""}
      </div>

      <div class="me-hud">
        <span class="mh-name">${ship.name}</span>
        <div class="bar hull"><i style="width:${(b.hull / b.hullMax) * 100}%"></i><span>선체 ${b.hull} / ${b.hullMax}</span></div>
        <span class="pwr-free ${SB.freePower(run) > 0 ? "has" : ""}">여유 동력 <b>${SB.freePower(run)}</b></span>
      </div>

      <div class="power-row">${tiles}</div>
      <div class="weapons">${wrows}</div>
      ${steam}
      <div class="ticker ${last ? last.t[0] : ""}">${last ? esc(last.msg) : "적 함선의 급소를 눌러 표적을 정하고, 무기를 장전한 뒤 일제사격하세요."}</div>

      ${UI.coach != null ? `<div class="coach"><div class="coach-t">${COACH[UI.coach]}</div><button class="coach-x" data-act="coachskip">건너뛰기</button></div>` : ""}
      <div class="actions">
        <button class="volley-btn ${readyCount ? "" : "wait"} ${UI.coach === 2 ? "want" : ""}" data-act="volley">
          <span class="vb-main">${readyCount ? "일제사격" : "다음 턴"}</span>
          <span class="vb-sub">${readyCount ? `준비된 무기 ${readyCount}문 발사 · 다음 턴으로` : "발사 준비된 무기 없음 · 다음 턴으로"}</span>
        </button>
        <button class="auto-btn ${UI.auto ? "on" : ""}" data-act="auto">${UI.auto ? "자동<br>" + UI.meta.settings.speed + "x" : "수동"}</button>
      </div>
    </div>`;
  }

  /* ---------- 전장 좌표 ---------- */
  // object-fit: contain 으로 상자 안에 실제로 그려진 그림 영역을 구한다
  function artBox(box) {
    const img = box.querySelector("img.ship");
    const r = box.getBoundingClientRect();
    const nat = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1.92;
    let w = r.width, h = w / nat;
    if (h > r.height) { h = r.height; w = h * nat; }
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }
  function lanePoint(lane, side, room) {
    const lr = lane.getBoundingClientRect();
    const box = lane.querySelector(".shipbox." + side);
    if (!box) return { x: lr.width / 2, y: lr.height / 2 };
    const r = artBox(box);
    const a = (side === "us" ? US_ANCHOR : THEM_ANCHOR)[room] || [50, 50];
    return { x: r.left - lr.left + (r.width * a[0]) / 100, y: r.top - lr.top + (r.height * a[1]) / 100 };
  }
  // 조준선·상태 아이콘을 실제 그림 위 좌표에 붙인다
  function placeShipMarks() {
    const lane = document.querySelector(".lane");
    if (!lane) return;
    lane.querySelectorAll(".shipbox").forEach((box) => {
      const side = box.classList.contains("us") ? "us" : "them";
      // .shipbox 가 position:absolute 이므로 자식의 left/top 은 상자 기준 좌표다
      const bb = box.getBoundingClientRect();
      const r = artBox(box);
      const put = (el, room, dx, dy) => {
        const a = (side === "us" ? US_ANCHOR : THEM_ANCHOR)[room] || [50, 50];
        el.style.left = Math.round(r.left - bb.left + (r.width * (a[0] + (dx || 0))) / 100) + "px";
        el.style.top = Math.round(r.top - bb.top + (r.height * (a[1] + (dy || 0))) / 100) + "px";
      };
      const aim = box.querySelector(".aim");
      if (aim) put(aim, aim.getAttribute("data-room"));
      box.querySelectorAll(".sst").forEach((el) => put(el, el.getAttribute("data-room"), Number(el.getAttribute("data-dx") || 0), Number(el.getAttribute("data-dy") || 0)));
    });
  }

  function fxNode(lane, cls, x, y) {
    const el = document.createElement("div");
    el.className = cls;
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
    lane.appendChild(el);
    return el;
  }
  function autoRemove(el, ms) { setTimeout(() => { if (el && el.isConnected) el.remove(); }, ms); return el; }

  /* 포구 섬광 → 포탄 궤적 → 착탄 */
  function shoot(lane, from, to, opts) {
    opts = opts || {};
    const en = opts.enemy;
    autoRemove(fxNode(lane, "muzzle " + (en ? "en" : ""), from.x, from.y), 340);
    if (en) autoRemove(fxNode(lane, "puff", from.x, from.y), 700);
    const dx = to.x - from.x, dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const dur = Math.max(180, Math.min(330, dist * 1.05));
    const arc = Math.min(54, dist * 0.19);
    const p = document.createElement("i");
    p.className = "shell" + (en ? " en" : "") + (opts.kind === "ion" ? " io" : "") + (opts.kind === "wide" ? " wide" : "");
    p.style.left = Math.round(from.x) + "px";
    p.style.top = Math.round(from.y) + "px";
    lane.appendChild(p);
    const anim = p.animate([
      { transform: "translate(0,0) scale(.55)", opacity: 1 },
      { transform: `translate(${(dx * 0.45).toFixed(1)}px, ${(dy * 0.45 - arc).toFixed(1)}px) scale(1)`, offset: 0.5 },
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(.85)`, opacity: 1 },
    ], { duration: dur, easing: "cubic-bezier(.3,.35,.65,1)", fill: "forwards" });
    anim.onfinish = () => { p.remove(); if (opts.hit) opts.hit(); };
  }

  /* 착탄 — 폭발 + 피해 숫자 + 함선 흔들림 */
  function boom(lane, x, y, kind, dmg) {
    autoRemove(fxNode(lane, "boom " + (kind || ""), x, y), 700);
    autoRemove(fxNode(lane, "boomflash " + (kind || ""), x, y), 340);
    for (let i = 0; i < 7; i++) {
      const a2 = Math.random() * Math.PI * 2, dd = 16 + Math.random() * 30;
      const el2 = fxNode(lane, "debris", x, y);
      el2.style.background = i % 2 ? "#ffd06a" : "#ff8a3a";
      const an = el2.animate([
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(${(Math.cos(a2) * dd).toFixed(1)}px, ${(Math.sin(a2) * dd + 12).toFixed(1)}px) scale(.4)`, opacity: 0 },
      ], { duration: 380 + Math.random() * 260, easing: "cubic-bezier(.2,.7,.4,1)" });
      an.onfinish = () => el2.remove();
    }
    if (dmg) {
      const n = autoRemove(fxNode(lane, "dmgnum " + (kind === "enemy" ? "us" : ""), x, y - 20), 1300);
      n.textContent = (kind === "enemy" ? "−" : "") + dmg;
    }
    const box = lane.querySelector(kind === "enemy" ? ".shipbox.us" : ".shipbox.them");
    if (box) {
      box.classList.add("shake", "flash");
      setTimeout(() => box.classList.remove("shake", "flash"), 200);
    }
    lane.classList.remove("jolt");
    void lane.offsetWidth;
    lane.classList.add("jolt");
    setTimeout(() => lane.classList.remove("jolt"), 220);
  }
  function shieldPop(lane, x, y, en) {
    autoRemove(fxNode(lane, "shieldring" + (en ? " en" : ""), x, y), 620);
    const t = autoRemove(fxNode(lane, "floattxt", x, y - 10), 820);
    t.textContent = "방벽";
  }

  function afterBattleRender() {
    const b = UI.battle;
    if (!b) return;
    placeShipMarks();
    const fx = b._fx;
    b._fx = null;
    if (!fx || !fx.length) return;
    const lane = document.querySelector(".lane");
    if (!lane) return;
    const isP = (f) => (f.from || "player") === "player";
    let t = 0, last = 0;

    const playerTarget = b.target || "gun";
    fx.forEach((f) => {
      if (f.kind === "volley") return;
      const seq = (delay, fn) => setTimeout(() => { if (lane.isConnected) fn(); }, delay);

      if (f.kind === "hit") {
        const room = f.room || playerTarget;
        const pl = isP(f);
        const from = lanePoint(lane, pl ? "us" : "them", pl ? "gun" : "gun");
        const to = lanePoint(lane, pl ? "them" : "us", room);
        const d = t; t += 110; last = Math.max(last, d + 440);
        seq(d, () => {
          if (pl) sfx("cannon");
          shoot(lane, from, to, {
            enemy: !pl,
            hit: () => {
              boom(lane, to.x, to.y - 2, pl ? "" : "enemy", f.dmg);
              sfx(pl ? "hit" : "hit");
              if (!pl) { screenFlash(); const app = document.getElementById("app"); if (app) { app.classList.add("shake"); setTimeout(() => app.classList.remove("shake"), 400); } }
            },
          });
        });
      } else if (f.kind === "block") {
        const pl = isP(f);
        const room = f.room || playerTarget;
        const from = lanePoint(lane, pl ? "us" : "them", "gun");
        const to = lanePoint(lane, pl ? "them" : "us", room);
        const d = t; t += 110; last = Math.max(last, d + 440);
        seq(d, () => shoot(lane, from, to, { enemy: !pl, hit: () => { shieldPop(lane, to.x, to.y, !pl); sfx("shield"); } }));
      } else if (f.kind === "miss" || f.kind === "dodge") {
        const pl = isP(f);
        const from = lanePoint(lane, pl ? "us" : "them", "gun");
        const base = lanePoint(lane, pl ? "them" : "us", f.room || playerTarget);
        const to = { x: base.x + (pl ? -46 : 46), y: base.y - 44 };
        const d = t; t += 110; last = Math.max(last, d + 440);
        seq(d, () => shoot(lane, from, to, {
          enemy: !pl, kind: "wide",
          hit: () => { const tx = autoRemove(fxNode(lane, "floattxt", to.x, to.y), 760); tx.textContent = "빗나감"; sfx("dodge"); },
        }));
      } else if (f.kind === "ion") {
        const to = lanePoint(lane, "them", f.room || playerTarget); const d = t; t += 130; last = Math.max(last, d + 620);
        seq(d, () => { autoRemove(fxNode(lane, "ionburst", to.x, to.y), 640); sfx("ion"); });
      } else if (f.kind === "loot") {
        const to = lanePoint(lane, "them", playerTarget); const d = t; t += 120; last = Math.max(last, d + 700);
        seq(d, () => { autoRemove(fxNode(lane, "lootspark", to.x, to.y), 700); const tx = autoRemove(fxNode(lane, "floattxt gold", to.x, to.y - 26), 760); tx.textContent = "잔해 +2"; sfx("loot"); });
      } else if (f.kind === "drone") {
        const d = SB.WEAPONS[f.id];
        const from = lanePoint(lane, "us", "gun");
        const to = lanePoint(lane, "them", playerTarget);
        const el = autoRemove(fxNode(lane, "dronefly", from.x, from.y), 900);
        el.innerHTML = d ? `<img src="${SB.img(d.icon)}" alt="">` : "";
        el.animate([
          { transform: "translate(-50%,-50%) scale(.7)", opacity: 0 },
          { transform: `translate(${(to.x - from.x) * 0.5}px, ${(to.y - from.y) * 0.5 - 40}px) translate(-50%,-50%) scale(1)`, offset: 0.55, opacity: 1 },
          { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) translate(-50%,-50%) scale(1.05)`, opacity: 0 },
        ], { duration: 760, easing: "ease-out" });
        last = Math.max(last, t + 700);
        sfx("drone");
      } else if (f.kind === "repair") {
        const p2 = lanePoint(lane, "us", "workshop");
        autoRemove(fxNode(lane, "repairspark", p2.x, p2.y), 800);
        sfx("repair");
      } else if (f.kind === "buff") {
        sfx("steam");
        const p2 = lanePoint(lane, "us", "helm");
        autoRemove(fxNode(lane, "buffring", p2.x, p2.y), 700);
      }
    });
    UI.fxLock = Date.now() + Math.min(900, last + 100);
  }

  function doVolley() {
    const b = UI.battle;
    if (!b || b.phase !== "plan" || UI.busy) return;
    if (UI.fxLock && Date.now() < UI.fxLock) return;
    UI.busy = true;
    sbAutoStop();
    sfx("click");
    SB.resolveTick(b);
    b._fx = b.fx.slice();
    render();
    checkBattleEnd();
    UI.busy = false;
    if (b.phase === "plan") checkBattleWarnings(b);
    if (UI.coach === 2) setCoach(null);
  }

  function checkBattleWarnings(b) {
    const run = UI.run;
    if (!b._warnGun && SB.effCap(run, "gun") === 0 && !b._warnGunShown) {
      b._warnGunShown = true;
      toast("포대가 파손되었습니다 — 선원을 포대로 보내 수리하세요", 2600);
    } else if (!b._warnLoad && b.tick > 0 && b.weapons.every((w, i) => !run.weapons[i].powered) && !b._warnLoadShown) {
      b._warnLoadShown = true;
      toast("장전된 무기가 없습니다 — 무기를 눌러 장전하세요", 2400);
    }
  }

  function checkBattleEnd() {
    const b = UI.battle;
    if (!b) return;
    if (b.phase === "won") {
      banner("격침!", ""); sfx("win");
      setTimeout(() => { if (UI.battle === b) onBattleWin(); }, 1100);
    } else if (b.phase === "lost") {
      banner("침몰", "lose");
      if (UI.meta.settings.sound !== false) SB.Audio.sfx("lose");
      setTimeout(() => { if (UI.battle === b) onBattleLost(); }, 1100);
    } else if (UI.auto) scheduleAuto();
  }

  function scheduleAuto() {
    sbAutoStop();
    const speed = UI.meta.settings.speed || 1;
    UI.autoTimer = setTimeout(() => {
      if (UI.auto && UI.battle && UI.battle.phase === "plan") doVolley();
    }, Math.round(2400 / speed));
  }
  function sbAutoStop() { if (UI.autoTimer) { clearTimeout(UI.autoTimer); UI.autoTimer = null; } }

  function onBattleWin() {
    const b = UI.battle, run = UI.run;
    if (!b) return;
    run.hull = Math.max(1, b.hull);
    run.crew = b.crew.map((c) => Object.assign({}, c));
    run.stats.wins++;
    const def = b.enemy.def;
    const ctx = b.opts || {};
    if (ctx.eventBattle) {
      UI.battle = null; UI.postBattle = null;
      saveRun(); go("map"); return;
    }
    const baseScrap = def.scrap || 18;
    UI.lastGain = SB.scrapGain(run, ctx.elite ? Math.round(baseScrap * 1.35) : baseScrap) + (SB.modValue(run, "killScrap") || 0);
    if (def.boss && run.hull < run.hullMax) {
      const heal = Math.min(6, run.hullMax - run.hull);
      run.hull += heal;
      toast("보스 격침 — 선체 +" + heal);
    }
    const isBoss = !!def.boss;
    const relics = isBoss ? SB.rollRelicChoices(run, 3) : b.enemy.elite ? SB.rollRelicChoices(run, 2) : null;
    const weapons = SB.rollWeaponChoices(run, 3, { rarityBoost: isBoss });
    UI.reward = {
      scrap: UI.lastGain,
      weapons,
      relics,
      isBoss,
      final: !!def.final,
      title: isBoss ? "보스 격침" : b.enemy.elite ? "정예 격침" : "전투 승리",
    };
    UI.battle = null;
    go("reward");
  }

  function onBattleLost() {
    const run = UI.run;
    run.hull = 0;
    run.finished = true;
    run.won = false;
    UI.battle = null;
    const got = finishRun();
    sfx("lose");
    UI.result = { won: false, ach: got };
    go("result");
  }

  function finishRun() {
    const run = UI.run;
    const meta = UI.meta;
    meta.runs++;
    if (run.won) meta.wins++;
    if (run.sectorIndex + 1 > (meta.best.sector || 0) || (run.won && run.asc > (meta.best.asc || 0))) {
      meta.best.sector = Math.max(meta.best.sector || 0, run.sectorIndex + 1);
      if (run.won) meta.best.asc = Math.max(meta.best.asc || 0, run.asc);
    }
    SB.commitTotals(run, meta);
    const got = SB.checkAchievements(run, meta);
    got.forEach((id) => {
      const a = SB.ACH.find((x) => x.id === id);
      if (a && a.unlock && !meta.unlocked.includes(a.unlock)) meta.unlocked.push(a.unlock);
    });
    saveMeta();
    localStorage.removeItem(RUN_KEY);
    return got;
  }

  /* ---------- 보상 ---------- */
  function viewReward() {
    const r = UI.reward, run = UI.run;
    if (!r) { go("map"); return ""; }
    const cards = r.relics
      ? r.relics.map((rel, i) => `<button class="card" data-act="pickrelic:${i}">
          <img src="${SB.img(rel.icon)}" alt="">
          <div class="grow"><div class="cn">${rel.name}</div><div class="cd">${rel.desc}</div></div>
          <span class="cr" style="color:#b48ae0">유물</span></button>`).join("")
      : r.weapons.map((w, i) => `<button class="card" data-act="pickweapon:${i}">
          <img src="${SB.img(w.icon)}" alt="">
          <div class="grow"><div class="cn">${w.name}</div><div class="cd">${w.desc}<br>동력 ${w.power} · 충전 ${w.charge} · 피해 ${w.dmg}${w.shots > 1 ? "×" + w.shots : ""}${w.tags.length ? " · " + w.tags.map((t) => ({ pierce: "방벽무시", precise: "회피무시", fire: "화재", breach: "파공", hull: "선체", aoe: "광역", sbreak: "방벽분쇄", repair: "수리", buff: "회피", wardAdd: "방벽", drone: "드론", ion: "이온", spread: "산포", loot: "인양" }[t] || t)).join("·") : ""}</div></div>
          <span class="cr" style="color:${SB.RARITY_COLOR[w.rarity]}">${SB.RARITY_NAME[w.rarity]}</span></button>`).join("");
    return `<div class="sheet">
      <div class="sheet-head"><div class="grow"><div class="ttl">${r.title}</div><div class="sub">잔해 +${r.scrap} · 남은 잔해 ${run.scrap}</div></div></div>
      <div class="sheet-body">
        <div class="small muted">${r.relics ? "유물 하나를 고르세요." : "무기 하나를 고르세요. 무기고가 가득이면 건너뛸 수 있습니다."}</div>
        <div class="cards">${cards}</div>
      </div>
      <div style="padding:8px 12px 12px" class="row">
        <button class="btn ghost grow" data-act="skipreward">건너뛰기 (+${r.relics ? 20 : 15} 잔해)</button>
      </div>
    </div>`;
  }

  function leaveReward(extra) {
    if (extra) { UI.run.scrap += extra; UI.run.stats.scrap += extra; }
    const r = UI.reward;
    UI.reward = null;
    if (r && r.final) {
      UI.run.finished = true; UI.run.won = true;
      const got = finishRun();
      UI.result = { won: true, ach: got };
      go("result");
      return;
    }
    if (r && r.isBoss) {
      const more = SB.nextSector(UI.run);
      if (!more) {
        UI.run.finished = true; UI.run.won = true;
        const got = finishRun();
        UI.result = { won: true, ach: got };
        go("result");
        return;
      }
      toast("새 구역: " + UI.run.map.sector.name + " · 정비 지원 선체 +" + (UI.run.refitHeal || 0), 2400);
    }
    saveRun();
    go("map");
  }

  /* ---------- 사건 ---------- */
  function viewEvent() {
    const ev = UI.event;
    if (!ev) { go("map"); return ""; }
    return `<div class="ev-screen" style="--art:url('${SB.img(ev.art)}')">
      <div class="ev-art"><img src="${SB.img(ev.art)}" alt=""><div class="fade"></div><div class="ev-title">${ev.title}</div></div>
      <div class="ev-body">
        <div class="ev-text">${ev.text}</div>
        <div class="choices">
          ${ev.choices.map((c, i) => {
            const need = c.req && c.req.scrap;
            const locked = need && UI.run.scrap < need;
            return `<button class="choice ${locked ? "locked" : ""}" data-act="choice:${i}">
              <span class="cl">${c.label}</span><span class="cs">${c.sub}${locked ? " · 잔해 부족" : ""}</span></button>`;
          }).join("")}
        </div>
        <div class="ev-foot">하나를 고르면 항로 지도로 돌아갑니다</div>
      </div>
    </div>`;
  }

  function chooseEvent(i) {
    const ev = UI.event, run = UI.run;
    const c = ev.choices[i];
    if (!c) return;
    if (c.req && c.req.scrap && run.scrap < c.req.scrap) { toast("잔해가 부족합니다"); return; }
    UI.event = null;
    run.stats.events = (run.stats.events || 0) + 1;
    run.stats.eventSectors = run.stats.eventSectors || [];
    if (!run.stats.eventSectors.includes(run.map.sector.id)) run.stats.eventSectors.push(run.map.sector.id);
    if (run.stats.eventSectors.length >= 3) run.stats.allSectors = true;
    const hadBattle = (ev.choices || []).some((c) => (c.fx || []).some((f) => f.t === "battle"));
    const pickedBattle = (c.fx || []).some((f) => f.t === "battle");
    if (hadBattle && !pickedBattle) run.stats.peace = (run.stats.peace || 0) + 1;
    let pendingBattle = null;
    sbAutoStop();
    (c.fx || []).forEach((fx) => {
      if (fx.t === "scrap") {
        let v = fx.v;
        if (v > 0) v = Math.round(v * (1 + (SB.modValue(run, "eventScrap") || 0)));
        run.scrap = Math.max(0, run.scrap + v);
        if (v > 0) run.stats.scrap += v;
        if (v) toast((v > 0 ? "+" : "") + v + " 잔해");
      } else if (fx.t === "hull") {
        run.hull = SB.clamp(run.hull + fx.v, 1, run.hullMax);
        toast((fx.v > 0 ? "+" : "") + fx.v + " 선체");
      } else if (fx.t === "crewHp") {
        run.crew.forEach((cr) => { cr.hp = SB.clamp(cr.hp + fx.v, 1, cr.maxHp); if (fx.v > 0) cr.hp = Math.min(cr.maxHp, cr.hp); });
        toast((fx.v > 0 ? "+" : "") + fx.v + " 선원 체력");
      } else if (fx.t === "relic") {
        const pool = SB.rollRelicChoices(run, 1);
        if (pool[0]) { SB.addRelic(run, pool[0].id); toast("유물 획득: " + pool[0].name); sfx("coin"); }
      } else if (fx.t === "weapon") {
        if (run.weapons.length >= run.slots) { run.scrap += 25; toast("무기고가 가득 — 잔해 +25"); }
        else { const w = SB.rollWeaponChoices(run, 1)[0]; if (w) { SB.addWeapon(run, w.id); toast("무기 획득: " + w.name); } }
      } else if (fx.t === "repairAll") {
        SB.ROOMS.forEach((r) => (run.systems[r.id].dmg = 0));
        toast("모든 구획 수리");
      } else if (fx.t === "upgrade") {
        if (fx.sys === "reactor") { run.reactor++; toast("반응로 +1"); }
        else if (fx.sys) { run.caps[fx.sys]++; toast(SB.ROOM[fx.sys].name + " 최대 +1"); }
      } else if (fx.t === "weakNext") {
        run.weakNext = true; toast("다음 전투 적이 약해집니다");
      } else if (fx.t === "steamNext") {
        run.steamCarry = (run.steamCarry || 0) + fx.v; toast("다음 전투 증기 +" + fx.v);
      } else if (fx.t === "crew") {
        if (SB.addCrew(run)) toast("새 선원이 합류했습니다");
      } else if (fx.t === "battle") {
        pendingBattle = { elite: !!fx.elite };
      } else if (fx.t === "gamble") {
        if (run.rng() < 0.5) { run.scrap += 45; toast("1위! 잔해 +45"); }
        else { run.hull = Math.max(1, run.hull - 5); toast("추락 — 선체 -5"); }
      }
    });
    if (pendingBattle) {
      saveRun();
      const node = UI.eventNode;
      const sector = run.map.sector;
      const pool = pendingBattle.elite ? sector.elites : sector.enemies;
      const enemyId = pool[Math.floor(run.rng() * pool.length)];
      UI.postBattle = "map";
      beginBattle(enemyId, { eventBattle: true, elite: pendingBattle.elite, weak: run.weakNext });
      if (run.weakNext) run.weakNext = false;
      return;
    }
    saveRun();
    go("map");
  }

  /* ---------- 상점 ---------- */
  function enterShop(node) {
    const run = UI.run;
    run.stats.shops = (run.stats.shops || 0) + 1;
    if (!node.shop) {
      node.shop = {
        weapons: SB.rollWeaponChoices(run, 3).map((w) => w.id),
        relic: SB.rollRelicChoices(run, 1)[0].id,
        sold: {},
      };
    }
    UI.shopNode = node;
    UI.screen = "shop";
    render();
  }

  function viewShop() {
    const run = UI.run, node = UI.shopNode;
    if (!node) { go("map"); return ""; }
    const shop = node.shop;
    const items = shop.weapons.map((id, i) => {
      const d = SB.WEAPONS[id];
      const price = SB.priceOf(run, d.price);
      const sold = shop.sold["w" + i];
      const full = run.weapons.length >= run.slots;
      return `<div class="shop-item panel ${sold ? "muted" : ""}">
        <img src="${SB.img(d.icon)}" alt="">
        <div class="grow"><div class="si-name">${d.name} <span class="tiny" style="color:${SB.RARITY_COLOR[d.rarity]}">${SB.RARITY_NAME[d.rarity]}</span></div><div class="si-desc">${d.desc}<br>동력 ${d.power} · 충전 ${d.charge} · 피해 ${d.dmg}${d.shots > 1 ? "×" + d.shots : ""}</div></div>
        ${sold ? '<span class="tiny muted">판매됨</span>' : `<button class="btn small ${run.scrap < price ? "ghost" : ""}" data-act="buyw:${i}" ${run.scrap < price ? "disabled" : ""}>${full ? "교체 " + price : price + " 잔해"}</button>`}
      </div>`;
    }).join("");
    const rel = SB.RELICS[shop.relic];
    const rprice = SB.priceOf(run, 62);
    const soldR = shop.sold.relic;
    return `<div class="sheet">
      <img class="sheet-bg" src="${SB.img("bg_shop")}" alt="">
      <div class="sheet-head"><button class="icon-btn" data-act="leaveshop">←</button><div class="grow"><div class="ttl">떠돌이 상점</div><div class="sub">잔해 ${run.scrap}</div></div></div>
      <div class="sheet-body">
        <div class="small muted">${SB.TIPS[Math.floor(run.rng() * SB.TIPS.length)]}</div>
        ${items}
        <div class="shop-item panel ${soldR ? "muted" : ""}">
          <img src="${SB.img(rel.icon)}" alt="">
          <div class="grow"><div class="si-name">${rel.name} <span class="tiny" style="color:#b48ae0">유물</span></div><div class="si-desc">${rel.desc}</div></div>
          ${soldR ? '<span class="tiny muted">판매됨</span>' : `<button class="btn small ${run.scrap < rprice ? "ghost" : ""}" data-act="buyr" ${run.scrap < rprice ? "disabled" : ""}>${rprice} 잔해</button>`}
        </div>
        <div class="shop-item panel">
          <img src="${SB.img("s_hull")}" alt="">
          <div class="grow"><div class="si-name">선체 수리 +10</div><div class="si-desc">선체를 10 회복합니다.</div></div>
          <button class="btn small ${run.scrap < 30 || run.hull >= run.hullMax ? "ghost" : ""}" data-act="buyheal" ${run.scrap < 30 || run.hull >= run.hullMax ? "disabled" : ""}>30 잔해</button>
        </div>
        <div class="shop-item panel">
          <img src="${SB.img("s_workshop")}" alt="">
          <div class="grow"><div class="si-name">구획 수리</div><div class="si-desc">모든 구획 손상을 고칩니다.</div></div>
          <button class="btn small ${run.scrap < 26 ? "ghost" : ""}" data-act="buyfix" ${run.scrap < 26 ? "disabled" : ""}>26 잔해</button>
        </div>
        <button class="btn ghost wide" data-act="leaveshop">떠난다</button>
      </div>
    </div>`;
  }

  /* ---------- 정비소 ---------- */
  function enterRepair(node) { UI.repairNode = node; UI.screen = "repair"; render(); }

  function viewRepair() {
    const run = UI.run;
    const hullCost = SB.priceOf(run, 26), sysCost = SB.priceOf(run, 30);
    const capCost = (sys) => SB.priceOf(run, 46 + (run.caps[sys] - SB.SHIP[run.shipId].caps[sys]) * 22);
    const reactorCost = SB.priceOf(run, 70);
    const slotCost = SB.priceOf(run, 85);
    const dmgTotal = SB.ROOMS.reduce((s, r) => s + run.systems[r.id].dmg, 0);
    return `<div class="sheet">
      <div class="sheet-head"><button class="icon-btn" data-act="leaverepair">←</button><div class="grow"><div class="ttl">정비소</div><div class="sub">잔해 ${run.scrap} · 손상 ${dmgTotal}칸</div></div></div>
      <div class="sheet-body">
        <div class="shop-item panel"><img src="${SB.img("s_hull")}" alt=""><div class="grow"><div class="si-name">선체 수리 +12</div><div class="si-desc">${run.hull} / ${run.hullMax}</div></div>
          <button class="btn small" data-act="rep:hull" ${run.scrap < hullCost || run.hull >= run.hullMax ? "disabled" : ""}>${hullCost}</button></div>
        <div class="shop-item panel"><img src="${SB.img("s_workshop")}" alt=""><div class="grow"><div class="si-name">전체 구획 수리</div><div class="si-desc">손상 ${dmgTotal}칸을 모두 고칩니다.</div></div>
          <button class="btn small" data-act="rep:fix" ${run.scrap < sysCost || !dmgTotal ? "disabled" : ""}>${sysCost}</button></div>
        <div class="shop-item panel"><img src="${SB.img("s_boiler")}" alt=""><div class="grow"><div class="si-name">선원 치료</div><div class="si-desc">모든 선원의 체력을 회복합니다.</div></div>
          <button class="btn small" data-act="rep:crew" ${run.scrap < 18 ? "disabled" : ""}>18</button></div>
        ${(() => {
          const ship = SB.SHIP[run.shipId];
          const cost = ship.mod.cost;
          return `<div class="hr"></div>
          <div class="small muted">함선 개조 — 이 배만의 강화 (1회)</div>
          <div class="shop-item panel ${run.shipMod ? "muted" : ""}">
            <img src="${SB.img(ship.sprite)}" style="width:46px;height:28px;object-fit:contain" alt="">
            <div class="grow"><div class="si-name">${ship.mod.name}</div><div class="si-desc">${ship.mod.desc}</div></div>
            ${run.shipMod ? '<span class="tiny" style="color:#8fd08a">개조 완료</span>' : `<button class="btn small ${run.scrap < cost ? "ghost" : ""}" data-act="rep:shipmod" ${run.scrap < cost ? "disabled" : ""}>${cost}</button>`}
          </div>`;
        })()}
        <div class="hr"></div>
        <div class="small muted">계통 강화</div>
        ${SB.ROOMS.map((r) => `<div class="shop-item panel"><img src="${SB.img(r.icon)}" alt=""><div class="grow"><div class="si-name">${r.name} 최대 +1</div><div class="si-desc">현재 ${run.caps[r.id]}칸</div></div>
          <button class="btn small" data-act="rep:cap:${r.id}" ${run.scrap < capCost(r.id) ? "disabled" : ""}>${capCost(r.id)}</button></div>`).join("")}
        <div class="shop-item panel"><img src="${SB.img("r_gear")}" alt=""><div class="grow"><div class="si-name">반응로 동력 +1</div><div class="si-desc">총 동력 ${run.reactor}</div></div>
          <button class="btn small" data-act="rep:reactor" ${run.scrap < reactorCost ? "disabled" : ""}>${reactorCost}</button></div>
        <div class="shop-item panel"><img src="${SB.img("s_gun")}" alt=""><div class="grow"><div class="si-name">포문 +1</div><div class="si-desc">무기 ${run.weapons.length} / ${run.slots}</div></div>
          <button class="btn small" data-act="rep:slot" ${run.scrap < slotCost || run.slots >= 4 ? "disabled" : ""}>${run.slots >= 4 ? "최대" : slotCost}</button></div>
        <button class="btn ghost wide" data-act="leaverepair">떠난다</button>
      </div>
    </div>`;
  }

  /* ---------- 결과 ---------- */
  function viewResult() {
    const r = UI.result || { won: false, ach: [] };
    const run = UI.run;
    const st = run.stats;
    const ach = (r.ach || []).map((id) => { const a = SB.ACH.find((x) => x.id === id); return a ? `<span class="ach-pill">${a.name}</span>` : ""; }).join("");
    return `<div class="pad">
      <img src="${SB.img(r.won ? "bg_ending" : "bg_boss")}" style="width:100%;height:min(32vh,200px);object-fit:cover;border:2px solid #6e4d17" alt="">
      <div class="res-title ${r.won ? "win" : "lose"}">${r.won ? "하늘을 건넜다" : "추락"}</div>
      <div class="center small muted">${r.won ? "폭풍 군주가 쓰러지고 항로가 열렸습니다." : run.map.sector.name + "에서 항해가 끝났습니다."}</div>
      <div class="panel res-stats" style="margin-top:10px">
        <span>도달 구역</span><b>${Math.min(3, run.sectorIndex + 1)} / 3</b>
        <span>격침</span><b>${st.kills}</b>
        <span>보스</span><b>${st.bosses}</b>
        <span>총 피해</span><b>${st.dmgDealt}</b>
        <span>받은 피해</span><b>${st.dmgTaken}</b>
        <span>방벽 방어</span><b>${st.blocked}</b>
        <span>회피</span><b>${st.dodges}</b>
        <span>이온화</span><b>${st.ions || 0}</b>
        <span>인양</span><b>${st.loot || 0}</b>
        <span>잔해</span><b>${st.scrap}</b>
      </div>
      ${ach ? `<div style="margin-top:8px">${ach}</div>` : ""}
      <div class="tiny muted center" style="margin-top:10px">${SB.SHIP[run.shipId].name} · 승천 ${run.asc} · ${run.daily ? "오늘의 항해" : "시드 " + run.seed}</div>
      <div class="row" style="margin-top:12px">
        <button class="btn grow" data-act="again">다시 항해</button>
        <button class="btn ghost" data-act="nav:title">타이틀</button>
      </div>
    </div>`;
  }

  /* ---------- 도감 ---------- */
  function viewCodex() {
    const tabs = [["weapon", "무기"], ["relic", "유물"], ["enemy", "적"], ["ship", "함선"], ["event", "사건"]];
    let body = "";
    if (UI.codexTab === "weapon") {
      const TN = { pierce: "관통", precise: "정밀", fire: "화재", breach: "파공", hull: "선체", aoe: "광역", sbreak: "방벽분쇄", repair: "수리", buff: "회피", wardAdd: "방벽", drone: "드론", ion: "이온", spread: "산포", loot: "인양" };
      body = `<div class="grid">${SB.WLIST.map((w) => `<div class="entry"><img src="${SB.img(w.icon)}" alt=""><div><div class="en">${w.name}</div><div class="ed">동력 ${w.power} · 피해 ${w.dmg}${w.shots > 1 ? "×" + w.shots : ""} · ${SB.RARITY_NAME[w.rarity]}${w.tags.length ? "<br>" + w.tags.map((t) => TN[t] || t).join("·") : ""}</div></div></div>`).join("")}</div>`;
    } else if (UI.codexTab === "relic") {
      body = `<div class="grid">${SB.RLIST.map((r) => `<div class="entry"><img src="${SB.img(r.icon)}" alt=""><div><div class="en">${r.name}</div><div class="ed">${r.desc}</div></div></div>`).join("")}</div>`;
    } else if (UI.codexTab === "enemy") {
      const list = Object.values(SB.ENEMIES).concat(Object.values(SB.BOSSES));
      body = `<div class="grid">${list.map((e) => `<div class="entry"><img src="${SB.img(e.sprite)}" style="width:40px;height:24px;object-fit:contain" alt=""><div><div class="en">${e.name}</div><div class="ed">선체 ${e.hull} · 방벽 ${e.ward || 0} · 회피 ${e.evade || 0}%</div></div></div>`).join("")}</div>`;
    } else if (UI.codexTab === "ship") {
      body = `<div class="grid">${SB.SHIPS.map((s) => `<div class="entry"><img src="${SB.img(s.sprite)}" style="width:44px;height:26px;object-fit:contain" alt=""><div><div class="en">${s.name}</div><div class="ed">선체 ${s.hull} · 동력 ${s.reactor} · 무기 ${s.slots}</div></div></div>`).join("")}</div>`;
    } else {
      body = `<div class="grid">${SB.EVENTS.map((e) => `<div class="entry"><img src="${SB.img(e.art)}" style="width:44px;height:26px;object-fit:cover" alt=""><div><div class="en">${e.title}</div><div class="ed">${e.text.slice(0, 42)}…</div></div></div>`).join("")}</div>`;
    }
    return `<div class="topbar"><button class="icon-btn" data-act="nav:title">←</button><div class="tb-title">도감</div><div class="grow"></div><span class="tiny muted">${UI.meta.ach.length}/${SB.ACH.length} 업적</span></div>
      <div class="tabs" style="position:sticky;top:0;background:#0c1e27;z-index:3">${tabs.map(([k, n]) => `<div class="tab ${UI.codexTab === k ? "on" : ""}" data-act="codextab:${k}">${n}</div>`).join("")}</div>
      ${body}`;
  }

  function viewAch() {
    return `<div class="topbar"><button class="icon-btn" data-act="nav:title">←</button><div class="tb-title">업적</div><div class="grow"></div><span class="tiny muted">${UI.meta.ach.length} / ${SB.ACH.length}</span></div>
      <div style="padding:8px 10px;display:flex;flex-direction:column;gap:5px">
      ${SB.ACH.map((a) => { const done = UI.meta.ach.includes(a.id); return `<div class="ach panel ${done ? "done" : ""}"><img src="${SB.img(a.icon)}" alt=""><div class="grow"><div class="an">${a.name}</div><div class="ad">${a.desc}${a.unlock ? " · 함선 해금" : ""}</div></div>${done ? '<span class="tiny" style="color:#e8b34a">완료</span>' : ""}</div>`; }).join("")}
      </div>`;
  }

  function viewSettings() {
    const s = UI.meta.settings;
    return `<div class="topbar"><button class="icon-btn" data-act="back">←</button><div class="tb-title">설정</div></div>
      <div style="padding:8px 10px;display:flex;flex-direction:column;gap:5px">
        <div class="panel"><div class="setting"><div><div class="sn">효과음</div><div class="sd">버튼·포격·피격 소리</div></div><div class="switch ${s.sound ? "on" : ""}" data-act="togglesound"><i></i></div></div></div>
        <div class="panel"><div class="setting"><div><div class="sn">배경 음악</div><div class="sd">칩튠 항해곡</div></div><div class="switch ${s.music ? "on" : ""}" data-act="togglemusic"><i></i></div></div></div>
        <div class="panel"><div class="setting"><div><div class="sn">자동 진행</div><div class="sd">전투 턴를 자동으로 넘깁니다</div></div><div class="switch ${s.auto ? "on" : ""}" data-act="toggleauto"><i></i></div></div></div>
        <div class="panel"><div class="setting"><div><div class="sn">속도</div><div class="sd">자동 진행 속도</div></div><button class="btn small ghost" data-act="speed">${s.speed}x</button></div></div>
        <div class="panel"><div class="setting"><div><div class="sn">조작 안내</div><div class="sd">전투 화면의 ? 버튼에서 다시 볼 수 있습니다</div></div><button class="btn small ghost" data-act="battlehelp">보기</button></div></div>
        <div class="hr"></div>
        <button class="btn ghost wide" data-act="resetall">모든 기록 초기화</button>
        <div class="tiny muted center" style="margin-top:6px">스카이 브레이커 v${SB.VERSION} · 시드 ${UI.run ? UI.run.seed : "-"}</div>
      </div>`;
  }

  /* ---------- 전투 시작/진행 ---------- */
  function beginBattle(enemyId, opts) {
    const run = UI.run;
    opts = opts || {};
    UI.battle = SB.startBattle(run, enemyId, opts);
    UI.battle.opts = opts;
    UI.selRoom = "gun";
    UI.selCrew = null;
    UI.fxLock = 0;
    clearToast();
    UI.screen = "battle";
    UI.auto = !!UI.meta.settings.auto;
    SB.Audio.setMood(UI.battle.enemy.boss ? "boss" : "battle");
    render();
    if (UI.battle.enemy.boss && !opts.eventBattle) setTimeout(() => { if (UI.screen === "battle") showBossIntro(UI.battle.enemy); }, 120);
    // 첫 전투에만 3단계 화살표 안내 — 직접 눌러 보며 배운다
    if (!UI.meta.seenCoach) {
      UI.meta.seenCoach = true;
      saveMeta();
      UI.coach = 0;
      render();
    } else UI.coach = null;
    if (UI.auto) scheduleAuto();
  }

  function saveRun() {
    if (!UI.run || UI.run.finished) return;
    try {
      const data = Object.assign({}, UI.run);
      data.rngState = UI.run.rng.state;
      delete data.rng;
      localStorage.setItem(RUN_KEY, JSON.stringify(data));
    } catch (e) {}
  }
  function loadRun() {
    try {
      const raw = localStorage.getItem(RUN_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      const rng = SB.newRng(data.rngState || 1);
      delete data.rngState;
      data.rng = rng;
      data.crew.forEach((c) => { if (c.hp <= 0) c.hp = 1; });
      UI.run = data;
      UI.auto = !!UI.meta.settings.auto;
      UI.screen = "map";
      render();
      return true;
    } catch (e) { return false; }
  }

  /* ---------- 액션 ---------- */
  const HANDLERS = {
    nav: (a) => { sfx("click"); go(a); },
    daily: () => {
      sfx("click");
      const d = new Date();
      const seed = "daily-" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
      const pick = SB.SHIPS[Math.floor(SB.hashSeed(seed) % 2)];
      UI.shipPick = pick.id; UI.asc = 0;
      startRun(true, seed);
    },
    pickship: (a) => { sfx("select"); UI.shipPick = a; render(); },
    asc: (a) => {
      UI.asc = SB.clamp(UI.asc + Number(a), 0, 8);
      sfx("click"); render();
    },
    startrun: () => {
      const id = UI.shipPick || "amberstone";
      const ship = SB.SHIP[id];
      if (ship.unlock && !UI.meta.unlocked.includes(id) && !UI.meta.ach.includes(ship.unlock)) { toast("아직 잠긴 함선입니다"); return; }
      startRun(false, null, id);
    },
    continue: () => { sfx("click"); if (!loadRun()) toast("이어할 항해가 없습니다"); },
    node: (a) => { enterNode(a); },
    maptab: (a) => { UI.mapTab = a; sfx("click"); render(); },
    fixsys: (a) => {
      if (UI.run.scrap < 10) { toast("잔해가 부족합니다"); return; }
      UI.run.scrap -= 10; UI.run.systems[a].dmg = Math.max(0, UI.run.systems[a].dmg - 1);
      if (UI.run.power[a] > SB.effCap(UI.run, a)) UI.run.power[a] = SB.effCap(UI.run, a);
      sfx("repair"); toast(SB.ROOM[a].name + " 1칸 수리"); saveRun(); render();
    },
    target: (a) => {
      if (!UI.battle) return;
      UI.battle.target = a; sfx("select");
      if (UI.coach === 0) { setCoach(1); return; }
      render();
    },
    crew: (a) => {
      if (!UI.battle) return;
      const i = Number(a);
      if (UI.selCrew === i) { UI.selCrew = null; render(); return; }
      UI.selCrew = i;
      toast(UI.battle.crew[i].name + " — 옮길 구획을 누르세요", 1600); sfx("select"); render();
    },
    power: (a, b) => {
      // 선원을 고른 상태라면, 구획 탭 = 그 구획으로 이동
      if (UI.selCrew != null && UI.battle && Number(b) > 0) {
        const c = UI.battle.crew[UI.selCrew];
        if (c && c.hp > 0) { c.room = a; toast(c.name + " → " + SB.ROOM[a].name); sfx("select"); }
        UI.selCrew = null; render(); return;
      }
      const run = UI.run, d = Number(b);
      const ok = SB.allocate(run, a, d);
      if (!ok) {
        if (d > 0) {
          if (SB.freePower(run) <= 0) { toast("여유 동력이 없습니다 — 다른 구획의 − 로 하나 빼 오세요", 2200); sfx("danger"); }
          else toast(SB.ROOM[a].name + "은(는) 최대입니다", 1500);
        } else toast("더 뺄 동력이 없습니다", 1400);
        return;
      }
      sfx("power"); render();
    },
    weapon: (a) => {
      const i = Number(a), run = UI.run;
      const inst = UI.battle && UI.battle.weapons[i];
      if (!inst) return;
      const def = SB.WEAPONS[inst.id];
      if (def.drone) { HANDLERS.droneinfo(inst.id); return; }
      if (run.weapons[i].powered) {
        // 첫 안내 중에는 이미 장전된 무기를 눌러도 해제되지 않고 다음 단계로 넘어간다
        if (UI.coach === 1) { sfx("click"); setCoach(2); return; }
        SB.toggleWeapon(run, i); sfx("click"); render(); return;
      }
      let ok = SB.toggleWeapon(run, i);
      if (!ok) {
        // 포대 동력이 모자라면, 여유 동력에서 한 칸 당겨 자동 장전한다
        if (SB.freePower(run) > 0) {
          SB.allocate(run, "gun", 1);
          ok = SB.toggleWeapon(run, i);
          if (ok) toast("포대 동력 +1 — " + def.name + " 장전", 1500);
        }
        if (!ok) { toast("포대 동력이 모자랍니다 — 여유 동력도 없습니다", 2000); sfx("danger"); return; }
      }
      sfx("click");
      if (UI.coach === 1) setCoach(2); else render();
    },
    steam: (a) => {
      const ok = SB.useAbility(UI.battle, a);
      if (!ok) { toast("증기가 부족합니다"); return; }
      sfx("steam"); UI.battle._fx = [{ kind: "buff" }]; render();
    },
    volley: () => doVolley(),
    auto: () => {
      UI.auto = !UI.auto; UI.meta.settings.auto = UI.auto; saveMeta(); sfx("click");
      if (UI.auto) scheduleAuto(); else sbAutoStop();
      render();
    },
    pause: () => {
      if (!UI.battle) return;
      if (UI.battle.phase === "plan") {
        if (UI.auto) { UI.auto = false; sbAutoStop(); toast("자동 진행을 멈췄습니다"); }
        else toast("계획 단계입니다 — 원하는 만큼 생각하세요");
      }
      render();
    },
    battlehelp: () => {
      modal("전투 조작", `<b>목표 — 적 비공정의 선체를 0으로.</b><br><br>
        1. 적 함선 위 <b>급소(조타·방벽·포대·보일러)</b>를 누르면 표적이 그곳으로 바뀝니다. 포대를 부수면 적 사격이 약해집니다.<br>
        2. 아래 <b>무기</b>를 누르면 장전됩니다(포대 동력이 모자라면 자동으로 한 칸 당겨 옵니다).<br>
        3. <b>일제사격</b>을 누르면 준비된 무기가 한꺼번에 발사되고, 적의 예고 사격도 같은 턴에 풀립니다.<br>
        4. <b>구획 타일</b>을 누르면 동력 +1, 왼쪽 <b>−</b>를 누르면 −1. 선원 아이콘을 누르면 그 선원을 다른 구획으로 옮깁니다.<br><br>
        적 위협은 위쪽 빨간 줄과 <b>!</b> 표시로 미리 보입니다 — 방벽·회피·선원으로 막으세요.<br><br>
        <b>무기 특성</b><br>
        · <b>이온</b> — 적 구획 2턴 봉인. 포대=사격 중지, 방벽=재생 중지, 조타=회피 -25%.<br>
        · <b>산포</b> — 표적과 옆 구획을 함께 긁습니다.<br>
        · <b>인양</b> — 명중할 때마다 잔해 +2.<br>
        · <b>관통</b> 방벽 무시 · <b>정밀</b> 회피 무시 · <b>화재</b> 구획 연소 · <b>파공</b> 매 턴 선체 -1 · <b>광역</b> 전 구획.`, [{ label: "알겠습니다" }]);
    },
    coachskip: () => { sfx("click"); setCoach(null); },
    modal: (a) => { const act = modal._actions[Number(a)]; closeModal(); if (act && act.fn) act.fn(); },
    droneinfo: (a) => {
      const d = SB.WEAPONS[a];
      if (!d) return;
      sfx("select");
      modal(`${d.name}`, `<b>동력 없이 스스로 뜨는 드론</b>입니다. 격납고에서 자율적으로 충전되고, 충전이 끝나면 일제사격 때 자동으로 발진합니다.<br><br>
        ${d.desc}<br><br>
        <span class="tiny muted">충전 ${d.charge}턴 · ${d.shots ? "피해 " + d.dmg + (d.shots > 1 ? "×" + d.shots : "") : "지원 효과"}</span>`, [{ label: "알겠습니다" }]);
    },
    choice: (a) => chooseEvent(Number(a)),
    pickweapon: (a) => {
      const w = UI.reward.weapons[Number(a)];
      if (!w) return;
      if (UI.run.weapons.length >= UI.run.slots) {
        const actions = UI.run.weapons.map((ow, j) => ({
          label: SB.WEAPONS[ow.id].name,
          ghost: true,
          fn: () => {
            UI.run.weapons.splice(j, 1);
            SB.addWeapon(UI.run, w.id);
            sfx("coin"); toast(w.name + " 장착");
            leaveReward(0);
          },
        }));
        actions.push({ label: "취소", ghost: true });
        modal("무기고가 가득 찼습니다", `<b>${w.name}</b> 장착 — 기존 무기 하나를 버려야 합니다.`, actions);
        return;
      }
      SB.addWeapon(UI.run, w.id); sfx("coin"); toast(w.name + " 장착");
      leaveReward(0);
    },
    pickrelic: (a) => {
      const rel = UI.reward.relics[Number(a)];
      if (!rel) return;
      SB.addRelic(UI.run, rel.id); sfx("coin"); toast(rel.name + " 획득");
      leaveReward(0);
    },
    skipreward: () => { sfx("coin"); leaveReward(UI.reward && UI.reward.relics ? 20 : 15); },
    buyw: (a) => {
      const node = UI.shopNode, i = Number(a);
      const id = node.shop.weapons[i];
      const def = SB.WEAPONS[id];
      const price = SB.priceOf(UI.run, def.price);
      if (UI.run.scrap < price) { toast("잔해가 부족합니다"); return; }
      if (UI.run.weapons.length >= UI.run.slots) {
        const actions = UI.run.weapons.map((ow, j) => ({
          label: SB.WEAPONS[ow.id].name, ghost: true,
          fn: () => {
            if (!SB.pay(UI.run, price)) { toast("잔해가 부족합니다"); return; }
            UI.run.weapons.splice(j, 1);
            SB.addWeapon(UI.run, id); node.shop.sold["w" + i] = true;
            sfx("coin"); toast(def.name + " 교체 구매"); render();
          },
        }));
        actions.push({ label: "취소", ghost: true });
        modal("무기고 교체", `<b>${def.name}</b> — 버릴 무기를 고르세요. <span class="muted">(${price} 잔해)</span>`, actions);
        return;
      }
      if (!SB.pay(UI.run, price)) { toast("잔해가 부족합니다"); return; }
      SB.addWeapon(UI.run, id); node.shop.sold["w" + i] = true;
      sfx("coin"); toast(def.name + " 구매"); render();
    },
    buyr: () => {
      const node = UI.shopNode;
      const price = SB.priceOf(UI.run, 62);
      if (!SB.pay(UI.run, price)) { toast("잔해가 부족합니다"); return; }
      SB.addRelic(UI.run, node.shop.relic); node.shop.sold.relic = true;
      sfx("coin"); toast(SB.RELICS[node.shop.relic].name + " 구매"); render();
    },
    buyheal: () => {
      if (!SB.pay(UI.run, 30)) return;
      UI.run.hull = Math.min(UI.run.hullMax, UI.run.hull + 10);
      UI.run.stats.repairsUsed = (UI.run.stats.repairsUsed || 0) + 1;
      sfx("repair"); toast("선체 +10"); render();
    },
    buyfix: () => {
      if (!SB.pay(UI.run, 26)) return;
      SB.ROOMS.forEach((r) => (UI.run.systems[r.id].dmg = 0)); sfx("repair"); toast("구획 수리 완료"); render();
    },
    leaveshop: () => { saveRun(); go("map"); },
    rep: (a, b) => {
      const run = UI.run;
      if (a === "shipmod") {
        const ship = SB.SHIP[run.shipId];
        if (run.shipMod) return;
        if (!SB.pay(run, ship.mod.cost)) { toast("잔해가 부족합니다"); return; }
        ship.mod.apply(run);
        run.shipMod = true;
        sfx("upgrade"); toast("함선 개조 완료 — " + ship.mod.name, 2200);
        render(); return;
      }
      if (a === "hull") {
        const c = SB.priceOf(run, 26);
        if (!SB.pay(run, c)) return;
        run.hull = Math.min(run.hullMax, run.hull + 12);
        run.stats.repairsUsed = (run.stats.repairsUsed || 0) + 1;
        sfx("repair"); toast("선체 +12");
      } else if (a === "fix") {
        const c = SB.priceOf(run, 30);
        if (!SB.pay(run, c)) return;
        SB.ROOMS.forEach((r) => (run.systems[r.id].dmg = 0)); sfx("repair"); toast("모든 구획 수리");
      } else if (a === "crew") {
        if (!SB.pay(run, 18)) return;
        run.crew.forEach((cr) => (cr.hp = cr.maxHp)); sfx("repair"); toast("선원 치료 완료");
      } else if (a === "cap") {
        const c = SB.priceOf(run, 46 + (run.caps[b] - SB.SHIP[run.shipId].caps[b]) * 22);
        if (!SB.pay(run, c)) return;
        run.caps[b]++; sfx("power"); toast(SB.ROOM[b].name + " 최대 +1");
      } else if (a === "reactor") {
        const c = SB.priceOf(run, 70);
        if (!SB.pay(run, c)) return;
        run.reactor++; sfx("power"); toast("반응로 동력 +1");
      } else if (a === "slot") {
        const c = SB.priceOf(run, 85);
        if (run.slots >= 4) return;
        if (!SB.pay(run, c)) return;
        run.slots++; sfx("power"); toast("포문 +1");
      }
      render();
    },
    leaverepair: () => { saveRun(); go("map"); },
    again: () => { sfx("click"); UI.shipPick = UI.run ? UI.run.shipId : "amberstone"; go("shipselect"); },
    back: () => { go(UI.run && !UI.run.finished ? "map" : "title"); },
    codextab: (a) => { UI.codexTab = a; sfx("click"); render(); },
    togglesound: () => {
      UI.meta.settings.sound = !UI.meta.settings.sound; saveMeta();
      SB.Audio.setMuted(!UI.meta.settings.sound); sfx("click"); render();
    },
    togglemusic: () => {
      UI.meta.settings.music = !UI.meta.settings.music; saveMeta();
      if (UI.meta.settings.music) SB.Audio.startMusic(); else SB.Audio.stopMusic();
      sfx("click"); render();
    },
    toggleauto: () => { UI.meta.settings.auto = !UI.meta.settings.auto; saveMeta(); sfx("click"); render(); },
    speed: () => {
      const s = UI.meta.settings.speed;
      UI.meta.settings.speed = s === 1 ? 2 : s === 2 ? 3 : 1;
      saveMeta(); sfx("click"); render();
    },
    resetall: () => {
      modal("모든 기록 초기화", "업적·해금·진행 중인 항해가 모두 사라집니다. 되돌릴 수 없습니다.", [
        { label: "취소", ghost: true },
        { label: "초기화", fn: () => { localStorage.removeItem(META_KEY); localStorage.removeItem(RUN_KEY); UI.meta = loadMeta(); toast("초기화 완료"); go("title"); } },
      ]);
    },
  };

  function enterNode(id) {
    const run = UI.run;
    const node = run.map.cols.flat().find((n) => n.id === id);
    if (!node) return;
    const avail = SB.availableNodes(run).some((n) => n.id === id);
    if (!avail) { toast("지금은 갈 수 없는 항로입니다"); return; }
    sfx("select");
    SB.gotoNode(run, node);
    if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
      const opts = { elite: node.type === "elite", weak: !!run.weakNext };
      run.weakNext = false;
      beginBattle(node.enemy, opts);
      return;
    }
    if (node.type === "event") { UI.event = node.event; UI.eventNode = node; go("event"); return; }
    if (node.type === "shop") { enterShop(node); return; }
    if (node.type === "repair") { enterRepair(node); return; }
    go("map");
  }

  function startRun(daily, seed, shipId) {
    const id = shipId || UI.shipPick || "amberstone";
    const seedStr = seed || String(Date.now());
    let modIds = [];
    if (daily) {
      const rng = SB.newRng(SB.hashSeed(seedStr + "-mods"));
      const pool = SB.shuffle(rng, SB.DAILY_MODS.map((m) => m.id));
      modIds = pool.slice(0, 3);
    }
    const run = SB.newRun(id, UI.asc, { seed: seedStr, daily: !!daily, modIds });
    UI.run = run;
    UI.battle = null; UI.reward = null; UI.event = null;
    UI.auto = !!UI.meta.settings.auto;
    saveRun();
    go("map");
    toast(daily ? "오늘의 항해 — 시드 " + run.seed : "출항! 항로를 고르세요");
  }

  /* ---------- 이벤트 바인딩 ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const parts = t.getAttribute("data-act").split(":");
    const act = parts[0], a = parts[1], b = parts[2];
    const fn = HANDLERS[act];
    if (fn) { e.preventDefault(); try { fn(a, b, t); } catch (err) { console.error(err); toast("오류가 발생했습니다"); } }
  });

  // 첫 터치에 오디오 활성화
  document.addEventListener("pointerdown", () => {
    SB.Audio.resume();
    if (UI.meta.settings.music !== false && UI.screen !== "title") SB.Audio.startMusic();
  }, { passive: true });

  // 뷰포트 높이 보정
  function setVh() {
    const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    document.documentElement.style.setProperty("--vh", h + "px");
    const app = document.getElementById("app");
    if (app) app.style.height = h + "px";
  }
  window.addEventListener("resize", setVh);
  window.addEventListener("orientationchange", () => setTimeout(setVh, 120));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", setVh);

  /* ---------- 시작 ---------- */
  function boot() {
    if (location.hash === "#dev") window.__sb = { go, render, UI, SB, startRun, beginBattle, enterShop, enterRepair, modal, toast };
    SB.Audio.setMuted(UI.meta.settings.sound === false);
    if (UI.meta.settings.music !== false) SB.Audio.startMusic();
    UI.shipPick = "amberstone";
    setVh();
    render();
  }
  boot();
})();
