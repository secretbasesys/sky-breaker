/* ==== data.js — 스카이 브레이커 콘텐츠 ==== */
window.SB = window.SB || {};

SB.VERSION = "1.5.1";

SB.ROOMS = [
  { id: "helm", name: "조타실", icon: "s_helm", short: "조타", desc: "동력 1당 회피 +6%" },
  { id: "ward", name: "에테르 방벽", icon: "s_ward", short: "방벽", desc: "동력만큼 방벽 층, 매 박자 1층 재생" },
  { id: "gun", name: "현측 포대", icon: "s_gun", short: "포대", desc: "무기를 장전하고 발사" },
  { id: "boiler", name: "증기 보일러", icon: "s_boiler", short: "보일러", desc: "동력 1당 증기 +1/박자" },
  { id: "workshop", name: "정비실", icon: "s_workshop", short: "정비", desc: "매 박자 손상 1칸 자동 수리" },
];
SB.ROOM = Object.fromEntries(SB.ROOMS.map((r) => [r.id, r]));

SB.CREW_CLASSES = {
  engineer: { id: "engineer", name: "기관사", icon: "c_engineer", tint: "#e0883c", desc: "수리 2칸 · 소화 2" },
  gunner: { id: "gunner", name: "포수", icon: "c_gunner", tint: "#c8543c", desc: "포대에 있으면 무기 피해 +1" },
  helm: { id: "helm", name: "조타수", icon: "c_helm", tint: "#4a90b8", desc: "조타실에 있으면 회피 +8%" },
  medic: { id: "medic", name: "의무관", icon: "c_medic", tint: "#6fae7a", desc: "같은 구획 선원 1 회복 · 파공 봉합 +1" },
  marine: { id: "marine", name: "돌격수", icon: "c_marine", tint: "#b89040", desc: "같은 구획이 받는 피해 -1" },
  lookout: { id: "lookout", name: "정찰병", icon: "c_lookout", tint: "#a8845c", desc: "전투 시작 시 모든 무기 충전 +1" },
};

SB.NAMES = ["마리", "토비", "한스", "리에", "카일", "벨", "오스카", "네리", "단", "피오", "루크", "세라"];

/* ---------------- 함선 ---------------- */
SB.SHIPS = [
  {
    id: "amberstone", name: "호박돌", sprite: "ship_amberstone", tag: "균형",
    desc: "무난한 황동 상선. 어디서든 굴러가는 기본 함선.",
    hull: 36, reactor: 8, slots: 3,
    caps: { helm: 4, ward: 4, gun: 5, boiler: 3, workshop: 2 },
    power: { helm: 2, ward: 2, gun: 3, boiler: 1, workshop: 0 },
    crew: ["engineer", "gunner", "helm", "medic", "lookout"],
    startWeapons: ["w_cannon", "w_swivel"],
    unlock: null,
    perks: ["steady"],
    perkName: "안정된 노심",
    perkDesc: "전투 시작 시 증기 +2, 3박자마다 증기 +1",
    mod: { name: "이중 노심", desc: "반응로 +1 · 선체 최대 +4", cost: 92,
      apply: (r) => { r.reactor += 1; r.hullMax += 4; r.hull = Math.min(r.hullMax, r.hull + 4); } },
  },
  {
    id: "gull", name: "성난 갈매기", sprite: "ship_gull", tag: "속도",
    desc: "얇고 빠른 순찰선. 회피와 증기로 치고 빠진다.",
    hull: 24, reactor: 8, slots: 3,
    caps: { helm: 5, ward: 3, gun: 4, boiler: 4, workshop: 1 },
    power: { helm: 3, ward: 1, gun: 3, boiler: 1, workshop: 0 },
    crew: ["helm", "gunner", "engineer", "marine"],
    startWeapons: ["w_swivel", "w_chain"],
    unlock: null,
    perks: ["evasion8"],
    perkName: "바람의 날개",
    perkDesc: "회피 +8%",
    mod: { name: "경량 돛", desc: "회피 +6% · 모든 무기 충전 -1박자", cost: 92,
      apply: (r) => { r.perkEvasion = (r.perkEvasion || 0) + 6; r.shipCharge = (r.shipCharge || 0) - 1; } },
  },
  {
    id: "ironside", name: "강철 성벽", sprite: "ship_ironside", tag: "중장갑",
    desc: "두꺼운 철판 화물선. 느리지만 잘 버틴다.",
    hull: 38, reactor: 8, slots: 3,
    caps: { helm: 3, ward: 5, gun: 5, boiler: 2, workshop: 2 },
    power: { helm: 1, ward: 3, gun: 4, boiler: 1, workshop: 0 },
    crew: ["engineer", "gunner", "marine", "medic", "helm"],
    startWeapons: ["w_cannon", "w_flame"],
    unlock: "win_1",
    perks: ["armor"],
    perkName: "철갑 장갑",
    perkDesc: "받는 선체 피해 -1 (최소 1)",
    mod: { name: "보강 늑골", desc: "선체 최대 +8 · 방벽 최대 +1", cost: 92,
      apply: (r) => { r.hullMax += 8; r.hull = Math.min(r.hullMax, r.hull + 8); r.caps.ward += 1; } },
  },
  {
    id: "swan", name: "유령 백조", sprite: "ship_swan", tag: "정비",
    desc: "고급 에테르 범선. 스스로 구획을 고치고 증기로 버틴다.",
    hull: 31, reactor: 8, slots: 3,
    caps: { helm: 4, ward: 4, gun: 4, boiler: 3, workshop: 3 },
    power: { helm: 1, ward: 2, gun: 4, boiler: 1, workshop: 0 },
    crew: ["engineer", "medic", "gunner", "helm", "lookout"],
    startWeapons: ["w_bolt", "w_swivel"],
    unlock: "win_asc3",
    perks: ["swan"],
    perkName: "유령 정비",
    perkDesc: "매 박자 손상 1칸 수리 · 3박자마다 선체 1 회복 · 회피 +5%",
    mod: { name: "에테르 정비실", desc: "정비실 최대 +1 · 선체 최대 +4", cost: 92,
      apply: (r) => { r.caps.workshop += 1; r.hullMax += 4; r.hull = Math.min(r.hullMax, r.hull + 4); } },
  },
];
SB.SHIP = Object.fromEntries(SB.SHIPS.map((s) => [s.id, s]));

/* ---------------- 무기 ---------------- */
/* tags: pierce 방벽무시 / precise 회피무시 / fire 화재 / breach 파공 / hull 선체집중 / aoe 광역 / sbreak 방벽분쇄 / repair 아군수리 / buff 회피 */
SB.WEAPONS = {
  w_swivel: { id: "w_swivel", name: "소형 선회포", icon: "w_swivel", power: 1, charge: 1, dmg: 1, shots: 1, tags: [], rarity: 1, price: 32, desc: "가볍고 빠르다. 빈틈을 찌른다." },
  w_cannon: { id: "w_cannon", name: "황동 함포", icon: "w_cannon", power: 2, charge: 2, dmg: 2, shots: 1, tags: [], rarity: 1, price: 42, desc: "표준 현측포. 믿을 만하다." },
  w_mortar: { id: "w_mortar", name: "청동 박격포", icon: "w_mortar", power: 2, charge: 3, dmg: 3, shots: 1, tags: [], rarity: 1, price: 46, desc: "느리지만 묵직한 한 방." },
  w_chain: { id: "w_chain", name: "6연장 속사포", icon: "w_chain", power: 2, charge: 2, dmg: 1, shots: 3, tags: [], rarity: 1, price: 48, desc: "방벽 층을 갈아 버린다." },
  w_harpoon: { id: "w_harpoon", name: "작살포", icon: "w_harpoon", power: 1, charge: 2, dmg: 2, shots: 1, tags: ["precise", "breach"], rarity: 1, price: 50, desc: "회피를 무시하고 선체를 찢는다." },
  w_flame: { id: "w_flame", name: "화염 분사기", icon: "w_flame", power: 2, charge: 2, dmg: 1, shots: 1, tags: ["fire"], rarity: 1, price: 52, desc: "구획에 불을 붙인다. 선원이 괴로워한다." },
  w_bolt: { id: "w_bolt", name: "테슬라 코일", icon: "w_bolt", power: 3, charge: 3, dmg: 1, shots: 3, tags: ["pierce"], rarity: 2, price: 62, desc: "방벽을 통과하는 번개 세 갈래." },
  w_bomb: { id: "w_bomb", name: "시계태엽 폭탄", icon: "w_bomb", power: 2, charge: 3, dmg: 3, shots: 1, tags: ["breach"], rarity: 2, price: 58, desc: "장갑판을 뜯어 파공을 낸다." },
  w_torpedo: { id: "w_torpedo", name: "어뢰 발사관", icon: "w_torpedo", power: 3, charge: 4, dmg: 4, shots: 1, tags: ["hull"], rarity: 2, price: 66, desc: "선체를 직접 노린다. 방벽은 소용없다." },
  w_beam: { id: "w_beam", name: "에테르 광선", icon: "w_beam", power: 3, charge: 3, dmg: 2, shots: 1, tags: ["pierce"], rarity: 2, price: 64, desc: "방벽을 녹여 통과하는 빛줄기." },
  w_twin: { id: "w_twin", name: "쌍둥이 박격포", icon: "w_mortar", power: 3, charge: 3, dmg: 2, shots: 2, tags: [], rarity: 2, price: 70, desc: "두 발을 나란히 얹는다." },
  w_glass: { id: "w_glass", name: "유리 대포", icon: "w_beam", power: 2, charge: 3, dmg: 6, shots: 1, tags: ["pierce"], rarity: 2, price: 74, desc: "발사할 때마다 우리 선체도 1 상한다." , self: 1 },
  w_storm: { id: "w_storm", name: "폭풍 창", icon: "w_bolt", power: 3, charge: 3, dmg: 2, shots: 1, tags: ["pierce", "fire"], rarity: 2, price: 76, desc: "번개가 구획을 태운다." },
  w_shredder: { id: "w_shredder", name: "방벽 분쇄포", icon: "w_mortar", power: 2, charge: 3, dmg: 1, shots: 2, tags: ["sbreak"], rarity: 2, price: 68, desc: "명중하면 적 방벽을 2층 걷어낸다." },
  w_drill: { id: "w_drill", name: "드릴 어뢰", icon: "w_torpedo", power: 3, charge: 4, dmg: 5, shots: 1, tags: ["hull", "breach"], rarity: 3, price: 88, desc: "뚫고 들어가 파공을 남긴다." },
  w_volley: { id: "w_volley", name: "성운 작렬포", icon: "w_bomb", power: 3, charge: 4, dmg: 1, shots: 1, tags: ["aoe", "pierce"], rarity: 3, price: 86, desc: "모든 구획을 고루 때린다." },
  w_rail: { id: "w_rail", name: "철갑 관통포", icon: "w_cannon", power: 3, charge: 3, dmg: 3, shots: 1, tags: ["pierce", "precise"], rarity: 3, price: 90, desc: "방벽도 회피도 통하지 않는다." },
  w_gatling: { id: "w_gatling", name: "증기 기관총", icon: "w_chain", power: 2, charge: 1, dmg: 1, shots: 4, tags: [], rarity: 2, price: 72, desc: "매 박자 탄막을 뿌린다." },
  w_molten: { id: "w_molten", name: "용융 노즐", icon: "w_flame", power: 3, charge: 3, dmg: 2, shots: 1, tags: ["fire", "breach"], rarity: 3, price: 84, desc: "태우고, 찢는다." },
  w_lance: { id: "w_lance", name: "에테르 창", icon: "w_beam", power: 4, charge: 3, dmg: 5, shots: 1, tags: ["pierce"], rarity: 3, price: 94, desc: "동력을 몰아넣은 일격." },
  w_swarm: { id: "w_swarm", name: "유도 벌떼", icon: "w_swivel", power: 2, charge: 4, dmg: 1, shots: 4, tags: ["precise"], rarity: 3, price: 82, desc: "피할 수 없는 네 발." },
  w_repair: { id: "w_repair", name: "수리 포탑", icon: "s_workshop", power: 1, charge: 2, dmg: 0, shots: 0, tags: ["repair"], rarity: 2, price: 60, desc: "가장 심하게 부서진 구획을 2칸 고친다." },
  w_beacon: { id: "w_beacon", name: "신호탄 발사기", icon: "w_flare", power: 1, charge: 3, dmg: 0, shots: 0, tags: ["buff"], rarity: 2, price: 56, desc: "두 박자 동안 회피 +20%." },
  w_skybreaker: { id: "w_skybreaker", name: "천공 절단포", icon: "w_beam", power: 4, charge: 4, dmg: 7, shots: 1, tags: ["pierce", "hull"], rarity: 4, price: 120, desc: "하늘을 가르는 마지막 한 발." },
  w_tempest: { id: "w_tempest", name: "폭풍우 포", icon: "w_bolt", power: 3, charge: 3, dmg: 1, shots: 1, tags: ["aoe", "fire", "pierce"], rarity: 4, price: 115, desc: "모든 구획에 불을 뿌린다." },
  w_leviathan: { id: "w_leviathan", name: "리바이어던 작살", icon: "w_harpoon", power: 3, charge: 5, dmg: 6, shots: 1, tags: ["precise", "hull"], rarity: 4, price: 118, desc: "괴수를 잡던 작살. 지금은 함선을 잡는다." },
  d_scout: { id: "d_scout", name: "정찰 드론", icon: "d_scout", power: 0, charge: 3, dmg: 1, shots: 2, tags: ["precise", "drone"], rarity: 2, price: 64, desc: "동력 없이 스스로 뜬다. 피할 수 없는 두 발.", drone: true },
  d_bomber: { id: "d_bomber", name: "폭탄 드론", icon: "d_bomber", power: 0, charge: 4, dmg: 2, shots: 1, tags: ["fire", "breach", "drone"], rarity: 3, price: 78, desc: "적 구획에 붙어 터진다. 불과 파공을 남긴다.", drone: true },
  d_ward: { id: "d_ward", name: "수호 드론", icon: "d_ward", power: 0, charge: 3, dmg: 0, shots: 0, tags: ["wardAdd", "drone"], rarity: 3, price: 74, desc: "발사할 때마다 우리 방벽 +1층.", drone: true },
  w_eternal: { id: "w_eternal", name: "영원의 노심", icon: "r_crystal", power: 4, charge: 3, dmg: 3, shots: 2, tags: ["pierce", "fire"], rarity: 4, price: 125, desc: "식지 않는 에테르가 두 번 터진다." },
  w_ionizer: { id: "w_ionizer", name: "이온 분사포", icon: "w_ion", power: 2, charge: 3, dmg: 1, shots: 1, tags: ["ion", "precise"], rarity: 2, price: 70, desc: "적 구획을 2박자 얼린다. 회피를 무시한다." },
  w_scatter: { id: "w_scatter", name: "산탄포", icon: "w_scatter", power: 2, charge: 2, dmg: 2, shots: 1, tags: ["spread"], rarity: 2, price: 66, desc: "표적과 옆 구획을 함께 긁는다." },
  w_cinder: { id: "w_cinder", name: "잿불 발사기", icon: "w_cinder", power: 2, charge: 3, dmg: 2, shots: 1, tags: ["fire", "sbreak"], rarity: 3, price: 80, desc: "방벽을 걷어내고 불을 붙인다." },
  w_grapple: { id: "w_grapple", name: "인양 갈고리", icon: "w_grapple", power: 1, charge: 2, dmg: 1, shots: 1, tags: ["loot"], rarity: 2, price: 58, desc: "명중할 때마다 잔해 +2. 난파선에서 건져 올린다." },
};
SB.WLIST = Object.values(SB.WEAPONS);
SB.RARITY_NAME = { 1: "일반", 2: "정교", 3: "희귀", 4: "전설" };
SB.RARITY_COLOR = { 1: "#cdbfa4", 2: "#79b6c9", 3: "#b48ae0", 4: "#e8b34a" };

/* ---------------- 유물 ---------------- */
SB.RELICS = {
  r_compass: { id: "r_compass", name: "황동 나침반", icon: "r_compass", desc: "회피 +6%", mod: { evasion: 6 } },
  r_gear: { id: "r_gear", name: "과부하 톱니", icon: "r_gear", desc: "반응로 동력 +1", mod: { reactor: 1 } },
  r_crystal: { id: "r_crystal", name: "에테르 결정", icon: "r_crystal", desc: "전투 시작 시 방벽 +1층", mod: { wardStart: 1 } },
  r_bell: { id: "r_bell", name: "선원의 종", icon: "r_bell", desc: "선원 최대 체력 +1", mod: { crewHp: 1 } },
  r_lantern: { id: "r_lantern", name: "항로의 등불", icon: "r_lantern", desc: "사건에서 얻는 잔해 +30%", mod: { eventScrap: 0.3 } },
  r_anchor: { id: "r_anchor", name: "무거운 닻", icon: "r_anchor", desc: "선체 최대 +6 (즉시 회복)", mod: { hull: 6 } },
  r_feather: { id: "r_feather", name: "갈매기 깃", icon: "r_feather", desc: "무기 충전 -1박자 (최소 1)", mod: { charge: -1 } },
  r_hourglass: { id: "r_hourglass", name: "모래시계", icon: "r_hourglass", desc: "4박자마다 증기 +2", mod: { steamTick: 2 } },
  r_bottle: { id: "r_bottle", name: "폭풍의 병", icon: "r_bottle", desc: "전투 시작 시 증기 +4", mod: { steamStart: 4 } },
  r_mask: { id: "r_mask", name: "교섭가의 가면", icon: "r_mask", desc: "상점 가격 20% 할인", mod: { discount: 0.2 } },
  r_coin: { id: "r_coin", name: "행운의 금화", icon: "r_coin", desc: "잔해 획득 +25%", mod: { scrap: 0.25 } },
  r_wing: { id: "r_wing", name: "기계 날개", icon: "r_wing", desc: "방벽 재생 +1층/박자", mod: { wardRegen: 1 } },
  r_spyglass: { id: "r_spyglass", name: "정찰 망원경", icon: "r_spyglass", desc: "적의 예상을 1박자 먼저 본다 · 회피 +3%", mod: { evasion: 3, foresight: 1 } },
  r_heart: { id: "r_heart", name: "황동 심장", icon: "r_heart", desc: "선체 30% 이하일 때 받는 피해 -1", mod: { lastStand: 1 } },
  r_hammer: { id: "r_hammer", name: "대장간 망치", icon: "r_hammer", desc: "구획 수리 +1칸", mod: { repair: 1 } },
  r_rope: { id: "r_rope", name: "단단한 밧줄", icon: "r_rope", desc: "파공이 매 박자 1씩 스스로 메워진다", mod: { breachFix: 1 } },
  r_lens: { id: "r_lens", name: "정밀 렌즈", icon: "r_lens", desc: "정밀 무기(회피 무시) 피해 +1", mod: { preciseDmg: 1 } },
  r_flame: { id: "r_flame", name: "꺼지지 않는 불씨", icon: "r_flame", desc: "적 화재가 매 박자 구획 1칸을 더 태운다", mod: { fireDmg: 1 } },
  r_skull: { id: "r_skull", name: "해골 뱃머리", icon: "r_skull", desc: "적 선체 최대 -12%", mod: { enemyHp: 0.12 } },
  r_wheel: { id: "r_wheel", name: "예비 조타륜", icon: "r_wheel", desc: "회피 +10%", mod: { evasion: 10 } },
  r_scale: { id: "r_scale", name: "황동 저울", icon: "r_scale", desc: "선체 최대 +4 · 회피 -3%", mod: { hull: 4, evasion: -3 } },
  r_key: { id: "r_key", name: "태엽 열쇠", icon: "r_key", desc: "전투 시작 시 증기 +2", mod: { steamStart: 2 } },
  r_book: { id: "r_book", name: "항해 일지", icon: "r_book", desc: "사건 잔해 +20% · 상점 10% 할인", mod: { eventScrap: 0.2, discount: 0.1 } },
  r_star: { id: "r_star", name: "길잡이 별", icon: "r_star", desc: "전투 시작 시 모든 무기 충전 +1", mod: { startCharge: 1 } },
  r_cannonball: { id: "r_cannonball", name: "포환 더미", icon: "r_cannonball", desc: "모든 무기 피해 +1", mod: { weaponDmg: 1 } },
  r_furnace: { id: "r_furnace", name: "과열 화로", icon: "r_furnace", desc: "보일러 동력 1당 증기 +1 더", mod: { boilerBonus: 1 } },
  r_horn: { id: "r_horn", name: "안개 나팔", icon: "r_horn", desc: "전투 시작 시 적 방벽 -1층", mod: { enemyWardStart: 1 } },
  r_ram: { id: "r_ram", name: "강화 충각", icon: "r_ram", desc: "매 박자 적 선체 1 피해", mod: { ram: 1 } },
  r_teapot: { id: "r_teapot", name: "따뜻한 주전자", icon: "r_teapot", desc: "3박자마다 선원 체력 +1", mod: { crewRegen: 1 } },
  r_hook: { id: "r_hook", name: "인양 갈고리", icon: "r_hook", desc: "전투 승리 시 잔해 +8", mod: { killScrap: 8 } },
  r_patch: { id: "r_patch", name: "땜질 도구", icon: "r_patch", desc: "4박자마다 선체 +1", mod: { hullTick: 1 } },
  r_jammer: { id: "r_jammer", name: "방해 전파기", icon: "r_jammer", desc: "적 무기 충전 +1박자", mod: { enemySlow: 1 } },
  r_buoy: { id: "r_buoy", name: "표류 부표", icon: "r_buoy", desc: "전투 시작 시 적 포대 1칸 파손", mod: { enemyGunBreak: 1 } },
  r_thermo: { id: "r_thermo", name: "열기 압력계", icon: "r_thermo", desc: "적 화재 구획마다 매 박자 적 선체 -1", mod: { fireHull: 1 } },
  r_lodestone: { id: "r_lodestone", name: "자석 광석", icon: "r_lodestone", desc: "드론 충전 -1박자", mod: { droneCharge: -1 } },
  r_pennant: { id: "r_pennant", name: "신호 깃발", icon: "r_pennant", desc: "전투 시작 시 방벽 +1 · 증기 +2", mod: { wardStart: 1, steamStart: 2 } },
};
SB.RLIST = Object.values(SB.RELICS);

/* ---------------- 적 ---------------- */
/* shots: [{dmg, charge, power, tags, name}] — 적 무기는 power(필요 포대 칸) 이하일 때 장전 */
SB.ENEMIES = {
  e_patrol: { id: "e_patrol", name: "황동 초계정", sprite: "e_patrol", sector: 1, hull: 16, ward: 0, evade: 5, cells: { helm: 3, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "함포", dmg: 2, charge: 2, power: 1 }], scrap: 16, desc: "군도의 질서를 지킨다는 황동 초계정. 포문이 하나뿐이다." },
  e_skiff: { id: "e_skiff", name: "해적 슬루프", sprite: "e_skiff", sector: 1, hull: 14, ward: 0, evade: 8, cells: { helm: 2, ward: 1, gun: 3, boiler: 2 }, weapons: [{ name: "선회포", dmg: 1, charge: 1, power: 1 }], scrap: 15, desc: "누더기 돛을 단 약탈선. 빠르지만 약하다." },
  e_kite: { id: "e_kite", name: "바람 연", sprite: "e_kite", sector: 1, hull: 12, ward: 0, evade: 16, cells: { helm: 2, ward: 1, gun: 2, boiler: 2 }, weapons: [{ name: "전격", dmg: 2, charge: 2, power: 1, tags: ["precise"] }], scrap: 15, beast: true, desc: "살아 있는 연. 전격을 흘려보낸다." },
  e_gull: { id: "e_gull", name: "철부리 갈매기", sprite: "e_gull", sector: 1, hull: 18, ward: 0, evade: 12, cells: { helm: 3, ward: 1, gun: 2, boiler: 2 }, weapons: [{ name: "급강하", dmg: 3, charge: 3, power: 1 }], scrap: 17, beast: true, desc: "철판 깃을 세운 거대 갈매기. 급강하를 조심하라." },
  e_ram: { id: "e_ram", name: "충각선", sprite: "e_ram", sector: 1, hull: 24, ward: 1, evade: 3, cells: { helm: 3, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "충각", dmg: 4, charge: 3, power: 1, tags: ["hull"] }], scrap: 19, desc: "뾰족한 앞머리로 들이받는다. 조타실을 노린다." },
  e_stormship: { id: "e_stormship", name: "폭풍 프리깃", sprite: "e_stormship", sector: 2, hull: 26, ward: 1, evade: 8, cells: { helm: 3, ward: 3, gun: 4, boiler: 3 }, weapons: [{ name: "뇌격", dmg: 2, charge: 2, power: 1, tags: ["pierce"] }, { name: "화염탄", dmg: 2, charge: 4, power: 2, tags: ["fire"] }], scrap: 24, desc: "번개를 돛대에 매단 전함. 방벽이 소용없다." },
  e_jelly: { id: "e_jelly", name: "번개 해파리", sprite: "e_jelly", sector: 2, hull: 20, ward: 1, evade: 10, cells: { helm: 2, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "감전", dmg: 1, charge: 1, power: 1 }, { name: "방전", dmg: 3, charge: 3, power: 2, tags: ["pierce"] }], scrap: 23, beast: true, desc: "구름 사이를 떠다니는 전기 주머니." },
  e_wasp: { id: "e_wasp", name: "증기 말벌", sprite: "e_wasp", sector: 2, hull: 16, ward: 0, evade: 20, cells: { helm: 3, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "침", dmg: 2, charge: 2, power: 1, tags: ["precise"] }], scrap: 22, beast: true, desc: "유리 날개가 요란하다. 회피가 높다." },
  e_manta: { id: "e_manta", name: "황동 가오리", sprite: "e_manta", sector: 2, hull: 30, ward: 2, evade: 6, cells: { helm: 3, ward: 3, gun: 4, boiler: 3 }, weapons: [{ name: "날개 베기", dmg: 3, charge: 3, power: 1 }], scrap: 25, beast: true, desc: "쇠 날개로 배를 긁는다. 방벽이 두껍다." },
  e_whale: { id: "e_whale", name: "구름고래", sprite: "e_whale", sector: 2, hull: 44, ward: 0, evade: 0, cells: { helm: 2, ward: 2, gun: 3, boiler: 3 }, weapons: [{ name: "고래 노래", dmg: 2, charge: 4, power: 1, tags: ["aoe"] }], scrap: 30, beast: true, boss: false, desc: "등에 섬을 이고 다니는 거대 괴수. 모든 구획이 울린다." },
  e_automaton: { id: "e_automaton", name: "태엽 거인", sprite: "e_automaton", sector: 3, hull: 30, ward: 1, evade: 5, cells: { helm: 3, ward: 3, gun: 4, boiler: 3 }, weapons: [{ name: "태엽 포", dmg: 3, charge: 2, power: 1 }, { name: "이온 방출기", dmg: 1, charge: 3, power: 2, tags: ["ion", "pierce"] }], scrap: 28, desc: "심연의 자동인형. 스스로 부품을 갈아 끼운다.", repair: 1 },
  e_dread: { id: "e_dread", name: "심연 드레드노트", sprite: "e_dread", sector: 3, hull: 48, ward: 2, evade: 4, cells: { helm: 3, ward: 4, gun: 5, boiler: 3 }, weapons: [{ name: "주포", dmg: 4, charge: 3, power: 1, tags: ["hull"] }, { name: "부포", dmg: 2, charge: 2, power: 2 }], scrap: 34, desc: "황동 심연을 지키는 철갑. 두 문의 포가 쉬지 않는다." },
  e_corsair: { id: "e_corsair", name: "해적 기함", sprite: "e_corsair", sector: 3, hull: 42, ward: 2, evade: 10, cells: { helm: 4, ward: 3, gun: 4, boiler: 3 }, weapons: [{ name: "현측 일제사격", dmg: 2, charge: 2, power: 1, shots: 2 }, { name: "화약통", dmg: 3, charge: 4, power: 2, tags: ["fire", "breach"] }], scrap: 36, elite: true, desc: "바다 대신 하늘을 고른 해적의 기함." },
  e_zeppelin: { id: "e_zeppelin", name: "거대 비행선", sprite: "e_zeppelin", sector: 3, hull: 46, ward: 3, evade: 2, cells: { helm: 3, ward: 4, gun: 5, boiler: 4 }, weapons: [{ name: "폭격", dmg: 3, charge: 3, power: 1, tags: ["aoe"] }, { name: "기관포", dmg: 1, charge: 1, power: 2, shots: 2 }], scrap: 38, elite: true, desc: "하늘을 채우는 거대한 그림자. 방벽이 두껍다." },
  e_leviathan: { id: "e_leviathan", name: "황동 리바이어던", sprite: "b_leviathan", sector: 3, hull: 54, ward: 2, evade: 6, cells: { helm: 4, ward: 4, gun: 5, boiler: 4 }, weapons: [{ name: "강철 비늘", dmg: 3, charge: 2, power: 1, shots: 2 }, { name: "용광로 숨결", dmg: 4, charge: 4, power: 2, tags: ["fire", "pierce"] }], scrap: 44, elite: true, boss: true, desc: "부유섬을 감고 도는 황동 뱀. 만나면 도망쳐라." },
  e_skiff2: { id: "e_skiff2", name: "심연 약탈선", sprite: "e_skiff", sector: 3, hull: 22, ward: 0, evade: 14, cells: { helm: 3, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "약탈포", dmg: 2, charge: 1, power: 1 }], scrap: 26, desc: "심연의 난파선을 뜯어 만든 배." },
  e_patrol2: { id: "e_patrol2", name: "황동 경비정", sprite: "e_patrol", sector: 2, hull: 20, ward: 1, evade: 6, cells: { helm: 3, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "경비포", dmg: 2, charge: 2, power: 1 }, { name: "조명탄", dmg: 1, charge: 2, power: 2, tags: ["fire"] }], scrap: 21, desc: "군도 경비대의 증원함." },
  e_gull2: { id: "e_gull2", name: "폭풍 갈매기", sprite: "e_gull", sector: 2, hull: 24, ward: 0, evade: 18, cells: { helm: 4, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "번개 급강하", dmg: 3, charge: 3, power: 1, tags: ["pierce"] }], scrap: 24, beast: true, desc: "번개를 맞고 더 사나워졌다." },
  e_squall: { id: "e_squall", name: "돌풍 습격정", sprite: "e_squall", sector: 2, hull: 22, ward: 1, evade: 12, cells: { helm: 3, ward: 2, gun: 3, boiler: 2 }, weapons: [{ name: "돌풍 포", dmg: 1, charge: 2, power: 1, shots: 2 }, { name: "이온 폭뢰", dmg: 1, charge: 3, power: 2, tags: ["ion", "precise"] }], scrap: 24, desc: "두 발씩 흩뿌리고, 계통을 얼려 버린다." },
  e_warden: { id: "e_warden", name: "심연 파수꾼", sprite: "e_warden", sector: 3, hull: 44, ward: 3, evade: 0, cells: { helm: 4, ward: 4, gun: 4, boiler: 3 }, weapons: [{ name: "성광 포", dmg: 3, charge: 3, power: 1, tags: ["pierce"] }, { name: "구속 사슬", dmg: 1, charge: 2, power: 2, tags: ["precise", "ion"] }], scrap: 30, repair: 1, desc: "잠든 신전을 지키는 황동 거상. 사슬이 구획을 묶는다." },
};

/* ---------------- 보스 ---------------- */
SB.BOSSES = {
  b_corsairking: {
    id: "b_corsairking", name: "해적왕 모르간", sprite: "b_corsairking", hull: 50, ward: 2, evade: 8,
    cells: { helm: 4, ward: 3, gun: 5, boiler: 3 }, scrap: 55, boss: true,
    weapons: [{ name: "현측 일제사격", dmg: 2, charge: 2, power: 1, shots: 2 }, { name: "화약통", dmg: 3, charge: 3, power: 2, tags: ["fire"] }, { name: "선원 저격", dmg: 2, charge: 3, power: 2, tags: ["precise"] }],
    enrage: { at: 0.5, desc: "격노 — 모든 무기 충전 -1", weapon: { name: "약탈의 일격", dmg: 2, charge: 2, power: 1, shots: 2, tags: [] } },
    desc: "서풍 군도를 쥐고 있는 해적왕. 검은 돛에 금빛 해골.",
    taunt: "이 하늘에서 내 깃발을 모르는 배는 없지.",
  },
  b_tempest: {
    id: "b_tempest", name: "폭풍 기사", sprite: "b_tempest", hull: 54, ward: 2, evade: 6,
    cells: { helm: 4, ward: 4, gun: 5, boiler: 4 }, scrap: 62, boss: true,
    weapons: [{ name: "뇌창", dmg: 3, charge: 3, power: 1, tags: ["pierce", "ion"] }, { name: "폭풍 연타", dmg: 1, charge: 2, power: 2, shots: 3 }, { name: "천둥 사격", dmg: 2, charge: 4, power: 2, tags: ["fire"] }],
    enrage: { at: 0.5, desc: "격노 — 폭풍 연타 4연발", weapon: { name: "연쇄 뇌격", dmg: 2, charge: 3, power: 1, tags: ["pierce", "ion"] } },
    desc: "천둥 협곡의 주인. 투구 모양의 철장이 번쩍인다.",
    taunt: "천둥은 나를 위해 울린다.",
  },
  b_stormlord: {
    id: "b_stormlord", name: "폭풍 군주 아르곤", sprite: "b_stormlord", hull: 86, ward: 2, evade: 8,
    cells: { helm: 5, ward: 4, gun: 5, boiler: 4 }, scrap: 80, boss: true, final: true,
    weapons: [{ name: "폭풍의 눈", dmg: 4, charge: 3, power: 1, tags: ["pierce"] }, { name: "번개 폭풍", dmg: 2, charge: 2, power: 2, tags: ["aoe", "fire"] }, { name: "왕관의 심판", dmg: 3, charge: 3, power: 2, tags: ["precise", "hull"] }, { name: "천공 붕괴", dmg: 6, charge: 4, power: 2, tags: ["aoe", "pierce"] }],
    enrage: { at: 0.5, desc: "격노 — 번개 폭풍이 매 2박자" },
    desc: "하늘을 삼킨 폭풍 그 자체. 왕관이 번개로 빛난다.",
    taunt: "바람이 멎는 날, 나도 멎으리라.",
  },
};

/* ---------------- 승천 ---------------- */
SB.ASC = [
  { lv: 0, name: "평범한 항해", desc: "보정 없음" },
  { lv: 1, name: "거센 바람", desc: "적 선체 +10%" },
  { lv: 2, name: "옅은 안개", desc: "적 선체 +15% · 시작 잔해 -10" },
  { lv: 3, name: "몰아치는 비", desc: "적 선체 +20% · 적 피해 +1" },
  { lv: 4, name: "천둥의 노래", desc: "적 선체 +25% · 정예 1개 추가" },
  { lv: 5, name: "부서진 나침반", desc: "적 선체 +30% · 시작 잔해 -20 · 상점 가격 +20%" },
  { lv: 6, name: "검은 구름", desc: "적 선체 +35% · 적 피해 +1 · 방벽 재생 -1" },
  { lv: 7, name: "폭풍의 문", desc: "적 선체 +40% · 시작 선체 -5 · 정예 2개" },
  { lv: 8, name: "군주의 왕관", desc: "적 선체 +50% · 적 피해 +2 · 보스 격노 강화" },
];

/* ---------------- 업적 ---------------- */
SB.ACH = [
  { id: "first_blood", name: "첫 사격", desc: "첫 전투를 이겼다.", icon: "w_cannon" },
  { id: "win_1", name: "구역 돌파", desc: "첫 구역의 보스를 쓰러뜨렸다.", icon: "n_boss", unlock: "ironside" },
  { id: "win_run", name: "하늘을 건넌 자", desc: "폭풍 군주를 쓰러뜨렸다.", icon: "b_stormlord" },
  { id: "win_asc3", name: "거센 바람을 뚫고", desc: "승천 3 이상에서 항해를 마쳤다.", icon: "r_wing", unlock: "swan" },
  { id: "win_asc5", name: "폭풍의 문을 열고", desc: "승천 5 이상에서 항해를 마쳤다.", icon: "r_bottle" },
  { id: "win_asc8", name: "군주의 왕관", desc: "승천 8에서 폭풍 군주를 쓰러뜨렸다.", icon: "b_stormlord" },
  { id: "no_repair", name: "무결점 항해", desc: "선체를 한 번도 사지 않고 완주했다.", icon: "s_workshop" },
  { id: "pacifist", name: "설득의 달인", desc: "사건에서 전투를 3번 피했다.", icon: "r_mask" },
  { id: "burner", name: "불을 다루는 자", desc: "화재로 적 구획 20칸을 태웠다.", icon: "w_flame" },
  { id: "sniper", name: "한 발의 정밀", desc: "단일 사격으로 6 피해를 넣었다.", icon: "w_cannon" },
  { id: "shieldwall", name: "철벽", desc: "방벽으로 40발을 막았다.", icon: "s_ward" },
  { id: "evade", name: "바람처럼", desc: "회피 25번 성공.", icon: "r_feather" },
  { id: "collector", name: "유물 수집가", desc: "유물 8개를 모은 채 항해했다.", icon: "r_crystal" },
  { id: "armada", name: "무기고", desc: "무기 4문을 장전한 채 전투했다.", icon: "s_gun" },
  { id: "crewfull", name: "만선", desc: "선원 6명을 태웠다.", icon: "c_engineer" },
  { id: "boss_rush", name: "보스 사냥꾼", desc: "보스 8척을 격침했다.", icon: "n_boss" },
  { id: "daily", name: "오늘의 항해", desc: "오늘의 항해를 완료했다.", icon: "r_hourglass" },
  { id: "glass", name: "유리 대포", desc: "유리 대포로 마지막 일격을 넣었다.", icon: "w_beam" },
  { id: "scholar", name: "사건 연구가", desc: "사건을 15번 마주쳤다.", icon: "n_event" },
  { id: "merchant", name: "상인의 벗", desc: "상점을 10번 들렀다.", icon: "n_shop" },
  { id: "scrap_hoard", name: "잔해 부자", desc: "한 항해에서 잔해 300을 모았다.", icon: "r_coin" },
  { id: "tight", name: "위기일발", desc: "선체 3 이하로 살아남아 전투를 이겼다.", icon: "r_heart" },
  { id: "flawless", name: "흠집 없는 보스전", desc: "보스전에서 선체 피해 0으로 이겼다.", icon: "s_hull" },
  { id: "firefighter", name: "소방수", desc: "화재를 15번 껐다.", icon: "w_flame" },
  { id: "patcher", name: "땜장이", desc: "구획을 60칸 수리했다.", icon: "r_hammer" },
  { id: "weaponsmith", name: "무기 장인", desc: "무기 8종을 다뤄 봤다.", icon: "w_chain" },
  { id: "deep3", name: "황동 심연", desc: "3구역에 도달했다.", icon: "bg_s3" },
  { id: "veteran", name: "노련한 항해자", desc: "항해를 10번 시작했다.", icon: "r_compass" },
  { id: "champion", name: "하늘의 챔피언", desc: "항해를 5번 완주했다.", icon: "r_wing" },
  { id: "centurion", name: "백전노장", desc: "적 함선 100척을 격침했다.", icon: "e_dread" },
  { id: "dmg1000", name: "천의 피해", desc: "누적 피해 1000을 넣었다.", icon: "w_beam" },
  { id: "overkill", name: "과잉 살상", desc: "한 발로 10 피해를 넣었다.", icon: "w_beam" },
  { id: "all_ships", name: "함대 사령관", desc: "함선 4척으로 각각 완주했다.", icon: "ship_swan" },
  { id: "swarm", name: "연전연승", desc: "한 항해에서 15척을 격침했다.", icon: "n_elite" },
  { id: "one_volley", name: "일격", desc: "첫 일제사격으로 적을 격침했다.", icon: "w_chain" },
  { id: "medic", name: "의무관의 손", desc: "선원을 잃지 않고 완주했다.", icon: "c_medic" },
  { id: "explorer", name: "군도 탐험가", desc: "세 구역의 사건을 모두 겪었다.", icon: "bg_map" },
  { id: "storm3", name: "폭풍 사냥", desc: "폭풍 군주를 3번 쓰러뜨렸다.", icon: "b_stormlord" },
  { id: "hoarder", name: "유물 박물관", desc: "누적 유물 30개를 모았다.", icon: "r_lantern" },
  { id: "untouchable", name: "무피격", desc: "한 전투에서 피해를 한 번도 받지 않았다.", icon: "r_spyglass" },
  { id: "drone2", name: "격납고장", desc: "드론 2종을 운용해 봤다.", icon: "d_scout" },
  { id: "shipmod", name: "개조 공학", desc: "함선 개조를 완료했다.", icon: "r_gear" },
  { id: "relic12", name: "유물 진열장", desc: "한 항해에서 유물 12개를 모았다.", icon: "r_lantern" },
  { id: "ionizer", name: "계통 마비", desc: "적 구획을 15번 이온화했다.", icon: "w_ion" },
  { id: "salvager", name: "인양꾼", desc: "인양 갈고리로 잔해 60을 건졌다.", icon: "w_grapple" },
];

/* ---------------- 사건 ---------------- */
/* effects: scrap, hull, crewHp, crew(join), relic, weapon, repairAll, upgrade, battle, steam, damage */
SB.EVENTS = [
  {
    id: "derelict", art: "ev_derelict", title: "표류한 비공정", sector: [1, 1],
    text: "돛이 찢어진 화물선이 구름에 반쯤 잠겨 떠 있다. 선체에서 푸른 에테르가 새어 나오고, 갑판엔 아무도 없다.",
    choices: [
      { label: "잔해를 뒤진다", sub: "잔해 +26 · 선체 -2", fx: [{ t: "scrap", v: 26 }, { t: "hull", v: -2 }] },
      { label: "새는 에테르를 회수한다", sub: "증기 +4 · 잔해 +10", fx: [{ t: "steamNext", v: 4 }, { t: "scrap", v: 10 }] },
      { label: "그냥 지나친다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "merchant", art: "ev_merchant", title: "떠돌이 상인", sector: [1, 2],
    text: "비단 장막을 친 바지선이 나란히 붙는다. 수상한 미소의 상인이 무기 하나를 내밀며 값을 부른다.",
    choices: [
      { label: "무기를 산다", sub: "잔해 -42 · 무기 획득", fx: [{ t: "scrap", v: -42 }, { t: "weapon" }], req: { scrap: 42 } },
      { label: "유물을 산다", sub: "잔해 -55 · 유물 획득", fx: [{ t: "scrap", v: -55 }, { t: "relic" }], req: { scrap: 55 } },
      { label: "정보를 산다", sub: "잔해 -12 · 다음 전투 적 선체 -20%", fx: [{ t: "scrap", v: -12 }, { t: "weakNext" }], req: { scrap: 12 } },
    ],
  },
  {
    id: "storm", art: "ev_storm", title: "폭풍 전조", sector: [1, 2, 3],
    text: "앞쪽 하늘이 검게 물든다. 번개가 부유섬 사이를 잇고, 돛대가 낮게 운다.",
    choices: [
      { label: "정면 돌파", sub: "선체 -4 · 잔해 +34", fx: [{ t: "hull", v: -4 }, { t: "scrap", v: 34 }] },
      { label: "섬 뒤로 우회", sub: "잔해 -8 · 선체 +2", fx: [{ t: "scrap", v: -8 }, { t: "hull", v: 2 }], req: { scrap: 8 } },
      { label: "닻을 내리고 기다린다", sub: "선원 체력 +2", fx: [{ t: "crewHp", v: 2 }] },
    ],
  },
  {
    id: "island", art: "ev_island", title: "부유섬 상륙", sector: [1, 2],
    text: "이끼 덮인 작은 부유섬. 낡은 사다리가 늘어져 있고, 위쪽에서 종소리가 들린다.",
    choices: [
      { label: "유적을 탐사한다", sub: "유물 획득 · 선원 체력 -1", fx: [{ t: "relic" }, { t: "crewHp", v: -1 }] },
      { label: "약초를 캔다", sub: "선원 체력 +3", fx: [{ t: "crewHp", v: 3 }] },
      { label: "땔감을 모은다", sub: "잔해 +16", fx: [{ t: "scrap", v: 16 }] },
    ],
  },
  {
    id: "beast", art: "ev_beast", title: "새끼 구름고래", sector: [1, 2],
    text: "새끼 구름고래가 배 옆을 맴돈다. 등에 난 상처에서 에테르가 희미하게 빛난다.",
    choices: [
      { label: "상처를 치료한다", sub: "선원 체력 -1 · 유물 획득", fx: [{ t: "crewHp", v: -1 }, { t: "relic" }] },
      { label: "먹이를 준다", sub: "잔해 -10 · 선원 체력 +3", fx: [{ t: "scrap", v: -10 }, { t: "crewHp", v: 3 }], req: { scrap: 10 } },
      { label: "떠나보낸다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "shrine", art: "ev_shrine", title: "에테르 신전", sector: [2, 3],
    text: "공중에 뜬 제단. 청록 결정이 천천히 회전하며, 벽면에는 옛 항해자들의 이름이 새겨져 있다.",
    choices: [
      { label: "기도한다", sub: "방벽 최대 +1 · 선체 +3", fx: [{ t: "upgrade", sys: "ward" }, { t: "hull", v: 3 }] },
      { label: "봉인을 푼다", sub: "전투 · 유물 획득", fx: [{ t: "battle" }, { t: "relic" }] },
      { label: "공물을 바친다", sub: "잔해 -20 · 유물 획득", fx: [{ t: "scrap", v: -20 }, { t: "relic" }], req: { scrap: 20 } },
    ],
  },
  {
    id: "mutiny", art: "ev_mutiny", title: "선원 반란", sector: [1, 2, 3],
    text: "항해가 길어졌다. 갑판에 모인 선원들이 낮은 목소리로 몫을 이야기한다. 누군가는 칼손잡이를 만지작거린다.",
    choices: [
      { label: "몫을 올려준다", sub: "잔해 -24 · 선원 체력 +2", fx: [{ t: "scrap", v: -24 }, { t: "crewHp", v: 2 }], req: { scrap: 24 } },
      { label: "단호하게 진압한다", sub: "선원 체력 -1 · 잔해 +8", fx: [{ t: "crewHp", v: -1 }, { t: "scrap", v: 8 }] },
      { label: "항로를 바꾼다", sub: "선체 -3 · 선원 체력 +1", fx: [{ t: "hull", v: -3 }, { t: "crewHp", v: 1 }] },
    ],
  },
  {
    id: "wreck", art: "ev_wreck", title: "난파 잔해", sector: [1, 2, 3],
    text: "부서진 선체들이 구름 위에 둥둥 떠 있다. 쓸 만한 황동 판과 톱니가 눈에 띈다.",
    choices: [
      { label: "인양한다", sub: "잔해 +36 · 선체 -3", fx: [{ t: "scrap", v: 36 }, { t: "hull", v: -3 }] },
      { label: "부품으로 수리한다", sub: "모든 구획 수리 · 잔해 -8", fx: [{ t: "repairAll" }, { t: "scrap", v: -8 }] },
      { label: "통과한다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "lighthouse", art: "ev_lighthouse", title: "등대지기", sector: [2, 3],
    text: "안개 속에서 등불이 흔들린다. 부유섬 위 낡은 등대에 노인이 살고 있다. 그는 이 하늘의 항로를 전부 외우고 있다.",
    choices: [
      { label: "항로를 묻는다", sub: "다음 전투 적 방벽 -1", fx: [{ t: "weakNext" }] },
      { label: "등대를 고쳐준다", sub: "잔해 -14 · 유물 획득", fx: [{ t: "scrap", v: -14 }, { t: "relic" }], req: { scrap: 14 } },
      { label: "따뜻한 차를 나눈다", sub: "선원 체력 +2 · 선체 +2", fx: [{ t: "crewHp", v: 2 }, { t: "hull", v: 2 }] },
    ],
  },
  {
    id: "race", art: "ev_race", title: "비공정 경주", sector: [1, 2],
    text: "부유섬 사이에 깃발이 걸렸다. 젊은 조타수들이 손짓한다. 상금이 걸린 즉석 경주다.",
    choices: [
      { label: "참가한다", sub: "50% 잔해 +45 · 50% 선체 -5", fx: [{ t: "gamble" }] },
      { label: "구경만 한다", sub: "잔해 +10", fx: [{ t: "scrap", v: 10 }] },
      { label: "정비를 부탁한다", sub: "모든 구획 수리", fx: [{ t: "repairAll" }] },
    ],
  },
  {
    id: "ghost", art: "ev_ghost", title: "유령선", sector: [2, 3],
    text: "안개 너머로 반투명한 배가 지나간다. 돛에는 지워지지 않은 이름이 새겨져 있다.",
    choices: [
      { label: "승선한다", sub: "유물 획득 · 선원 체력 -2", fx: [{ t: "relic" }, { t: "crewHp", v: -2 }] },
      { label: "포문을 연다", sub: "전투 · 잔해 +30", fx: [{ t: "battle" }, { t: "scrap", v: 30 }] },
      { label: "조용히 지나간다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "pirate", art: "ev_pirate", title: "해적 협상", sector: [1, 2, 3],
    text: "검은 돛이 나란히 붙는다. 갈고리가 난간에 걸린다. 통행료를 내라는 뜻이다.",
    choices: [
      { label: "통행료를 낸다", sub: "잔해 -22", fx: [{ t: "scrap", v: -22 }], req: { scrap: 22 } },
      { label: "결투를 받는다", sub: "전투 · 잔해 +28", fx: [{ t: "battle" }, { t: "scrap", v: 28 }] },
      { label: "도주한다", sub: "선체 -3", fx: [{ t: "hull", v: -3 }] },
    ],
  },
  {
    id: "lab", art: "ev_derelict", title: "버려진 연구선", sector: [2, 3],
    text: "황동 관으로 뒤덮인 연구선. 실험대 위에 반쯤 조립된 무기가 놓여 있다.",
    choices: [
      { label: "완성해 본다", sub: "무기 획득 · 선체 -3", fx: [{ t: "weapon" }, { t: "hull", v: -3 }] },
      { label: "설계도를 챙긴다", sub: "잔해 +24", fx: [{ t: "scrap", v: 24 }] },
      { label: "불태운다", sub: "선원 체력 +1 · 잔해 +8", fx: [{ t: "crewHp", v: 1 }, { t: "scrap", v: 8 }] },
    ],
  },
  {
    id: "guild", art: "ev_merchant", title: "황동 상회", sector: [2, 3],
    text: "정장을 입은 상회원이 장부를 펼친다. 오늘은 유물 하나를 특별가로 넘긴단다.",
    choices: [
      { label: "유물을 산다", sub: "잔해 -48 · 유물 획득", fx: [{ t: "scrap", v: -48 }, { t: "relic" }], req: { scrap: 48 } },
      { label: "선원을 고용한다", sub: "잔해 -30 · 선원 합류", fx: [{ t: "scrap", v: -30 }, { t: "crew" }], req: { scrap: 30 } },
      { label: "동력을 개조한다", sub: "잔해 -40 · 반응로 +1", fx: [{ t: "scrap", v: -40 }, { t: "upgrade", sys: "reactor" }], req: { scrap: 40 } },
    ],
  },
  {
    id: "herbs", art: "ev_island", title: "약초 섬", sector: [1, 2],
    text: "바람에 흔들리는 약초밭. 향이 코를 찌른다. 선원들이 기대하는 눈으로 본다.",
    choices: [
      { label: "약초를 캔다", sub: "선원 체력 +4", fx: [{ t: "crewHp", v: 4 }] },
      { label: "씨앗을 챙긴다", sub: "선체 +4", fx: [{ t: "hull", v: 4 }] },
      { label: "지나친다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "caravan", art: "ev_caravan", title: "떠돌이 대상단", sector: [1, 2],
    text: "비공정에 매달린 나무 마차들이 줄을 잇는다. 상인들이 손을 흔들고, 아이들이 돛대에 매달린 등불을 신기하게 올려다본다.",
    choices: [
      { label: "호위를 맡는다", sub: "잔해 +30 · 선체 -2", fx: [{ t: "scrap", v: 30 }, { t: "hull", v: -2 }] },
      { label: "물물교환을 한다", sub: "잔해 -15 · 유물 획득", fx: [{ t: "scrap", v: -15 }, { t: "relic" }], req: { scrap: 15 } },
      { label: "따라가며 쉰다", sub: "선원 체력 +2", fx: [{ t: "crewHp", v: 2 }] },
    ],
  },
  {
    id: "prison", art: "ev_prison", title: "하늘 감옥", sector: [2, 3],
    text: "철창이 매달린 감옥 바지선이 안개를 가른다. 창살 너머로 누군가 조용히 손을 흔든다.",
    choices: [
      { label: "죄수를 구한다", sub: "선원 합류 · 선체 -3", fx: [{ t: "crew" }, { t: "hull", v: -3 }] },
      { label: "현상금을 받는다", sub: "잔해 +34", fx: [{ t: "scrap", v: 34 }] },
      { label: "모른 척 지나간다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "ruins", art: "ev_ruins", title: "고대 유적", sector: [2, 3],
    text: "이끼에 덮인 석문이 천천히 회전한다. 문 너머로 청록빛이 새어 나오고, 공기가 무겁다.",
    choices: [
      { label: "문을 통과한다", sub: "유물 획득 · 선체 -2", fx: [{ t: "relic" }, { t: "hull", v: -2 }] },
      { label: "구조를 연구한다", sub: "계통 최대 +1", fx: [{ t: "upgrade", sys: "ward" }] },
      { label: "바깥에서 쉰다", sub: "선원 체력 +2 · 선체 +2", fx: [{ t: "crewHp", v: 2 }, { t: "hull", v: 2 }] },
    ],
  },
  {
    id: "kraken", art: "ev_kraken", title: "하늘 크라켄", sector: [2, 3],
    text: "구름이 부풀어 오르고, 거대한 촉수가 배 아래를 감싼다. 촉수 사이로 축축한 빛이 번뜩인다.",
    choices: [
      { label: "촉수를 공격한다", sub: "정예 전투 · 잔해 +40", fx: [{ t: "battle", elite: true }, { t: "scrap", v: 40 }] },
      { label: "먹이를 던진다", sub: "잔해 -20 · 무사히 통과", fx: [{ t: "scrap", v: -20 }], req: { scrap: 20 } },
      { label: "전속력으로 도주", sub: "선체 -3", fx: [{ t: "hull", v: -3 }] },
    ],
  },
  {
    id: "festival", art: "ev_festival", title: "부유섬 축제", sector: [1, 2],
    text: "밤하늘에 등불이 떠 있다. 섬마다 음악이 흐르고, 취한 조타수들이 배를 흔들며 노래한다.",
    choices: [
      { label: "축제에 끼어든다", sub: "잔해 +18 · 선원 체력 +2", fx: [{ t: "scrap", v: 18 }, { t: "crewHp", v: 2 }] },
      { label: "유물 경매에 참여한다", sub: "잔해 -45 · 유물 획득", fx: [{ t: "scrap", v: -45 }, { t: "relic" }], req: { scrap: 45 } },
      { label: "구경만 한다", sub: "잔해 +8", fx: [{ t: "scrap", v: 8 }] },
    ],
  },
  {
    id: "smuggler", art: "ev_smuggler", title: "밀수선", sector: [2, 3],
    text: "전등을 끈 배가 나란히 붙는다. 어두운 선창에서 밀봉된 상자가 빛을 반사한다.",
    choices: [
      { label: "밀수품을 산다", sub: "잔해 -35 · 무기 획득", fx: [{ t: "scrap", v: -35 }, { t: "weapon" }], req: { scrap: 35 } },
      { label: "당국에 신고한다", sub: "잔해 +26", fx: [{ t: "scrap", v: 26 }] },
      { label: "동행을 제안한다", sub: "선체 +3", fx: [{ t: "hull", v: 3 }] },
    ],
  },
  {
    id: "veteran", art: "ev_caravan", title: "은퇴한 항해사", sector: [2, 3],
    text: "작은 섬의 정자에 늙은 항해사가 앉아 있다. 벽에는 지워진 항로도들이 빼곡하다.",
    choices: [
      { label: "항로를 묻는다", sub: "조타실 최대 +1", fx: [{ t: "upgrade", sys: "helm" }] },
      { label: "술을 나눈다", sub: "선원 체력 +3", fx: [{ t: "crewHp", v: 3 }] },
      { label: "장비를 산다", sub: "잔해 -30 · 유물 획득", fx: [{ t: "scrap", v: -30 }, { t: "relic" }], req: { scrap: 30 } },
    ],
  },
  {
    id: "etherstorm", art: "ev_storm", title: "에테르 폭풍", sector: [2, 3],
    text: "청록빛 번개가 구름 사이를 기어다닌다. 돛대의 에테르가 노랗게 타오르며 노래하듯 울린다.",
    choices: [
      { label: "폭풍을 관측한다", sub: "잔해 +22 · 증기 +3", fx: [{ t: "scrap", v: 22 }, { t: "steamNext", v: 3 }] },
      { label: "뚫고 지나간다", sub: "선체 -4 · 반응로 +1", fx: [{ t: "hull", v: -4 }, { t: "upgrade", sys: "reactor" }] },
      { label: "돛을 접고 기다린다", sub: "모든 구획 수리", fx: [{ t: "repairAll" }] },
    ],
  },
  {
    id: "sky_post", art: "ev_post", title: "하늘 우체국", sector: [1, 2],
    text: "구름에 매달린 우체국 바지선이 삐걱인다. 우체부가 봉투 더미를 안고 손을 흔든다. 오늘은 배달이 밀렸단다.",
    choices: [
      { label: "우편물을 대신 배달한다", sub: "잔해 +26 · 선체 -2", fx: [{ t: "scrap", v: 26 }, { t: "hull", v: -2 }] },
      { label: "봉인된 소포를 연다", sub: "유물 획득 · 선체 -2", fx: [{ t: "relic" }, { t: "hull", v: -2 }] },
      { label: "주소를 확인해 준다", sub: "잔해 +12 · 증기 +2", fx: [{ t: "scrap", v: 12 }, { t: "steamNext", v: 2 }] },
    ],
  },
  {
    id: "cloud_ranch", art: "ev_island", title: "구름 목장", sector: [1, 2],
    text: "부유섬 위에 털복숭이 구름양들이 몰려 있다. 목동이 풀피리를 불고, 양들이 구름을 뜯어 먹는다.",
    choices: [
      { label: "양털을 산다", sub: "잔해 -14 · 선체 +4", fx: [{ t: "scrap", v: -14 }, { t: "hull", v: 4 }], req: { scrap: 14 } },
      { label: "목동과 이야기를 나눈다", sub: "선원 체력 +2", fx: [{ t: "crewHp", v: 2 }] },
      { label: "양고기 선물을 받는다", sub: "선원 체력 +3 · 잔해 +6", fx: [{ t: "crewHp", v: 3 }, { t: "scrap", v: 6 }] },
    ],
  },
  {
    id: "dockside", art: "ev_wreck", title: "폐선 조선소", sector: [2, 3],
    text: "부서진 배들이 사슬로 묶여 떠 있다. 그 아래 작업대에서는 아직 불꽃이 튄다. 수리공들이 값을 부른다.",
    choices: [
      { label: "수리를 맡긴다", sub: "잔해 -22 · 모든 구획 수리", fx: [{ t: "scrap", v: -22 }, { t: "repairAll" }], req: { scrap: 22 } },
      { label: "포대를 개조한다", sub: "잔해 -34 · 포대 최대 +1", fx: [{ t: "scrap", v: -34 }, { t: "upgrade", sys: "gun" }], req: { scrap: 34 } },
      { label: "고철을 인양한다", sub: "잔해 +28 · 선체 -3", fx: [{ t: "scrap", v: 28 }, { t: "hull", v: -3 }] },
    ],
  },
  {
    id: "checkpoint", art: "ev_lighthouse", title: "에테르 검문소", sector: [2, 3],
    text: "황동 깃발을 단 검문정이 항로를 막는다. 관리는 장부를 펼치고 화물 목록을 요구한다.",
    choices: [
      { label: "세관에 신고한다", sub: "잔해 -20", fx: [{ t: "scrap", v: -20 }], req: { scrap: 20 } },
      { label: "뇌물을 건넨다", sub: "잔해 -34 · 유물 획득", fx: [{ t: "scrap", v: -34 }, { t: "relic" }], req: { scrap: 34 } },
      { label: "검문을 뚫고 달린다", sub: "선체 -4 · 잔해 +10", fx: [{ t: "hull", v: -4 }, { t: "scrap", v: 10 }] },
    ],
  },
  {
    id: "hawkhunt", art: "ev_beast", title: "천둥 매 사냥", sector: [2, 3],
    text: "번개를 털에 담은 천둥 매 한 쌍이 배 위를 선회한다. 둥지에는 청록빛 알이 반짝인다.",
    choices: [
      { label: "둥지를 습격한다", sub: "정예 전투 · 잔해 +30", fx: [{ t: "battle", elite: true }, { t: "scrap", v: 30 }] },
      { label: "먹이를 던져 보낸다", sub: "잔해 -12 · 선원 체력 +2", fx: [{ t: "scrap", v: -12 }, { t: "crewHp", v: 2 }], req: { scrap: 12 } },
      { label: "돛을 낮추고 숨는다", sub: "선체 -2", fx: [{ t: "hull", v: -2 }] },
    ],
  },
  {
    id: "clocktower", art: "ev_clocktower", title: "부유섬 시계탑", sector: [2, 3],
    text: "구름 위에 선 채로 돌아가는 거대한 시계탑. 초침 소리가 하늘을 울린다. 태엽이 반쯤 풀려 있다.",
    choices: [
      { label: "태엽을 감는다", sub: "반응로 +1 · 선체 -3", fx: [{ t: "upgrade", sys: "reactor" }, { t: "hull", v: -3 }] },
      { label: "청동 부품을 챙긴다", sub: "잔해 +28", fx: [{ t: "scrap", v: 28 }] },
      { label: "종소리를 듣는다", sub: "선원 체력 +2 · 선체 +2", fx: [{ t: "crewHp", v: 2 }, { t: "hull", v: 2 }] },
    ],
  },
  {
    id: "gunner_for_hire", art: "ev_merchant", title: "은퇴한 포수", sector: [1, 2, 3],
    text: "정비소 처마 밑, 한쪽 눈을 감은 노포수가 의자를 흔든다. 손가락은 아직 방아쇠를 그린다.",
    choices: [
      { label: "고용한다", sub: "잔해 -28 · 선원 합류", fx: [{ t: "scrap", v: -28 }, { t: "crew" }], req: { scrap: 28 } },
      { label: "조준을 배운다", sub: "포대 최대 +1", fx: [{ t: "upgrade", sys: "gun" }] },
      { label: "술을 한 잔 나눈다", sub: "선원 체력 +2", fx: [{ t: "crewHp", v: 2 }] },
    ],
  },
  {
    id: "mirrorlake", art: "ev_shrine", title: "거울 호수", sector: [2, 3],
    text: "부유섬 한가운데, 하늘을 그대로 담은 호수가 흔들린다. 수면 아래로 우리 배가 거꾸로 떠 있다.",
    choices: [
      { label: "비친 배를 들여다본다", sub: "유물 획득 · 선체 -2", fx: [{ t: "relic" }, { t: "hull", v: -2 }] },
      { label: "물을 떠 온다", sub: "선원 체력 +3", fx: [{ t: "crewHp", v: 3 }] },
      { label: "동전을 던진다", sub: "잔해 -10 · 다음 전투 적 방벽 -1", fx: [{ t: "scrap", v: -10 }, { t: "weakNext" }], req: { scrap: 10 } },
    ],
  },
  {
    id: "vortex", art: "ev_storm", title: "천둥 소용돌이", sector: [2, 3],
    text: "구름이 소용돌이친다. 중심에 철갑선의 윤곽이 보인다. 그 배는 이곳을 지키는 자다.",
    choices: [
      { label: "싸운다", sub: "정예 전투 · 유물 획득", fx: [{ t: "battle", elite: true }, { t: "relic" }] },
      { label: "소용돌이를 탄다", sub: "선체 -5 · 잔해 +40", fx: [{ t: "hull", v: -5 }, { t: "scrap", v: 40 }] },
      { label: "돌아간다", sub: "아무 일도 없다", fx: [] },
    ],
  },
  {
    id: "sky_kraken", art: "ev_kraken", title: "구름 밑의 그림자", sector: [2, 3],
    text: "구름 바다가 부풀어 오르고, 청록빛 눈이 둘 떠오른다. 촉수가 부유섬을 감아 내린다. 키를 돌릴 시간은 한 박자.",
    choices: [
      { label: "일제사격으로 쫓아낸다", sub: "전투 · 잔해 보상", fx: [{ t: "battle" }] },
      { label: "미끼를 던져 보낸다", sub: "잔해 -20 · 다음 전투 적 선체 -20%", fx: [{ t: "scrap", v: -20 }, { t: "weakNext" }], req: { scrap: 20 } },
      { label: "숨을 죽이고 지나간다", sub: "선원 체력 -1", fx: [{ t: "crewHp", v: -1 }] },
    ],
  },
  {
    id: "sky_forge", art: "ev_forge", title: "부유 대장간", sector: [1, 2, 3],
    text: "모루 소리가 구름을 타고 온다. 작은 섬 하나가 통째로 대장간이다. 검댕이 묻은 장인이 값을 부른다.",
    choices: [
      { label: "포대를 두드린다", sub: "잔해 -44 · 포대 최대 +1", fx: [{ t: "scrap", v: -44 }, { t: "upgrade", sys: "gun" }], req: { scrap: 44 } },
      { label: "방벽 틀을 주문한다", sub: "잔해 -40 · 방벽 최대 +1", fx: [{ t: "scrap", v: -40 }, { t: "upgrade", sys: "ward" }], req: { scrap: 40 } },
      { label: "고철을 판다", sub: "잔해 +24", fx: [{ t: "scrap", v: 24 }] },
    ],
  },
  {
    id: "sky_beacon", art: "ev_beacon", title: "꺼져 가는 등대", sector: [1, 2, 3],
    text: "무너진 섬 꼭대기에서 늙은 등대지기가 심지를 갈고 있다. 밤이 오면 이 불빛을 보고 배들이 길을 찾는다고 한다.",
    choices: [
      { label: "기름을 나눠 준다", sub: "잔해 -12 · 선체 +5 · 다음 전투 증기 +3", fx: [{ t: "scrap", v: -12 }, { t: "hull", v: 5 }, { t: "steamNext", v: 3 }], req: { scrap: 12 } },
      { label: "지도를 받는다", sub: "다음 전투 적이 약해진다", fx: [{ t: "weakNext" }] },
      { label: "그냥 지나친다", sub: "아무 일도 없다", fx: [] },
    ],
  },
];

/* ---------------- 구역 ---------------- */
SB.SECTORS = [
  { id: 1, name: "서풍 군도", bg: "bg_s1", sub: "따뜻한 바람과 부유섬의 사슬", enemies: ["e_patrol", "e_skiff", "e_kite", "e_gull", "e_ram"], elites: ["e_corsair"], boss: "b_corsairking" },
  { id: 2, name: "천둥 협곡", bg: "bg_s2", sub: "번개가 섬과 섬을 잇는 곳", enemies: ["e_stormship", "e_jelly", "e_wasp", "e_manta", "e_whale", "e_patrol2", "e_gull2", "e_squall"], elites: ["e_zeppelin"], boss: "b_tempest" },
  { id: 3, name: "황동 심연", bg: "bg_s3", sub: "고대 기계가 잠든 붉은 구름", enemies: ["e_automaton", "e_dread", "e_skiff2", "e_manta", "e_stormship", "e_warden"], elites: ["e_zeppelin", "e_leviathan"], boss: "b_stormlord" },
];

SB.NODE_INFO = {
  battle: { icon: "n_battle", name: "교전", color: "#c96a4a" },
  elite: { icon: "n_elite", name: "정예", color: "#b48ae0" },
  event: { icon: "n_event", name: "사건", color: "#79b6c9" },
  shop: { icon: "n_shop", name: "상점", color: "#e8b34a" },
  repair: { icon: "n_repair", name: "정비소", color: "#6fae7a" },
  boss: { icon: "n_boss", name: "보스", color: "#e05a5a" },
};

SB.DAILY_MODS = [
  { id: "hp", name: "두꺼운 장갑", desc: "적 선체 +15%", apply: (r) => { r.enemyHpBonus = 0.15; } },
  { id: "evade", name: "안개", desc: "적 회피 +8%", apply: (r) => { r.enemyEvadeBonus = 8; } },
  { id: "hull", name: "낡은 선체", desc: "시작 선체 -5", apply: (r) => { r.hullMax -= 5; r.hull -= 5; } },
  { id: "rich", name: "풍요", desc: "시작 잔해 +30", apply: (r) => { r.scrap += 30; } },
  { id: "sale", name: "축제 시장", desc: "상점 20% 할인", apply: (r) => { r.discountBonus = 0.2; } },
  { id: "slow", name: "무거운 화약", desc: "모든 무기 충전 +1", apply: (r) => { r.chargePenalty = 1; } },
  { id: "fire", name: "마른 바람", desc: "화재 피해 +1", apply: (r) => { r.fireBonus = 1; } },
  { id: "elite", name: "긴장", desc: "정예 1개 추가", apply: (r) => { r.extraElite = 1; } },
  { id: "relic", name: "행운", desc: "유물 1개를 들고 출항", apply: (r) => { const p = SB.rollRelicChoices(r, 1); if (p[0]) SB.addRelic(r, p[0].id); } },
  { id: "reactor", name: "과열 노심", desc: "반응로 +1 · 선체 -6", apply: (r) => { r.reactor += 1; r.hullMax -= 6; r.hull -= 6; } },
  { id: "greed", name: "탐욕", desc: "잔해 획득 +25% · 적 선체 +10%", apply: (r) => { r.scrapBonus = 0.25; r.enemyHpBonus = 0.1; } },
  { id: "quiet", name: "고요", desc: "적 피해 -1 · 잔해 -15", apply: (r) => { r.enemyDmgMod = -1; r.scrap = Math.max(0, r.scrap - 15); } },
];

SB.TIPS = [
  "동력은 반응로에서 나옵니다. 조타·방벽·포대·보일러·정비실에 나눠 배분하세요.",
  "적의 예고를 보고 표적 구획을 비우거나 선원을 옮기면 피해를 줄일 수 있습니다.",
  "포대 동력이 부족하면 무기를 모두 장전할 수 없습니다. 무엇을 켤지 고르세요.",
  "방벽은 사격 1발을 통째로 막습니다. 여러 발을 쏘는 무기가 방벽에 강합니다.",
  "구획이 파손되면 그 계통 출력이 줄어듭니다. 선원을 보내 수리하세요.",
  "화재와 파공은 선원이 있는 구획에서만 진압·봉합됩니다.",
  "전투가 끝나도 구획 손상은 남습니다. 정비소나 응급 수리로 고치세요.",
  "증기는 보일러 동력으로 쌓입니다. 과열 장전·비상 회피·응급 방벽에 쓰세요.",
];
