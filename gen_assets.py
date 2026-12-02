"""스카이 브레이커 — 16비트 캐주얼 픽셀 아트 생성 (크로마키 #00FF00)."""
import subprocess, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROOT, "assets_raw")
os.makedirs(RAW, exist_ok=True)

PIX = ("16-bit casual pixel art, crisp chunky pixels, thick dark brown outline, limited warm palette of "
       "brass gold, copper, aged wood and deep teal, SNES-era sprite style, no anti-aliasing, no text, "
       "no letters, no watermark, no drop shadow")
CHROMA = ", isolated on pure flat chroma key green background (#00FF00), centered, full object visible"

G = {}

G["ships"] = [
 ("ship_amberstone",
  "side view of a balanced mid-size wooden flying airship, sturdy copper-banded hull, two cream canvas sails, "
  "big side propeller, glowing cyan ether steam engine in a glass lantern housing, small cabin with warm lanterns, "
  "facing right, " + PIX + CHROMA),
 ("ship_gull",
  "side view of a fast sleek flying patrol sloop, narrow light wooden hull, one tall triangular sail, twin tail propellers, "
  "brass exhaust pipes venting white steam, glowing blue ether rudder fin, facing right, " + PIX + CHROMA),
 ("ship_ironside",
  "side view of a heavy armored flying freighter, broad iron-plated hull with rivets, double smokestacks, "
  "huge paddle wheel on the side, brass cannons along the deck, facing right, " + PIX + CHROMA),
 ("ship_swan",
  "side view of an elegant white and gold flying galleon with a swan figurehead, translucent glowing ether sails, "
  "brass filigree railings, long graceful hull, facing right, " + PIX + CHROMA),
]

G["crew"] = [
 ("c_engineer",
  "full body crew sprite, young female airship engineer in an oil-stained leather apron and brass goggles on her forehead, "
  "red-brown hair in a bun, holding a large wrench, chunky boots, facing three-quarter right, " + PIX + CHROMA),
 ("c_gunner",
  "full body crew sprite, stocky male gunner with a red bandana, heavy leather coat, carrying a brass cannon shell, "
  "soot on his cheeks, big grin, facing three-quarter right, " + PIX + CHROMA),
 ("c_helm",
  "full body crew sprite, confident female helmsman in a navy captain coat and tricorn hat, dark braid, wind-blown teal scarf, "
  "hands on a small brass ship wheel, facing three-quarter right, " + PIX + CHROMA),
 ("c_medic",
  "full body crew sprite, gentle older male ship medic in a cream coat with a red cross armband, round spectacles, "
  "holding a glowing green ether vial, gray beard, facing three-quarter right, " + PIX + CHROMA),
 ("c_marine",
  "full body crew sprite, armored boarding marine with a riveted brass breastplate, one big rounded shoulder pad, "
  "short mohawk, holding a boarding axe and a small round shield, facing three-quarter right, " + PIX + CHROMA),
 ("c_lookout",
  "full body crew sprite, young lookout boy in a striped shirt and goggles, perched posture, holding a brass spyglass, "
  "messy blond hair, facing three-quarter right, " + PIX + CHROMA),
]

G["enemies"] = [
 ("e_patrol",
  "hostile side view flying brass patrol gunboat, small armored ship with two front cannons, copper plating, "
  "black pennant flag, facing right, " + PIX + CHROMA),
 ("e_skiff",
  "hostile side view pirate sky skiff, patched canvas sail, ragged black flag, rusty hooks and a single swivel gun, "
  "facing right, " + PIX + CHROMA),
 ("e_kite",
  "sky beast sprite, a huge paper and bamboo wind kite with two glowing yellow eyes and long trailing ribbon tail, "
  "crackling with little lightning sparks, floating, facing right, " + PIX + CHROMA),
 ("e_gull",
  "sky beast sprite, giant storm gull with iron beak and metal feather plates, glowing yellow eyes, wings spread wide, "
  "facing right, " + PIX + CHROMA),
 ("e_jelly",
  "sky beast sprite, giant floating electric jellyfish with translucent teal bell, bright glowing veins and crackling tendrils, "
  "facing right, " + PIX + CHROMA),
 ("e_ram",
  "hostile side view iron ram ship, wedge shaped armored flying vessel with a giant pointed steel prow and heavy rivets, "
  "small furnace vent glowing orange, facing right, " + PIX + CHROMA),
 ("e_stormship",
  "hostile side view storm frigate, dark blue flying warship with lightning rod masts, crackling brass coils, torn sails, "
  "facing right, " + PIX + CHROMA),
 ("e_whale",
  "sky beast sprite, colossal cloud whale with mossy floating island growth on its back, tiny glowing eyes, "
  "long drifting fins, facing right, " + PIX + CHROMA),
 ("e_manta",
  "sky beast sprite, brass winged manta ray glider with riveted metal skin and glowing blue vents, "
  "long whip tail, facing right, " + PIX + CHROMA),
 ("e_wasp",
  "sky beast sprite, giant steam wasp with a brass stinger cannon, glass transparent wings, copper striped body, "
  "facing right, " + PIX + CHROMA),
 ("e_automaton",
  "hostile side view brass automaton warship, clockwork flying machine with exposed golden gears, "
  "one big glowing red eye lens on the bow, facing right, " + PIX + CHROMA),
 ("e_dread",
  "hostile side view abyss dreadnought, massive dark iron flying battleship with red glowing furnace vents and many gun ports, "
  "facing right, " + PIX + CHROMA),
]

G["elite"] = [
 ("e_zeppelin",
  "hostile side view elite zeppelin warship, huge canvas envelope with brass ribs, heavy gondola bristling with cannons, "
  "facing right, " + PIX + CHROMA),
 ("e_corsair",
  "hostile side view elite pirate flagship, black and gold flying galleon with a skull figurehead and rows of cannons, "
  "tattered black sails, facing right, " + PIX + CHROMA),
]

G["bosses"] = [
 ("b_corsairking",
  "boss sprite, colossal pirate sky galleon, black sails with big gold skull emblem, dozens of brass cannons, "
  "chained sky anchors hanging, gold trim, imposing front three-quarter view, " + PIX + CHROMA),
 ("b_tempest",
  "boss sprite, storm knight warship, towering flying iron fortress shaped like a knight helmet with a glowing visor slit, "
  "lightning cannons on both sides, shredded banners, imposing front view, " + PIX + CHROMA),
 ("b_leviathan",
  "boss sprite, colossal brass leviathan sky serpent coiled around a chunk of ruined floating island, "
  "glowing furnace mouth, riveted metal scales, imposing front view, " + PIX + CHROMA),
 ("b_stormlord",
  "boss sprite, the Storm Lord, gigantic crowned storm airship with a swirling hurricane core in its belly, "
  "black iron and brass, a lightning bolt crown, towering and imposing front view, " + PIX + CHROMA),
]

G["systems"] = [
 ("s_helm", "pixel icon of a brass ship wheel with dark wooden spokes, front view, " + PIX + CHROMA),
 ("s_ward", "pixel icon of a glowing cyan ether crystal shield emitter on a brass ring mount, " + PIX + CHROMA),
 ("s_gun", "pixel icon of a brass cannon barrel with a powder charge and small cannonball, side view, " + PIX + CHROMA),
 ("s_boiler", "pixel icon of a copper steam boiler with round pressure gauge and red valve wheel, " + PIX + CHROMA),
 ("s_workshop", "pixel icon of a repair workshop emblem, crossed wrench and hammer over a brass gear, " + PIX + CHROMA),
 ("s_hull", "pixel icon of a wooden ship hull plank section with brass rivets and a metal patch, " + PIX + CHROMA),
]

G["weapons"] = [
 ("w_mortar", "pixel icon of a short fat brass mortar cannon aimed up-right, wide muzzle, " + PIX + CHROMA),
 ("w_cannon", "pixel icon of a long brass ship cannon with wooden carriage, aiming right, " + PIX + CHROMA),
 ("w_beam", "pixel icon of an ether beam emitter with a glowing cyan lens and brass coils, " + PIX + CHROMA),
 ("w_flame", "pixel icon of a brass flame nozzle with a small orange flame, copper tank, " + PIX + CHROMA),
 ("w_torpedo", "pixel icon of a brass torpedo with a small propeller and tail fins, " + PIX + CHROMA),
 ("w_chain", "pixel icon of a triple barrel rapid chain cannon, brass and iron, " + PIX + CHROMA),
 ("w_harpoon", "pixel icon of a harpoon launcher with a coiled rope and barbed spear, " + PIX + CHROMA),
 ("w_bolt", "pixel icon of a tesla lightning coil weapon with crackling blue arcs, brass rings, " + PIX + CHROMA),
 ("w_swivel", "pixel icon of a small swivel deck gun on a pivot mount, brass, " + PIX + CHROMA),
 ("w_bomb", "pixel icon of a round clockwork bomb with a lit fuse and brass gears, " + PIX + CHROMA),
]

G["relics"] = [
 ("r_compass", "pixel icon of a brass compass with a glowing cyan needle, " + PIX + CHROMA),
 ("r_gear", "pixel icon of a golden clockwork gear with a faint ether glow, " + PIX + CHROMA),
 ("r_crystal", "pixel icon of a cyan ether crystal shard on a small brass stand, " + PIX + CHROMA),
 ("r_bell", "pixel icon of a small brass ship bell with a rope pull, " + PIX + CHROMA),
 ("r_lantern", "pixel icon of a hanging brass lantern with a warm flame, " + PIX + CHROMA),
 ("r_anchor", "pixel icon of a small brass anchor charm with a rope loop, " + PIX + CHROMA),
 ("r_feather", "pixel icon of a white gull feather with a brass clasp, " + PIX + CHROMA),
 ("r_hourglass", "pixel icon of a brass hourglass with glowing sand, " + PIX + CHROMA),
 ("r_bottle", "pixel icon of a glass bottle holding a tiny thunderstorm cloud, cork stopper, " + PIX + CHROMA),
 ("r_mask", "pixel icon of a brass theater mask with a glowing eye slit, " + PIX + CHROMA),
 ("r_coin", "pixel icon of a gold coin engraved with a tiny airship, " + PIX + CHROMA),
 ("r_wing", "pixel icon of a mechanical brass wing with feather plates, " + PIX + CHROMA),
 ("r_spyglass", "pixel icon of a brass telescope spyglass with a blue lens glint, " + PIX + CHROMA),
 ("r_heart", "pixel icon of a brass mechanical heart with a glowing orange core, " + PIX + CHROMA),
 ("r_hammer", "pixel icon of a small brass smith hammer crossed with a chisel, " + PIX + CHROMA),
 ("r_rope", "pixel icon of a coiled hemp rope with a brass ring, " + PIX + CHROMA),
]

G["nodes"] = [
 ("n_battle", "pixel icon of crossed brass cannons over a small cloud, " + PIX + CHROMA),
 ("n_elite", "pixel icon of a horned skull wearing a brass helmet, " + PIX + CHROMA),
 ("n_event", "pixel icon of an open treasure map scroll with a red cross mark, " + PIX + CHROMA),
 ("n_shop", "pixel icon of a merchant coin purse with brass scales, " + PIX + CHROMA),
 ("n_repair", "pixel icon of a wrench crossed with a hammer over a brass gear, " + PIX + CHROMA),
 ("n_boss", "pixel icon of a crowned skull with brass trim, " + PIX + CHROMA),
 ("ui_emblem", "pixel art emblem, a winged brass compass rose with a cyan lightning bolt in the middle, " + PIX + CHROMA),
]

EV = ("wide pixel art scene, 16-bit casual pixel indie illustration, crisp chunky pixels, thick shapes, "
      "warm brass gold copper wood and deep teal palette, soft dithered sky, no text, no letters, no watermark")

G["events"] = [
 ("ev_derelict", "a derelict wooden airship drifting in evening clouds, torn sails, cyan ether leaking from a cracked engine, " + EV),
 ("ev_merchant", "a floating merchant barge loaded with crates and lanterns, a hooded trader waving from the deck, " + EV),
 ("ev_storm", "a dark storm front approaching a small airship, lightning arcing between floating islands, " + EV),
 ("ev_island", "a small floating island with mossy ruins and a rope ladder hanging down, warm sunset light, " + EV),
 ("ev_beast", "a baby cloud whale nuzzling the side of a wooden airship, curious glowing eyes, " + EV),
 ("ev_shrine", "an ancient ether shrine on a floating rock, glowing cyan crystal and brass pillars, " + EV),
 ("ev_mutiny", "a tense crew gathering on an airship deck at night, lantern light, angry silhouettes, " + EV),
 ("ev_wreck", "a wreckage field of broken airships in the clouds, salvage crates and floating debris, " + EV),
 ("ev_lighthouse", "a tall lighthouse tower on a floating island beaming warm light through thick fog, " + EV),
 ("ev_race", "three small airships racing between floating islands, colorful banners and dust trails, " + EV),
 ("ev_ghost", "a ghostly translucent airship glowing pale blue in the fog, faint lantern lights, " + EV),
 ("ev_pirate", "a black-sailed pirate airship pulling alongside a wooden trader, grappling hooks in the air, " + EV),
]

SCENES = [
 ("bg_title",
  "wide pixel art key art, 16-bit casual pixel indie: a brave wooden airship with brass fittings and cream sail "
  "cutting through a sunrise sky above a chain of floating islands, a towering storm front far ahead, "
  "small crew silhouettes on deck, distant brass fleets, dramatic composition with darker space at the top for a logo, "
  + PIX + ", no text, no letters"),
 ("bg_map",
  "wide pixel art background, 16-bit: vast sky archipelago seen from above, chains of small floating islands, "
  "wispy clouds, distant airships as tiny specks, warm afternoon light, muted and calm so UI can sit on top, "
  + PIX + ", no text, no letters"),
 ("bg_s1",
  "wide pixel art battle background, 16-bit: sunny floating island archipelago with waterfalls falling into clouds, "
  "green mossy rocks, brass waypoint beacons, warm golden afternoon sky, empty middle area for ships, "
  + PIX + ", no text, no characters"),
 ("bg_s2",
  "wide pixel art battle background, 16-bit: thunder gorge, towering storm clouds and lightning between jagged floating cliffs, "
  "dark teal and violet palette, rain streaks, empty middle area for ships, " + PIX + ", no text, no characters"),
 ("bg_s3",
  "wide pixel art battle background, 16-bit: brass abyss, colossal ancient brass machinery and gears floating in dark red clouds, "
  "glowing furnace light from below, ominous, empty middle area for ships, " + PIX + ", no text, no characters"),
 ("bg_boss",
  "wide pixel art battle background, 16-bit: the eye of a hurricane, a vast swirling storm vortex with a calm dark center, "
  "lightning ring, floating debris, purple and gold palette, empty middle area, " + PIX + ", no text, no characters"),
 ("bg_ending",
  "wide pixel art scene, 16-bit: dawn breaking over a free open sky, floating islands drifting peacefully, "
  "a small airship sailing toward the sun, warm gold and teal gradient, hopeful mood, " + PIX + ", no text, no letters"),
 ("bg_shop",
  "wide pixel art scene, 16-bit: a cozy floating trading post on a small island, brass lanterns, crates, "
  "a wooden shopfront with an awning, rope bridges, warm evening light, " + PIX + ", no text, no letters"),
]

GROUPS = dict(G)
GROUPS["scenes"] = SCENES

if __name__ == "__main__":
    only = sys.argv[1:]
    jobs = []
    if only:
        for g in only:
            jobs += GROUPS.get(g, [(g, None)])
    else:
        for g, lst in GROUPS.items():
            jobs += lst
    for name, prompt in jobs:
        if prompt is None:
            print("NOGROUP", name); continue
        out = os.path.join(RAW, name + ".png")
        if os.path.exists(out) and os.path.getsize(out) > 20000:
            print("skip", name, flush=True)
            continue
        print("gen", name, flush=True)
        r = subprocess.run(["images", prompt, "--out", out], capture_output=True, text=True)
        print(name, r.returncode, (r.stdout or "")[-160:], (r.stderr or "")[-160:], flush=True)
    print("DONE", flush=True)
