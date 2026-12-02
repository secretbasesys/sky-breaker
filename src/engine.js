/* ==== engine.js — 항해·지도·전투 규칙 ==== */
(function () {
  const SB = window.SB;
  SB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  SB.newRng = function (seed) {
    let s = seed >>> 0;
    const f = function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      f.state = s;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.state = s;
    return f;
  };
  SB.pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  SB.shuffle = (rng, arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  SB.hashSeed = function (str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  /* ---------------- 항해 생성 ---------------- */
  SB.newRun = function (shipId, asc, opts) {
    opts = opts || {};
    const ship = SB.SHIP[shipId] || SB.SHIPS[0];
    const seedStr = opts.seed || String(Date.now());
    const seed = typeof seedStr === "number" ? seedStr : SB.hashSeed(seedStr);
    const rng = SB.newRng(seed);
    const run = {
      seed: seedStr,
      rng,
      shipId: ship.id,
      asc: asc || 0,
      daily: !!opts.daily,
      reactor: ship.reactor,
      hullMax: ship.hull,
      hull: Math.max(6, ship.hull - ((asc || 0) >= 7 ? 5 : 0)),
      scrap: Math.max(0, 45 - ((asc || 0) >= 5 ? 20 : (asc || 0) >= 2 ? 10 : 0)),
      caps: Object.assign({}, ship.caps),
      systems: { helm: { dmg: 0, ion: 0 }, ward: { dmg: 0, ion: 0 }, gun: { dmg: 0, ion: 0 }, boiler: { dmg: 0, ion: 0 }, workshop: { dmg: 0, ion: 0 } },
      power: Object.assign({}, ship.power),
      slots: ship.slots,
      weapons: [],
      relics: [],
      crew: [],
      sectorIndex: 0,
      map: null,
      node: null,
      col: -1,
      stats: {
        battles: 0, wins: 0, kills: 0, bosses: 0, scrap: 0, ticks: 0, shotsFired: 0,
        dmgDealt: 0, dmgTaken: 0, blocked: 0, dodges: 0, firesSet: 0, repaired: 0,
        eventsCombatSkipped: 0, repairsUsed: 0, maxRelics: 0, crewMax: 0, bestHit: 0,
        shops: 0, events: 0, peace: 0, fireFought: 0, repairs: 0, crewLost: 0,
        weaponTypes: [], glassKill: false, oneVolleyKill: false, damageFreeWin: true,
        ions: 0, loot: 0,
        bossStartHull: 0, minHull: 999, sectorsSeen: 1,
      },
      log: [],
      finished: false,
      won: false,
    };
    // 함선 기본 무기
    ship.startWeapons.forEach((wid) => run.weapons.push({ id: wid, powered: true }));
    // 선원
    const names = SB.shuffle(rng, SB.NAMES);
    ship.crew.forEach((cls, i) => {
      run.crew.push(SB.makeCrew(cls, names[i % names.length], defaultRoomFor(cls)));
    });
    run.stats.crewMax = run.crew.length;
    run.stats.droneTypes = run.weapons.filter((w) => SB.WEAPONS[w.id].drone).map((w) => w.id);
    // 함선 특성
    ship.perks.forEach((p) => SB.applyPerk(run, p));
    if (opts.modIds && opts.modIds.length) {
      run.dailyMods = [];
      opts.modIds.forEach((id) => {
        const m = SB.DAILY_MODS.find((x) => x.id === id);
        if (m) { m.apply(run); run.dailyMods.push({ name: m.name, desc: m.desc }); }
      });
    }
    run.map = SB.genSector(run, 0);
    return run;
  };

  function defaultRoomFor(cls) {
    if (cls === "engineer") return "workshop";
    if (cls === "gunner") return "gun";
    if (cls === "helm") return "helm";
    if (cls === "marine") return "gun";
    if (cls === "medic") return "ward";
    return "boiler";
  }
  SB.defaultRoomFor = defaultRoomFor;

  SB.makeCrew = function (cls, name, room) {
    const hp = 5;
    return { cls, name: name || "선원", hp, maxHp: hp, room: room || "gun" };
  };

  SB.applyPerk = function (run, p) {
    if (p === "evasion8") run.perkEvasion = 8;
    if (p === "armor") run.perkArmor = 1;
    if (p === "swan") { run.perkSwan = true; run.perkEvasion = (run.perkEvasion || 0) + 5; }
    if (p === "steady") { run.perkSteam = 2; run.perkSteam3 = 1; }
    if (p === "gunnery") run.perkGunDmg = 1;
  };

  SB.genSector = function (run, sectorIndex) {
    const rng = run.rng;
    const sector = SB.SECTORS[sectorIndex];
    const cols = [];
    const NCOLS = 7;
    for (let c = 0; c < NCOLS; c++) {
      let n = c === NCOLS - 1 ? 1 : c === 0 ? 3 : 3;
      const arr = [];
      for (let r = 0; r < n; r++) {
        let type = "battle";
        if (c === NCOLS - 1) type = "boss";
        else if (c > 0) {
          const roll = rng();
          if (roll < 0.48) type = "battle";
          else if (roll < 0.7) type = "event";
          else if (roll < 0.82) type = "shop";
          else if (roll < 0.94) type = "repair";
          else type = c >= 2 ? "elite" : "battle";
        }
        arr.push({ c, r, type, visited: false, id: c + "-" + r, next: [] });
      }
      cols.push(arr);
    }
    // 상점·정비소 최소 1개 보장
    const mid = [].concat(cols[2], cols[3], cols[4]);
    if (!mid.some((nd) => nd.type === "shop")) mid[Math.floor(rng() * mid.length)].type = "shop";
    if (!mid.some((nd) => nd.type === "repair")) mid[Math.floor(rng() * mid.length)].type = "repair";
    if (run.asc >= 4) {
      const cand = [].concat(cols[3], cols[4]);
      cand[Math.floor(rng() * cand.length)].type = "elite";
    }
    if (run.asc >= 7) {
      const cand = [].concat(cols[2], cols[3]);
      cand[Math.floor(rng() * cand.length)].type = "elite";
    }
    for (let e = 0; e < (run.extraElite || 0); e++) {
      const cand = [].concat(cols[3], cols[4]);
      const pickN = cand[Math.floor(rng() * cand.length)];
      if (pickN && pickN.type !== "elite") pickN.type = "elite";
    }
    // 연결
    for (let c = 0; c < NCOLS - 1; c++) {
      const cur = cols[c], nx = cols[c + 1];
      cur.forEach((nd, i) => {
        const t = SB.clamp(i, 0, nx.length - 1);
        const targets = new Set([t]);
        if (nx.length > 1 && rng() < 0.55) targets.add(SB.clamp(t + (rng() < 0.5 ? -1 : 1), 0, nx.length - 1));
        if (nx.length === 1) targets.clear(), targets.add(0);
        nd.next = [...targets];
      });
      // 모든 다음 열 노드가 진입 가능하도록
      nx.forEach((nd, i) => {
        if (!cur.some((p) => p.next.includes(i))) {
          const src = cur[SB.clamp(i, 0, cur.length - 1)];
          src.next = [...new Set([...src.next, i])];
        }
      });
    }
    // 적 배정
    const all = [].concat(...cols);
    all.forEach((nd) => {
      if (nd.type === "battle") nd.enemy = SB.pick(rng, sector.enemies);
      if (nd.type === "elite") nd.enemy = SB.pick(rng, sector.elites);
      if (nd.type === "boss") nd.enemy = sector.boss;
      if (nd.type === "event") nd.event = SB.pick(rng, SB.EVENTS.filter((e) => e.sector.includes(sector.id)));
    });
    return { cols, NCOLS, sector };
  };

  SB.availableNodes = function (run) {
    const map = run.map;
    if (run.col < 0) return map.cols[0];
    const cur = run.node;
    if (!cur) return map.cols[0];
    return cur.next.map((i) => map.cols[run.col + 1][i]).filter(Boolean);
  };

  SB.gotoNode = function (run, node) {
    run.node = node;
    run.col = node.c;
    node.visited = true;
  };

  SB.nextSector = function (run) {
    run.sectorIndex++;
    if (run.sectorIndex >= SB.SECTORS.length) {
      run.finished = true;
      run.won = true;
      return false;
    }
    // 구역 진입 정비: 새 하늘로 넘어가며 선체를 추스르고 구획을 한 칸씩 고친다
    const heal = Math.min(5, run.hullMax - run.hull);
    run.hull += heal;
    SB.ROOMS.forEach((r) => { run.systems[r.id].dmg = Math.max(0, run.systems[r.id].dmg - 1); });
    SB.ROOMS.forEach((r) => {
      if (run.power[r.id] > SB.effCap(run, r.id)) {
        run.power[r.id] = SB.effCap(run, r.id);
        if (r.id === "gun") SB.reconcileGun(run);
      }
    });
    run.refitHeal = heal;
    run.map = SB.genSector(run, run.sectorIndex);
    run.node = null;
    run.col = -1;
    return true;
  };

  /* ---------------- 계산 ---------------- */
  SB.effCap = function (run, sys) {
    const s = run.systems[sys] || { dmg: 0, ion: 0 };
    return Math.max(0, run.caps[sys] - (s.dmg || 0) - ((s.ion || 0) > 0 ? 1 : 0));
  };
  SB.usedPower = function (run) {
    return SB.ROOMS.reduce((s, r) => s + (run.power[r.id] || 0), 0);
  };
  SB.freePower = function (run) {
    return run.reactor - SB.usedPower(run);
  };
  SB.weaponPowerNeed = function (run) {
    return run.weapons.reduce((s, w) => s + (w.powered && !SB.WEAPONS[w.id].drone ? SB.WEAPONS[w.id].power : 0), 0);
  };

  SB.allocate = function (run, sys, delta) {
    const cur = run.power[sys] || 0;
    if (delta > 0) {
      if (SB.freePower(run) <= 0) return false;
      if (cur >= SB.effCap(run, sys)) return false;
      run.power[sys] = cur + 1;
    } else {
      if (cur <= 0) return false;
      run.power[sys] = cur - 1;
    }
    if (sys === "gun") {
      if (delta > 0) SB.autoPowerWeapons(run);
      SB.reconcileGun(run);
    }
    return true;
  };

  SB.gunPool = function (run) {
    return Math.max(0, Math.min(run.power.gun || 0, SB.effCap(run, "gun")));
  };
  SB.reconcileGun = function (run) {
    // 포대 동력이 줄면 뒤쪽 무기부터 해제
    let need = SB.weaponPowerNeed(run);
    const cap = SB.gunPool(run);
    for (let i = run.weapons.length - 1; i >= 0 && need > cap; i--) {
      const w = run.weapons[i];
      if (w.powered) { w.powered = false; need -= SB.WEAPONS[w.id].power; }
    }
  };
  SB.autoPowerWeapons = function (run) {
    run.weapons.forEach((w) => {
      if (w.powered) return;
      if (SB.WEAPONS[w.id].drone) { w.powered = true; return; }
      if (SB.weaponPowerNeed(run) + SB.WEAPONS[w.id].power <= SB.gunPool(run)) w.powered = true;
    });
  };

  SB.toggleWeapon = function (run, i) {
    const w = run.weapons[i];
    if (!w) return false;
    if (SB.WEAPONS[w.id].drone) return false;
    if (w.powered) { w.powered = false; return true; }
    const used = SB.weaponPowerNeed(run);
    if (used + SB.WEAPONS[w.id].power > SB.gunPool(run)) return false;
    w.powered = true;
    return true;
  };

  SB.evasionOf = function (run, b) {
    let e = (run.power.helm || 0) * 6;
    if (run.perkEvasion) e += run.perkEvasion;
    const helmCrew = b.crew.some((c) => c.hp > 0 && c.room === "helm" && c.cls === "helm");
    if (helmCrew) e += 8;
    if (b.modEvasion) e += b.modEvasion;
    return SB.clamp(e, 0, 75);
  };

  SB.modValue = function (run, key) {
    return run.relics.reduce((s, id) => s + ((SB.RELICS[id].mod && SB.RELICS[id].mod[key]) || 0), 0);
  };

  /* ---------------- 전투 ---------------- */
  SB.startBattle = function (run, enemyId, opts) {
    opts = opts || {};
    const def = SB.ENEMIES[enemyId] || SB.BOSSES[enemyId];
    const asc = run.asc;
    const HP_BY_ASC = [0, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.50];
    const hpMult = 1 + (HP_BY_ASC[Math.min(8, asc)] || 0);
    const weak = opts.weak ? 0.8 : 1;
    const enemyHpMod = (SB.modValue(run, "enemyHp") || 0) + (run.enemyHpBonus || 0);
    const hullMax = Math.max(6, Math.round(def.hull * hpMult * weak * (1 - enemyHpMod)));
    const enemyCells = {};
    SB.ROOMS.forEach((r) => (enemyCells[r.id] = (def.cells && def.cells[r.id]) || 2));
    const enemy = {
      id: def.id,
      name: def.name,
      sprite: def.sprite,
      def,
      hull: hullMax,
      hullMax,
      cells: enemyCells,
      maxCells: Object.assign({}, enemyCells),
      ward: (def.ward || 0) + (opts.weak ? -1 : 0) - (SB.modValue(run, "enemyWardStart") || 0),
      fire: {},
      breach: {},
      ion: {},
      evade: (def.evade || 0) + (run.enemyEvadeBonus || 0),
      desc: def.desc,
      boss: !!def.boss,
      elite: !!(def.elite || opts.elite),
      weapons: (def.weapons || []).map((w) => ({
        name: w.name, dmg: w.dmg, charge: 0, need: w.charge, power: w.power || 1,
        tags: w.tags || [], shots: w.shots || 1, target: null,
      })),
      enraged: false,
      repair: def.repair || 0,
      phase: 0,
    };
    if (enemy.ward < 0) enemy.ward = 0;
    const gunBreak = SB.modValue(run, "enemyGunBreak") || 0;
    if (gunBreak) enemy.cells.gun = Math.max(0, enemy.cells.gun - gunBreak);
    const b = {
      run,
      enemy,
      tick: 0,
      phase: "plan",
      hull: run.hull,
      hullMax: run.hullMax,
      power: run.power,
      steam: (SB.modValue(run, "steamStart") || 0) + (run.steamCarry || 0) + (run.perkSteam || 0),
      steamMax: 8,
      ward: (run.power.ward || 0) > 0 ? 1 + (SB.modValue(run, "wardStart") || 0) : 0,
      dodgeBuff: 0,
      buffTicks: 0,
      weapons: run.weapons.map((w, i) => ({ i, id: w.id, charge: 0 })),
      crew: run.crew.map((c) => Object.assign({}, c)),
      target: "gun",
      fires: {},
      breaches: {},
      log: [],
      fx: [],
      lastTelegraph: [],
      modEvasion: SB.modValue(run, "evasion"),
      ascDmg: Math.max(0, (asc >= 3 ? (asc >= 8 ? 2 : 1) : 0) + (run.enemyDmgMod || 0)),
      turnShield: 0,
      started: true,
      opts,
    };
    run.steamCarry = 0;
    // 장전 한도 정리
    SB.reconcileGun(run);
    // 정찰병 + 길잡이 별
    const sc = SB.modValue(run, "startCharge") || 0;
    if (b.crew.some((c) => c.hp > 0 && c.cls === "lookout")) b.weapons.forEach((w) => (w.charge = 1));
    if (sc) b.weapons.forEach((w) => (w.charge += sc));
    b.ward = Math.min(b.ward, Math.max(0, run.power.ward) + (SB.modValue(run, "wardStart") || 0));
    run.stats.damageFreeWin = true;
    run.stats.bossStartHull = run.hull;
    b.startDmg = run.stats.dmgTaken;
    b.log.push({ t: "sys", msg: `${enemy.name} — ${def.desc || ""}` });
    if (def.taunt) b.log.push({ t: "enemy", msg: `“${def.taunt}”` });
    pickEnemyTargets(b);
    return b;
  };

  SB.chargeTicks = function (run, weaponId) {
    const w = SB.WEAPONS[weaponId];
    let mod = (SB.modValue(run, "charge") || 0) + (run.chargePenalty || 0) + (run.shipCharge || 0);
    if (w.drone) mod += SB.modValue(run, "droneCharge") || 0;
    return Math.max(1, w.charge + mod);
  };

  SB.wardMaxOf = function (run) {
    return Math.max(0, run.power.ward || 0);
  };

  function pickEnemyTargets(b) {
    const rooms = ["helm", "ward", "gun", "boiler", "workshop"];
    b.enemy.weapons.forEach((w) => {
      if (w.target == null || w.charge === 0) {
        const weights = {};
        rooms.forEach((r) => (weights[r] = r === "gun" ? 3 : r === "ward" ? 2 : 1.4));
        // 이미 손상된 구획을 노리면 더 아프다
        rooms.forEach((r) => {
          const dmg = b.run.systems[r] ? b.run.systems[r].dmg : 0;
          if (dmg > 0) weights[r] += 1;
        });
        const total = Object.values(weights).reduce((a, x) => a + x, 0);
        let roll = b.run.rng() * total;
        for (const r of rooms) if ((roll -= weights[r]) <= 0) { w.target = r; break; }
        if (!w.target) w.target = "gun";
      }
    });
  }

  SB.enemyWeaponPowered = function (b, w) {
    if (b.enemy.ion && b.enemy.ion.gun > 0) return false;
    return (b.enemy.cells.gun || 0) >= w.power;
  };

  SB.telegraph = function (b) {
    const list = [];
    b.enemy.weapons.forEach((w) => {
      if (!SB.enemyWeaponPowered(b, w)) return;
      const need = Math.max(1, w.need - (b.enemy.enraged ? 1 : 0) + (SB.modValue(b.run, "enemySlow") || 0));
      const left = Math.max(0, need - w.charge);
      list.push({
        name: w.name,
        room: w.target || "gun",
        dmg: w.dmg + b.ascDmg,
        left,
        tags: w.tags,
        shots: w.shots,
      });
    });
    return list.sort((a, c) => a.left - c.left);
  };

  /* ---------- 플레이어 조작 ---------- */
  SB.useAbility = function (b, id) {
    if (b.phase !== "plan") return false;
    const cost = { overcharge: 2, dodge: 2, ward: 2, armor: 2, dive: 2, drone: 2 }[id] || 2;
    if (b.steam < cost) return false;
    b.steam -= cost;
    if (id === "overcharge") {
      b.weapons.forEach((w) => (w.charge += 2));
      b.log.push({ t: "sys", msg: "과열 장전 — 모든 무기 충전 +2" });
    } else if (id === "dodge") {
      b.dodgeBuff = 35; b.buffTicks = 1;
      b.log.push({ t: "sys", msg: "비상 회피 — 이번 박자 회피 +35%" });
    } else if (id === "ward") {
      const max = SB.wardMaxOf(b.run) + (SB.modValue(b.run, "wardStart") || 0);
      b.ward = Math.min(max + 1, b.ward + 2);
      b.log.push({ t: "sys", msg: "응급 방벽 — 방벽 +2층" });
    } else if (id === "armor") {
      b.turnShield = 2;
      b.log.push({ t: "sys", msg: "장갑 태세 — 이번 박자 피해 -2" });
    } else if (id === "dive") {
      b.dodgeBuff = 50; b.buffTicks = 1;
      b.log.push({ t: "sys", msg: "급강하 — 이번 박자 회피 +50%" });
    } else if (id === "drone") {
      SB.repairWorst(b, 2);
      b.log.push({ t: "sys", msg: "수리 드론 — 구획 2칸 수리" });
    }
    return true;
  };

  SB.repairWorst = function (b, amount) {
    const run = b.run;
    let worst = null;
    SB.ROOMS.forEach((r) => {
      if (run.systems[r.id].dmg > 0 && (!worst || run.systems[r.id].dmg > run.systems[worst].dmg)) worst = r.id;
    });
    if (!worst) return false;
    run.systems[worst].dmg = Math.max(0, run.systems[worst].dmg - amount);
    if (run.power[worst] > SB.effCap(run, worst)) {
      run.power[worst] = SB.effCap(run, worst);
      if (worst === "gun") SB.reconcileGun(run);
    }
    return true;
  };

  /* ---------- 박자 해소 ---------- */
  SB.resolveTick = function (b) {
    if (b.phase !== "plan") return;
    b.phase = "resolve";
    const run = b.run;
    const rng = run.rng;
    const E = b.enemy;
    b.fx = [];
    b.tick++;
    run.stats.ticks++;

    // 1. 증기 생산
    if (run.perkSteam3 && b.tick > 0 && b.tick % 3 === 0) b.steam = Math.min(b.steamMax, b.steam + run.perkSteam3);
    const boilerP = run.power.boiler || 0;
    if (boilerP > 0) {
      b.steam = Math.min(b.steamMax, b.steam + boilerP + (SB.modValue(run, "boilerBonus") || 0) * boilerP);
      if (SB.modValue(run, "steamTick") && b.tick % 4 === 0) b.steam = Math.min(b.steamMax, b.steam + SB.modValue(run, "steamTick"));
    }

    // 2. 장전
    b.weapons.forEach((w) => {
      if (run.weapons[w.i] && run.weapons[w.i].powered) w.charge++;
      else if (SB.WEAPONS[w.id].drone) w.charge++;
    });
    E.weapons.forEach((w) => {
      if (SB.enemyWeaponPowered(b, w)) {
        const need = Math.max(1, w.need - (E.enraged ? 1 : 0) + (SB.modValue(run, "enemySlow") || 0));
        w.charge = Math.min(need, w.charge + 1);
      } else w.charge = 0;
    });

    // 3. 아군 사격
    b.weapons.forEach((inst) => {
      const runW = run.weapons[inst.i];
      if (!runW || !runW.powered) { inst.charge = 0; return; }
      const def = SB.WEAPONS[inst.id];
      const need = SB.chargeTicks(run, inst.id);
      if (inst.charge >= need) {
        inst.charge = 0;
        firePlayerWeapon(b, def);
        if (E.hull <= 0) return;
      }
    });

    // 강화 충각: 매 박자 적 선체를 긁는다
    const ramDmg = SB.modValue(run, "ram") || 0;
    if (ramDmg && E.hull > 0) {
      E.hull -= ramDmg;
      run.stats.dmgDealt += ramDmg;
      b.log.push({ t: "player", msg: `충각 — 적 선체 -${ramDmg}` });
      b.fx.push({ from: "player", kind: "hit", room: "helm", dmg: ramDmg });
    }

    // 4. 적 사격
    if (E.hull > 0) {
      E.weapons.forEach((w) => {
        if (!SB.enemyWeaponPowered(b, w)) { w.charge = 0; return; }
        const need = Math.max(1, w.need - (E.enraged ? 1 : 0) + (SB.modValue(run, "enemySlow") || 0));
        if (w.charge >= need) {
          w.charge = 0;
          for (let s = 0; s < (w.shots || 1); s++) {
            enemyShot(b, w);
            if (b.hull <= 0) return;
          }
          w.target = null;
        }
      });
    }

    // 5. 적 내부 상태 (화재/파공/수리/방벽)
    if (E.hull > 0) {
      Object.keys(E.fire).forEach((room) => {
        const burn = (b.tick % 2 === 0 ? 1 : 0) + (SB.modValue(run, "fireDmg") || 0) + (run.fireBonus || 0);
        E.cells[room] = Math.max(0, (E.cells[room] || 0) - burn);
      });
      const fireRooms = Object.keys(E.fire).length;
      const fh = SB.modValue(run, "fireHull") || 0;
      if (fh && fireRooms) {
        E.hull -= fireRooms * fh;
        run.stats.dmgDealt += fireRooms * fh;
        b.log.push({ t: "player", msg: `열기 — 불붙은 구획 ${fireRooms}곳, 적 선체 -${fireRooms * fh}` });
      }
      Object.keys(E.ion).forEach((r) => {
        E.ion[r] -= 1;
        if (E.ion[r] <= 0) delete E.ion[r];
      });
      Object.keys(E.breach).forEach((room) => {
        E.hull -= 1;
        E.breach[room].prog = (E.breach[room].prog || 0) + 1;
        if (E.breach[room].prog >= 3) delete E.breach[room];
      });
      // 적 선원도 구획을 수리한다 (보스·자동인형은 더 빠르게)
      const repRate = E.repair ? 1 : E.boss ? 1 : 2;
      if (b.tick % repRate === 0) {
        let worst = null;
        SB.ROOMS.forEach((r) => {
          const miss = E.maxCells[r.id] - (E.cells[r.id] || 0);
          if (miss > 0 && (!worst || miss > E.maxCells[worst.id] - (E.cells[worst.id] || 0))) worst = r;
        });
        if (worst) {
          E.cells[worst.id] = Math.min(E.maxCells[worst.id], (E.cells[worst.id] || 0) + 1 + (E.repair ? 1 : 0));
          b.log.push({ t: "enemy", msg: `${E.name} — ${SB.ROOM[worst.id].name} 수리` });
        }
      }
      const eWardMax = E.cells.ward || 0;
      if (E.ward < eWardMax && b.tick % 3 === 0 && !(E.ion.ward > 0)) E.ward = Math.min(eWardMax, E.ward + 1);
      // 격노
      const enrageAt = E.def.enrage ? Math.max(0.25, E.def.enrage.at - (run.asc >= 8 ? 0.1 : 0)) : 0;
      if (E.def.enrage && !E.enraged && E.hull <= E.hullMax * enrageAt) {
        E.enraged = true;
        b.log.push({ t: "enemy", msg: `${E.def.enrage.desc}` });
        if (E.boss) {
          const extra = Object.assign({}, (E.def.enrage && E.def.enrage.weapon) || { name: "분노의 일격", dmg: 3, charge: 0, need: 3, power: 2, tags: ["pierce", "aoe"], shots: 1 });
          if (run.asc >= 8) extra.dmg = (extra.dmg || 1) + 1;
          E.weapons.push(Object.assign({ charge: 0, target: null, shots: 1, tags: [] }, extra, { name: extra.name }));
          b.log.push({ t: "enemy", msg: `${E.name} — ${extra.name} 준비` });
        }
      }
    }

    // 6. 선원 작업
    b.crew.forEach((c) => {
      if (c.hp <= 0) return;
      const room = c.room;
      const eng = c.cls === "engineer";
      if (b.fires[room]) {
        b.fires[room].i -= eng ? 2 : 1;
        if (c.hp > 0) { c.hp = Math.max(0, c.hp - 1); if (c.hp === 0) run.stats.crewLost++; }
        run.systems[room].dmg = Math.min(run.caps[room], run.systems[room].dmg + (b.tick % 2 === 0 ? 1 : 0));
        if (b.fires[room].i <= 0) {
          delete b.fires[room];
          run.stats.fireFought++;
          b.log.push({ t: "crew", msg: `${c.name} — ${SB.ROOM[room].name} 소화` });
        }
      } else if (b.breaches[room]) {
        b.breaches[room].prog += (eng ? 2 : 1) + (c.cls === "medic" ? 1 : 0) + (SB.modValue(run, "breachFix") || 0);
        if (b.breaches[room].prog >= 2) {
          delete b.breaches[room];
          b.log.push({ t: "crew", msg: `${c.name} — 파공 봉합` });
        }
      } else if (run.systems[room].dmg > 0) {
        const amount = (eng ? 2 : 1) + (SB.modValue(run, "repair") || 0);
        run.systems[room].dmg = Math.max(0, run.systems[room].dmg - amount);
        run.stats.repaired += amount;
        if (run.power[room] > SB.effCap(run, room)) {
          run.power[room] = SB.effCap(run, room);
          if (room === "gun") SB.reconcileGun(run);
        }
        b.log.push({ t: "crew", msg: `${c.name} — ${SB.ROOM[room].name} 수리` });
      }
      if (c.cls === "medic") {
        b.crew.forEach((o) => {
          if (o !== c && o.hp > 0 && o.room === room && o.hp < o.maxHp) o.hp = Math.min(o.maxHp, o.hp + 1);
        });
      }
    });

    // 7. 정비실 자동 수리 (+ 유령 백조의 정비 패시브)
    const wp = (run.power.workshop || 0) + (run.perkSwan ? 1 : 0);
    for (let i = 0; i < wp; i++) SB.repairWorst(b, 1);
    // 유령 정비: 3박자마다 선체 1 회복
    if (run.perkSwan && b.tick % 3 === 0 && b.hull > 0 && b.hull < b.hullMax) {
      b.hull = Math.min(b.hullMax, b.hull + 1);
      b.log.push({ t: "sys", msg: "유령 정비 — 선체 +1" });
    }
    // 땜질 도구: 4박자마다 선체 1 회복
    if ((SB.modValue(run, "hullTick") || 0) > 0 && b.tick % 4 === 0 && b.hull > 0 && b.hull < b.hullMax) {
      b.hull = Math.min(b.hullMax, b.hull + 1);
      b.log.push({ t: "sys", msg: "땜질 — 선체 +1" });
    }
    // 따뜻한 주전자: 3박자마다 선원 1 회복
    if ((SB.modValue(run, "crewRegen") || 0) > 0 && b.tick % 3 === 0) {
      b.crew.forEach((c) => { if (c.hp > 0 && c.hp < c.maxHp) c.hp = Math.min(c.maxHp, c.hp + 1); });
    }

    // 8. 방벽 재생
    const wmax = Math.max(0, run.power.ward || 0);
    if (b.ward < wmax) {
      let rate = (SB.modValue(run, "wardRegen") || 0) > 0 ? 1 : 2;
      if (run.asc >= 6) rate += 1;
      if (b.tick % rate === 0) b.ward = Math.min(wmax, b.ward + 1);
    }
    b.ward = Math.min(b.ward, wmax + 1);

    // 이온화 회복
    SB.ROOMS.forEach((r) => {
      const st = run.systems[r.id];
      if (st.ion > 0) {
        st.ion--;
        if (st.ion === 0) b.log.push({ t: "sys", msg: `${r.name}의 이온화가 풀렸다` });
      }
    });

    // 9. 상태 정리
    b.turnShield = 0;
    if (b.buffTicks > 0) { b.buffTicks--; if (b.buffTicks <= 0) b.dodgeBuff = 0; }
    pickEnemyTargets(b);

    // 10. 승패
    run.stats.minHull = Math.min(run.stats.minHull, Math.max(0, b.hull));
    if (b.hull <= 0) { b.phase = "lost"; b.hull = 0; }
    else if (E.hull <= 0) {
      b.phase = "won"; E.hull = 0; run.stats.kills++; if (E.boss) run.stats.bosses++;
      if (b.tick <= 1) run.stats.oneVolleyKill = true;
      if (run.stats.dmgTaken === (b.startDmg || 0)) run.stats.untouched = true;
      if (E.boss && b.hull >= (run.stats.bossStartHull || 0)) run.stats.bossNoDamage = true;
    }
    else b.phase = "plan";

    run.hull = Math.max(0, b.hull);
    b.lastTelegraph = SB.telegraph(b);
    return b;
  };

  function inst0IdIsGlass(def) { return def && def.id === "w_glass"; }

  function firePlayerWeapon(b, def) {
    const run = b.run, E = b.enemy;
    const gunner = b.crew.some((c) => c.hp > 0 && c.room === "gun" && c.cls === "gunner");
    run.stats.shotsFired++;
    if (def.drone) b.fx.push({ kind: "drone", id: def.id });
    if (def.tags.includes("repair")) {
      SB.repairWorst(b, 2);
      b.log.push({ t: "player", msg: `${def.name} — 구획 2칸 수리` });
      b.fx.push({ from: "player", kind: "repair" });
      return;
    }
    if (def.tags.includes("wardAdd")) {
      const wmax2 = Math.max(0, run.power.ward || 0);
      b.ward = Math.min(wmax2 + 1, b.ward + 1);
      b.log.push({ t: "player", msg: `${def.name} — 방벽 +1층` });
      b.fx.push({ from: "player", kind: "block" });
      return;
    }
    if (def.tags.includes("buff")) {
      b.dodgeBuff = Math.max(b.dodgeBuff, 20); b.buffTicks = 2;
      b.log.push({ t: "player", msg: `${def.name} — 2박자 회피 +20%` });
      b.fx.push({ from: "player", kind: "buff" });
      return;
    }
    const target = b.target;
    let totalDmg = 0;
    for (let s = 0; s < (def.shots || 1); s++) {
      if (E.hull <= 0) break;
      if (def.tags.includes("sbreak") && E.ward > 0) {
        E.ward = Math.max(0, E.ward - 2);
        b.log.push({ t: "player", msg: `${def.name} — 적 방벽 2층 분쇄` });
      }
      if (E.ward > 0 && !def.tags.includes("pierce")) {
        E.ward--;
        run.stats.blocked += 0;
        b.log.push({ t: "player", msg: `${def.name} — 적 방벽이 막았다` });
        b.fx.push({ from: "player", kind: "block" });
        continue;
      }
      if (!def.tags.includes("precise") && (E.evade || 0) > 0) {
        const effEvade = Math.max(0, (E.evade || 0) - (E.ion && E.ion.helm > 0 ? 25 : 0));
        const roll = run.rng() * 100;
        if (roll < effEvade) {
          b.log.push({ t: "player", msg: `${def.name} — 빗나감` });
          b.fx.push({ from: "player", kind: "miss" });
          continue;
        }
      }
      let dmg = def.dmg + (gunner ? 1 : 0) + (run.perkGunDmg || 0) + (SB.modValue(run, "weaponDmg") || 0);
      if (def.tags.includes("precise")) dmg += SB.modValue(run, "preciseDmg") || 0;
      if (def.tags.includes("aoe")) {
        SB.ROOMS.forEach((r) => {
          const before = E.cells[r.id] || 0;
          E.cells[r.id] = Math.max(0, before - 1);
          if (before > 0) b.fx.push({ from: "player", kind: "hit", room: r.id, dmg: 1 });
        });
        dmg = dmg;
      } else {
        const before = E.cells[target] || 0;
        E.cells[target] = Math.max(0, before - dmg);
        b.fx.push({ from: "player", kind: "hit", room: target, dmg });
      }
      let hullDmg = dmg + (def.tags.includes("hull") ? 1 : 0);
      E.hull -= hullDmg;
      if (E.hull <= 0 && inst0IdIsGlass(def)) b.run.stats.glassKill = true;
      totalDmg += hullDmg;
      run.stats.dmgDealt += hullDmg;
      run.stats.bestHit = Math.max(run.stats.bestHit, hullDmg);
      b.log.push({ t: "player", msg: `${def.name} → ${SB.ROOM[target].name} — 피해 ${hullDmg}` });
      if (def.tags.includes("fire") && !E.fire[target]) {
        E.fire[target] = { i: 2 };
        run.stats.firesSet++;
        b.log.push({ t: "player", msg: `${SB.ROOM[target].name}에 불이 붙었다` });
      }
      if (def.tags.includes("breach") && !E.breach[target]) {
        E.breach[target] = { prog: 0 };
        b.log.push({ t: "player", msg: `${SB.ROOM[target].name}에 파공이 생겼다` });
      }
      if (def.tags.includes("ion")) {
        E.ion[target] = 2;
        run.stats.ions++;
        b.fx.push({ from: "player", kind: "ion", room: target });
        b.log.push({ t: "player", msg: `${SB.ROOM[target].name} 이온화 — 2박자 봉인` });
      }
      if (def.tags.includes("spread")) {
        const order = ["helm", "ward", "gun", "boiler"];
        const idx = order.indexOf(target);
        const side = order[(idx + (run.rng() < 0.5 ? 1 : order.length - 1)) % order.length];
        const prev = E.cells[side] || 0;
        E.cells[side] = Math.max(0, prev - 1);
        if (prev > 0) {
          b.fx.push({ from: "player", kind: "hit", room: side, dmg: 1 });
          b.log.push({ t: "player", msg: `${def.name} — ${SB.ROOM[side].name}에 튀었다` });
        }
      }
      if (def.self) {
        b.hull -= def.self;
        b.log.push({ t: "sys", msg: `${def.name}의 반동 — 선체 -${def.self}` });
      }
    }
    if (totalDmg > 0) b.fx.push({ from: "player", kind: "volley", dmg: totalDmg });
    if (def.tags.includes("loot") && totalDmg > 0) {
      run.scrap += 2;
      run.stats.scrap += 2;
      run.stats.loot = (run.stats.loot || 0) + 2;
      b.fx.push({ from: "player", kind: "loot" });
      b.log.push({ t: "player", msg: `${def.name} — 잔해 +2 인양` });
    }
  }

  function enemyShot(b, w) {
    const run = b.run, E = b.enemy;
    const room = w.target || "gun";
    const precise = w.tags.includes("precise");
    const pierce = w.tags.includes("pierce");
    const ev = SB.evasionOf(run, b) + b.dodgeBuff;
    if (!precise && ev > 0) {
      if (run.rng() * 100 < ev) {
        b.log.push({ t: "enemy", msg: `${w.name} — 회피!` });
        b.fx.push({ from: "enemy", kind: "dodge", room });
        run.stats.dodges++;
        return;
      }
    }
    if (b.ward > 0 && !pierce) {
      b.ward--;
      b.log.push({ t: "enemy", msg: `${w.name} — 방벽이 막았다 (남은 ${b.ward}층)` });
      b.fx.push({ from: "enemy", kind: "block", room });
      run.stats.blocked++;
      return;
    }
    if (b.ward > 0 && pierce) {
      b.log.push({ t: "enemy", msg: `${w.name} — 방벽을 꿰뚫는다` });
    }
    let dmg = w.dmg + b.ascDmg;
    if (b.crew.some((c) => c.hp > 0 && c.room === room && c.cls === "marine")) dmg -= 1;
    if (run.perkArmor) dmg -= 1;
    if (b.turnShield) dmg -= b.turnShield;
    const hs = SB.modValue(run, "lastStand") || 0;
    if (hs && b.hull <= b.hullMax * 0.3) dmg -= hs;
    dmg = Math.max(1, dmg);

    if (w.tags.includes("aoe")) {
      SB.ROOMS.forEach((r) => {
        run.systems[r.id].dmg = Math.min(run.caps[r.id], run.systems[r.id].dmg + 1);
        b.fx.push({ from: "enemy", kind: "hit", room: r.id, dmg: 1 });
      });
      b.log.push({ t: "enemy", msg: `${w.name} — 모든 구획 피해` });
    } else {
      run.systems[room].dmg = Math.min(run.caps[room], run.systems[room].dmg + dmg);
      b.fx.push({ from: "enemy", kind: "hit", room, dmg });
      b.log.push({ t: "enemy", msg: `${w.name} → ${SB.ROOM[room].name} — 피해 ${dmg}` });
    }
    b.hull -= dmg;
    run.stats.dmgTaken += dmg;
    // 동력 초과분 회수
    SB.ROOMS.forEach((r) => {
      if (run.power[r.id] > SB.effCap(run, r.id)) {
        run.power[r.id] = SB.effCap(run, r.id);
        if (r.id === "gun") SB.reconcileGun(run);
      }
    });
    if (w.tags.includes("ion")) {
      run.systems[room].ion = 3;
      b.log.push({ t: "enemy", msg: `${SB.ROOM[room].name} 이온화` });
      b.fx.push({ from: "enemy", kind: "block", room });
      SB.ROOMS.forEach((r) => {
        if (run.power[r.id] > SB.effCap(run, r.id)) {
          run.power[r.id] = SB.effCap(run, r.id);
          if (r.id === "gun") SB.reconcileGun(run);
        }
      });
    }
    if (w.tags.includes("fire") && !b.fires[room]) {
      b.fires[room] = { i: 2 };
      b.log.push({ t: "enemy", msg: `${SB.ROOM[room].name}에 불이 붙었다` });
    }
    if (w.tags.includes("breach") && !b.breaches[room]) {
      b.breaches[room] = { prog: 0 };
      b.log.push({ t: "enemy", msg: `${SB.ROOM[room].name}에 파공이 생겼다` });
    }
  }

  /* ---------------- 보상 ---------------- */
  SB.weaponPool = function (run, sector) {
    const maxR = sector >= 3 ? 4 : sector === 2 ? 3 : 2;
    const pool = SB.WLIST.filter((w) => w.rarity <= maxR);
    return SB.shuffle(run.rng, pool);
  };

  SB.rollWeaponChoices = function (run, n, opts) {
    opts = opts || {};
    const sector = run.sectorIndex + 1;
    const owned = new Set(run.weapons.map((w) => w.id));
    let pool = SB.weaponPool(run, sector).filter((w) => !owned.has(w.id));
    if (pool.length < n) pool = SB.weaponPool(run, sector);
    const out = [];
    const rar = opts.rarityBoost ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const cand = pool.filter((w) => !out.includes(w));
      if (!cand.length) break;
      // 높은 등급 가중
      const weights = cand.map((w) => Math.pow(w.rarity + rar, 1.6));
      const total = weights.reduce((a, x) => a + x, 0);
      let roll = run.rng() * total;
      let chosen = cand[0];
      for (let j = 0; j < cand.length; j++) { if ((roll -= weights[j]) <= 0) { chosen = cand[j]; break; } }
      out.push(chosen);
    }
    return out;
  };

  SB.rollRelicChoices = function (run, n) {
    const owned = new Set(run.relics);
    let pool = SB.RLIST.filter((r) => !owned.has(r.id));
    if (!pool.length) pool = SB.RLIST;
    return SB.shuffle(run.rng, pool).slice(0, n);
  };

  SB.addWeapon = function (run, id) {
    if (run.weapons.length >= run.slots) return false;
    const inst = { id, powered: true };
    const need = SB.weaponPowerNeed(run) + SB.WEAPONS[id].power;
    if (need > SB.gunPool(run)) inst.powered = false;
    run.weapons.push(inst);
    if (!run.stats.weaponTypes.includes(id)) run.stats.weaponTypes.push(id);
    if (SB.WEAPONS[id].drone) {
      run.stats.droneTypes = run.stats.droneTypes || [];
      if (!run.stats.droneTypes.includes(id)) run.stats.droneTypes.push(id);
    }
    return true;
  };

  SB.addRelic = function (run, id) {
    if (run.relics.includes(id)) return false;
    run.relics.push(id);
    run.stats.maxRelics = Math.max(run.stats.maxRelics, run.relics.length);
    const m = SB.RELICS[id].mod || {};
    if (m.reactor) run.reactor += m.reactor;
    if (m.hull) { run.hullMax += m.hull; run.hull = Math.min(run.hullMax, run.hull + m.hull); }
    if (m.crewHp) run.crew.forEach((c) => { c.maxHp += m.crewHp; c.hp += m.crewHp; });
    return true;
  };

  SB.addCrew = function (run, cls) {
    if (run.crew.length >= 8) return false;
    const rng = run.rng;
    const name = SB.pick(rng, SB.NAMES);
    const c = SB.makeCrew(cls || SB.pick(rng, Object.keys(SB.CREW_CLASSES)), name, defaultRoomFor(cls || "gun"));
    run.crew.push(c);
    run.stats.crewMax = Math.max(run.stats.crewMax, run.crew.length);
    return true;
  };

  SB.scrapGain = function (run, base) {
    const mod = (SB.modValue(run, "scrap") || 0) + (run.scrapBonus || 0);
    const v = Math.round(base * (1 + mod));
    run.scrap += v;
    run.stats.scrap += v;
    return v;
  };

  SB.priceOf = function (run, base) {
    const disc = (SB.modValue(run, "discount") || 0) + (run.discountBonus || 0);
    const asc = run.asc >= 5 ? 0.2 : 0;
    return Math.max(1, Math.round(base * (1 - disc + asc)));
  };

  SB.canPay = function (run, cost) { return run.scrap >= cost; };
  SB.pay = function (run, cost) { if (run.scrap < cost) return false; run.scrap -= cost; return true; };

  SB.deathCheck = function (run) {
    if (run.hull <= 0) { run.finished = true; run.won = false; return true; }
    return false;
  };

  /* ---------------- 업적 판정 ---------------- */
  SB.commitTotals = function (run, meta) {
    const t = (meta.total = meta.total || {});
    const d = { runs: 1, wins: 0, kills: 0, bosses: 0, dmg: 0, blocked: 0, dodges: 0, fires: 0,
      ticks: 0, scrap: 0, repairs: 0, events: 0, shops: 0, relics: 0, stormlords: 0 };
    Object.keys(d).forEach((k) => (t[k] = (t[k] || 0) + d[k]));
    t.wins += run.won ? 1 : 0;
    t.kills += run.stats.kills;
    t.bosses += run.stats.bosses;
    t.dmg += run.stats.dmgDealt;
    t.blocked += run.stats.blocked;
    t.dodges += run.stats.dodges;
    t.fires += run.stats.firesSet;
    t.ticks += run.stats.ticks;
    t.scrap += run.stats.scrap;
    t.repairs += run.stats.repairs;
    t.events += run.stats.events;
    t.shops += run.stats.shops;
    t.relics += run.relics.length;
    t.ions = (t.ions || 0) + (run.stats.ions || 0);
    t.loot = (t.loot || 0) + (run.stats.loot || 0);
    t.droneTypes = t.droneTypes || [];
    (run.stats.droneTypes || []).forEach((id) => { if (!t.droneTypes.includes(id)) t.droneTypes.push(id); });
    t.winShips = t.winShips || {};
    if (run.won) t.winShips[run.shipId] = (t.winShips[run.shipId] || 0) + 1;
    if (run.won && run.sectorIndex >= 2) t.stormlords = (t.stormlords || 0) + 1;
  };

  SB.checkAchievements = function (run, meta) {
    const st = run.stats;
    const t = meta.total || {};
    const got = [];
    const give = (id, ok) => {
      if (ok && !meta.ach.includes(id)) { meta.ach.push(id); got.push(id); }
    };
    give("first_blood", st.wins >= 1);
    give("win_1", st.bosses >= 1);
    give("win_run", run.won);
    give("win_asc3", run.won && run.asc >= 3);
    give("win_asc5", run.won && run.asc >= 5);
    give("win_asc8", run.won && run.asc >= 8);
    give("no_repair", run.won && st.repairsUsed === 0);
    give("pacifist", st.peace >= 3);
    give("burner", (t.fires || 0) >= 20);
    give("sniper", st.bestHit >= 6);
    give("shieldwall", (t.blocked || 0) >= 40);
    give("evade", (t.dodges || 0) >= 25);
    give("collector", run.relics.length >= 8);
    give("armada", run.weapons.length >= 4);
    give("crewfull", st.crewMax >= 6);
    give("boss_rush", (t.bosses || 0) >= 8);
    give("daily", run.daily && run.won);
    give("glass", st.glassKill);
    give("scholar", (t.events || 0) + st.events >= 15);
    give("merchant", (t.shops || 0) + st.shops >= 10);
    give("scrap_hoard", run.scrap >= 300 || st.scrap >= 300);
    give("tight", st.minHull <= 3 && st.wins > 0);
    give("flawless", st.bossNoDamage);
    give("firefighter", (st.fireFought || 0) + (t.fireFought || 0) >= 15);
    give("patcher", (t.repairs || 0) + st.repairs >= 60);
    give("weaponsmith", st.weaponTypes.length >= 8);
    give("deep3", run.sectorIndex >= 2);
    give("veteran", (meta.runs || 0) >= 10);
    give("champion", (meta.wins || 0) >= 5);
    give("centurion", (t.kills || 0) >= 100);
    give("dmg1000", (t.dmg || 0) >= 1000);
    give("overkill", st.bestHit >= 10);
    give("all_ships", t.winShips && Object.keys(t.winShips).length >= 4);
    give("swarm", st.kills >= 15);
    give("one_volley", st.oneVolleyKill);
    give("medic", run.won && st.crewLost === 0);
    give("explorer", !!st.allSectors);
    give("storm3", (t.stormlords || 0) >= 3);
    give("hoarder", (t.relics || 0) >= 30);
    give("untouchable", st.untouched);
    give("drone2", ((t.droneTypes || []).length) >= 2);
    give("shipmod", !!run.shipMod);
    give("relic12", run.relics.length >= 12);
    give("ionizer", (st.ions || 0) + (t.ions || 0) >= 15);
    give("salvager", (st.loot || 0) + (t.loot || 0) >= 60);
    return got;
  };
})();
