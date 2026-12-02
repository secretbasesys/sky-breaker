/* sim_bot.js — 헤드리스 오토플레이 봇 (QA용, 빌드에 포함되지 않음) */
(function () {
  const SB = window.SB;

  function dmgTotal(run) { return SB.ROOMS.reduce((s, r) => s + (run.systems[r.id].dmg || 0), 0); }

  function weaponValue(w) {
    const dps = (w.dmg * (w.shots || 1)) / Math.max(1, w.power || 1) / Math.max(1, w.charge || 1);
    let bonus = 0;
    if (w.tags.includes("pierce")) bonus += 0.25;
    if (w.tags.includes("precise")) bonus += 0.2;
    if (w.tags.includes("aoe")) bonus += 0.3;
    if (w.tags.includes("sbreak")) bonus += 0.15;
    if (w.tags.includes("hull")) bonus += 0.3;
    if (w.tags.includes("fire") || w.tags.includes("breach")) bonus += 0.1;
    if (w.tags.includes("repair") || w.tags.includes("buff") || w.tags.includes("wardAdd")) bonus += 0.25;
    return dps + bonus;
  }

  function planPower(run) {
    // 모든 무기를 켤 수 있게 포대를 채우고, 남는 동력을 방벽 → 조타 → 보일러 → 정비 순으로
    run.weapons.forEach((w) => { if (!SB.WEAPONS[w.id].drone) w.powered = true; });
    let need = run.weapons.reduce((s, w) => s + (SB.WEAPONS[w.id].drone ? 0 : SB.WEAPONS[w.id].power), 0);
    const gunCap = SB.effCap(run, "gun");
    let gunTarget = Math.min(need, gunCap);
    // 포대에 몰아주기
    let guard = 0;
    while (run.power.gun < gunTarget && guard++ < 12) if (!SB.allocate(run, "gun", 1)) break;
    const wants = [["ward", 2], ["helm", 2], ["boiler", 1], ["workshop", 1]];
    const total = () => SB.freePower(run);
    // 이미 다른 계통에 동력이 있으면 우선순위에 맞게 재배치
    wants.forEach(([sys, n]) => {
      guard = 0;
      while (run.power[sys] < Math.min(n, SB.effCap(run, sys)) && guard++ < 8) if (!SB.allocate(run, sys, 1)) break;
    });
    // 남는 동력은 조타 → 포대 → 방벽 → 보일러 순
    const order = ["helm", "ward", "gun", "boiler", "workshop"];
    guard = 0;
    while (SB.freePower(run) > 0 && guard++ < 16) {
      let moved = false;
      for (const sys of order) {
        if (run.power[sys] < SB.effCap(run, sys) && SB.allocate(run, sys, 1)) { moved = true; break; }
      }
      if (!moved) break;
    }
    SB.reconcileGun(run);
    return total();
  }

  function crewWork(b) {
    const run = b.run;
    // 기관사는 가장 심하게 부서진 구획으로
    const eng = b.crew.find((c) => c.hp > 0 && c.cls === "engineer");
    if (eng) {
      let worst = null;
      SB.ROOMS.forEach((r) => {
        const d = run.systems[r.id].dmg + (b.fires[r.id] ? 3 : 0) + (b.breaches[r.id] ? 2 : 0);
        if (d > 0 && (!worst || d > worst.d)) worst = { id: r.id, d };
      });
      if (worst && worst.id !== eng.room) eng.room = worst.id;
    }
    // 돌격수는 다음 예고 사격이 오는 구획으로
    const tele = SB.telegraph(b).filter((t) => t.left <= 1);
    const marine = b.crew.find((c) => c.hp > 0 && c.cls === "marine");
    if (marine && tele.length) marine.room = tele[0].room;
  }

  function targetOf(b) {
    const E = b.enemy;
    // 적 포대를 먼저 부순다
    if ((E.cells.gun || 0) > 1) return "gun";
    if ((E.cells.ward || 0) > 0) return "ward";
    if ((E.cells.gun || 0) > 0) return "gun";
    if ((E.cells.helm || 0) > 0) return "helm";
    return "boiler";
  }

  function battle(run, enemyId, opts, stats) {
    const b = SB.startBattle(run, enemyId, opts || {});
    planPower(run);
    b.target = targetOf(b);
    let guard = 0;
    let ticks = 0;
    while (b.phase === "plan" && guard++ < 220) {
      crewWork(b);
      planPower(run);
      b.target = targetOf(b);
      const t = SB.telegraph(b).filter((x) => x.left === 0);
      const heavy = t.some((x) => x.dmg >= 2);
      if (b.steam >= 2) {
        if (b.ward === 0 && t.length && heavy) SB.useAbility(b, "ward");
        else if (b.ward === 0 && heavy) SB.useAbility(b, "ward");
        else {
          const near = b.weapons.some((w, i) => run.weapons[i].powered && w.charge + 1 >= SB.chargeTicks(run, w.id));
          if (!near) SB.useAbility(b, "overcharge");
          else if (b.hull < b.hullMax * 0.4) SB.useAbility(b, "dodge");
        }
      }
      SB.resolveTick(b);
      ticks++;
    }
    // 후처리: 승리 시 UI와 같은 정산
    if (b.phase === "won") {
      run.hull = Math.max(1, b.hull);
      run.crew = b.crew.map((c) => Object.assign({}, c));
      run.stats.wins++;
      run.stats.ticks += 0;
    }
    return { phase: b.phase, ticks, hull: b.hull, enemy: b.enemy, battle: b };
  }

  function addWeaponBest(run, choices) {
    if (run.weapons.length >= run.slots) return false;
    let best = null, bv = -1;
    choices.forEach((w) => { const v = weaponValue(w); if (v > bv) { bv = v; best = w; } });
    if (best) { SB.addWeapon(run, best.id); return true; }
    return false;
  }

  function addRelicBest(run, choices) {
    let best = null, bv = 0;
    const score = (r) => {
      const m = r.mod || {};
      let v = 1;
      if (m.reactor) v += 3;
      if (m.hull) v += 2;
      if (m.evasion) v += m.evasion * 0.12;
      if (m.charge) v += 3;
      if (m.enemyHp) v += 3;
      if (m.repair) v += 2;
      if (m.steamStart) v += 1;
      if (m.startCharge) v += 2;
      if (m.wardRegen) v += 1.5;
      if (m.fireDmg) v += 1;
      return v;
    };
    choices.forEach((r) => { const v = score(r); if (v > bv) { bv = v; best = r; } });
    if (best) { SB.addRelic(run, best.id); return true; }
    return false;
  }

  function doShop(run) {
    // 선체 수리 우선
    let guard = 0;
    while (run.hull < run.hullMax && run.scrap >= 30 && guard++ < 12) {
      SB.pay(run, 30);
      run.hull = Math.min(run.hullMax, run.hull + 10);
      run.stats.repairsUsed = (run.stats.repairsUsed || 0) + 1;
    }
    if (dmgTotal(run) >= 2 && run.scrap >= 26) { SB.pay(run, 26); SB.ROOMS.forEach((r) => (run.systems[r.id].dmg = 0)); }
    if (run.scrap >= 90) {
      const choices = SB.rollWeaponChoices(run, 3);
      if (run.weapons.length < run.slots && run.scrap >= 120) addWeaponBest(run, choices);
      else { SB.pay(run, 62); addRelicBest(run, SB.rollRelicChoices(run, 1)); }
    }
  }

  function doRepair(run) {
    let guard = 0;
    while (run.hull < run.hullMax && run.scrap >= 26 && guard++ < 14) {
      SB.pay(run, 26);
      run.hull = Math.min(run.hullMax, run.hull + 12);
      run.stats.repairsUsed = (run.stats.repairsUsed || 0) + 1;
    }
    let d = dmgTotal(run);
    if (d > 0 && run.scrap >= 30) { SB.pay(run, 30); SB.ROOMS.forEach((r) => (run.systems[r.id].dmg = 0)); }
    if (run.crew.some((c) => c.hp < c.maxHp) && run.scrap >= 18) { SB.pay(run, 18); run.crew.forEach((c) => (c.hp = c.maxHp)); }
    if (run.scrap >= 120 && !run._simReactor) { run._simReactor = true; SB.pay(run, 70); run.reactor++; }
    if (run.scrap >= 90) {
      const sys = SB.ROOMS.map((r) => r.id).sort((a, c) => run.caps[a] - run.caps[c])[0];
      const c = SB.priceOf(run, 46 + (run.caps[sys] - SB.SHIP[run.shipId].caps[sys]) * 22);
      if (run.scrap >= c) { SB.pay(run, c); run.caps[sys]++; }
    }
  }

  function chooseRoute(run) {
    const avail = SB.availableNodes(run);
    if (!avail.length) return null;
    const hr = run.hull / run.hullMax;
    const dmg = dmgTotal(run);
    const score = (nd) => {
      switch (nd.type) {
        case "repair": return 3.2 + (hr < 0.8 ? 1.6 : 0) + (dmg >= 2 ? 0.8 : 0);
        case "shop": return 3.0 + (run.scrap >= 60 ? 0.8 : 0);
        case "event": return 2.6;
        case "battle": return 2.4;
        case "elite": return hr > 0.72 ? 2.2 : 0.2;
        case "boss": return 10;
        default: return 1;
      }
    };
    return avail.map((n) => ({ n, s: score(n) + run.rng() * 0.5 })).sort((a, c) => c.s - a.s)[0].n;
  }

  function doEvent(run) {
    const ev = run.node.event;
    if (!ev) return;
    run.stats.events = (run.stats.events || 0) + 1;
    run.stats.eventSectors = run.stats.eventSectors || [];
    if (!run.stats.eventSectors.includes(run.map.sector.id)) run.stats.eventSectors.push(run.map.sector.id);
    const hr = run.hull / run.hullMax;
    let best = 0, bs = -99;
    ev.choices.forEach((c, i) => {
      if (c.req && c.req.scrap && run.scrap < c.req.scrap) return;
      let s = 0;
      (c.fx || []).forEach((f) => {
        if (f.t === "scrap") s += f.v * 0.035;
        else if (f.t === "hull") s += f.v * (hr < 0.6 ? 0.5 : 0.2);
        else if (f.t === "crewHp") s += f.v * 0.1;
        else if (f.t === "relic") s += 3;
        else if (f.t === "weapon") s += run.weapons.length < run.slots ? 2 : 0.6;
        else if (f.t === "upgrade") s += 2.2;
        else if (f.t === "repairAll") s += dmgTotal(run) * 0.5;
        else if (f.t === "battle") s -= hr < 0.65 ? 4 : f.elite ? 1 : 0.6;
        else if (f.t === "gamble") s += 0.3;
        else if (f.t === "steamNext") s += 0.3;
      });
      if (s > bs) { bs = s; best = i; }
    });
    const c = ev.choices[best];
    let pending = null;
    (c.fx || []).forEach((fx) => {
      if (fx.t === "scrap") { let v = fx.v; if (v > 0) v = Math.round(v * (1 + (SB.modValue(run, "eventScrap") || 0))); run.scrap = Math.max(0, run.scrap + v); }
      else if (fx.t === "hull") run.hull = SB.clamp(run.hull + fx.v, 1, run.hullMax);
      else if (fx.t === "crewHp") run.crew.forEach((cr) => { cr.hp = SB.clamp(cr.hp + fx.v, 1, cr.maxHp); });
      else if (fx.t === "relic") addRelicBest(run, SB.rollRelicChoices(run, 1));
      else if (fx.t === "weapon") { if (run.weapons.length >= run.slots) run.scrap += 25; else addWeaponBest(run, SB.rollWeaponChoices(run, 1)); }
      else if (fx.t === "repairAll") SB.ROOMS.forEach((r) => (run.systems[r.id].dmg = 0));
      else if (fx.t === "upgrade") { if (fx.sys === "reactor") run.reactor++; else if (fx.sys) run.caps[fx.sys]++; }
      else if (fx.t === "weakNext") run.weakNext = true;
      else if (fx.t === "steamNext") run.steamCarry = (run.steamCarry || 0) + fx.v;
      else if (fx.t === "crew") SB.addCrew(run);
      else if (fx.t === "battle") pending = { elite: !!fx.elite };
      else if (fx.t === "gamble") { if (run.rng() < 0.5) run.scrap += 45; else run.hull = Math.max(1, run.hull - 5); }
    });
    if (pending) {
      const sector = run.map.sector;
      const pool = pending.elite ? sector.elites : sector.enemies;
      const enemyId = pool[Math.floor(run.rng() * pool.length)];
      const r = battle(run, enemyId, { eventBattle: true, elite: pending.elite, weak: run.weakNext });
      run.weakNext = false;
      return r;
    }
    return null;
  }

  function runOne(seed, shipId, asc) {
    const run = SB.newRun(shipId, asc, { seed: seed });
    const fights = [];
    let guard = 0;
    let lastBattle = null;
    while (run.sectorIndex < 3 && guard++ < 200) {
      if (run.hull <= 0) break;
      const node = chooseRoute(run);
      if (!node) break;
      SB.gotoNode(run, node);
      if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
        const opts = { elite: node.type === "elite", weak: !!run.weakNext };
        run.weakNext = false;
        const r = battle(run, node.enemy, opts);
        lastBattle = { enemy: r.enemy.id, name: r.enemy.name, sector: run.map.sector.id, type: node.type, ticks: r.ticks };
        fights.push({ id: r.enemy.id, name: r.enemy.name, sector: run.map.sector.id, type: node.type, phase: r.phase, hullAfter: Math.max(0, r.hull), ticks: r.ticks });
        if (r.phase === "lost") {
          run.hull = 0; run.finished = true; run.won = false;
          return { won: false, sector: run.map.sector.id, ship: shipId, hull: 0, lastBattle, fights, asc, seed, stats: run.stats };
        }
        // 보상
        const def = r.enemy.def;
        const baseScrap = def.scrap || 18;
        SB.scrapGain(run, node.type === "elite" ? Math.round(baseScrap * 1.35) : baseScrap);
        if (def.boss && run.hull < run.hullMax) run.hull = Math.min(run.hullMax, run.hull + Math.min(6, run.hullMax - run.hull));
        const isBoss = !!def.boss;
        if (isBoss) addRelicBest(run, SB.rollRelicChoices(run, 3));
        else if (r.enemy.elite) addRelicBest(run, SB.rollRelicChoices(run, 2));
        addWeaponBest(run, SB.rollWeaponChoices(run, 3));
        if (isBoss) {
          if (def.final) { run.finished = true; run.won = true; return { won: true, sector: 3, ship: shipId, hull: run.hull, asc, seed, stats: run.stats, lastBattle, fights }; }
          if (!SB.nextSector(run)) { run.finished = true; run.won = true; return { won: true, sector: 3, ship: shipId, hull: run.hull, asc, seed, stats: run.stats, lastBattle, fights }; }
        }
      } else if (node.type === "event") {
        const r = doEvent(run);
        if (r && r.phase === "lost") {
          run.hull = 0; run.finished = true; run.won = false;
          return { won: false, sector: run.map.sector.id, ship: shipId, hull: 0, lastBattle: { enemy: r.enemy.id, name: r.enemy.name, sector: run.map.sector.id, type: "event", ticks: r.ticks }, fights, asc, seed, stats: run.stats, eventDeath: true };
        }
      } else if (node.type === "shop") doShop(run);
      else if (node.type === "repair") doRepair(run);
    }
    return { won: run.won, sector: Math.min(3, run.sectorIndex + 1), ship: shipId, hull: run.hull, asc, seed, stats: run.stats, lastBattle, fights, stall: guard >= 200 };
  }

  window.__sim = function (seeds, shipId, asc) {
    const out = [];
    seeds.forEach((s, i) => {
      try { out.push(runOne(s, Array.isArray(shipId) ? shipId[i % shipId.length] : shipId, asc)); }
      catch (e) { out.push({ error: String(e && e.stack || e), seed: s }); }
    });
    return out;
  };
})();
