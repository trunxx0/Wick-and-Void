/* Wick & Void: rules engine. No DOM here, so it also runs under Node for playtesting. */
(function (root) {
'use strict';

/* ---------- data ---------- */
const U = {
  skiff:    {n:'Torch',    pl:'Torches',    cost:.5, hit:10, dice:1, move:0, berth:0, cargo:1, t:'Cheap cover, two for 1 Forge. Needs a berth, or a Yard to dock at, where it takes up fleet limit.'},
  cutter:   {n:'Snuffer',   pl:'Snuffers',   cost:1,  hit:9, dice:1, move:2, berth:0, t:'Fires 2 dice at enemy Torches before a battle, hitting on 8+.'},
  lancer:   {n:'Taper',   pl:'Tapers',   cost:2,  hit:7, dice:1, move:2, berth:0, t:'Quick, solid all-rounder.'},
  hauler:   {n:'Tender',   pl:'Tenders',   cost:3,  hit:9, dice:1, move:1, berth:4, t:'Carries four Torches or Keepers.'},
  bastion:  {n:'Furnace',  pl:'Furnaces',  cost:4,  hit:5, dice:1, move:1, berth:1, armour:1, t:'Takes a hit and keeps fighting. Shells worlds before a landing.'},
  flag:     {n:'Flagship', pl:'Flagships', cost:8,  hit:5, dice:2, move:1, berth:3, armour:1, t:'One at a time. Rolls 2 dice and takes a hit.'},
  cathedral:{n:'Corona',pl:'Coronas',cost:9,  hit:4, dice:3, move:2, berth:6, armour:1, t:'Three dice, and takes a hit. Needs Corona Plans.'},
  warden:   {n:'Keeper',   pl:'Keepers',   cost:.5, hit:8, dice:1, move:0, berth:0, cargo:1, t:'Takes and holds worlds. Two for 1 Forge.'}
};
const SHIPS = ['cutter','lancer','hauler','bastion','flag','cathedral'];
const SPACE = ['skiff',...SHIPS];
const LOSS = ['skiff','cutter','lancer','hauler','bastion','flag','cathedral'];

const FACTIONS = {
  tallow:  {n:'Tallow Court',      c:'#ee942c', home:'Candlewick',  flag:{n:'Paid in Full',t:'When its side wins a space battle, take 2 scrip from the loser.'}, t:'Clerks who bill the stars by the hour.', ab:[['Compound Interest','Gain 2 extra scrip every dawn.'],['Buy Out','Once a round, buy an unclaimed world in or beside a system where you are present. Pay scrip equal to its Forge and Voice, plus 2 for each defender. They work for you now.']], tech:['guild','slips'], start:{hauler:2,lancer:1,skiff:4,warden:5}},
  ossuary: {n:'Ossuary Fleet',     c:'#f0e4ce', home:'The Reliquary',flag:{n:'Next of Kin',t:'Rolls 1 more die for each ship you’ve lost in the battle, Torches aside.'}, t:'Every hull is crewed by its ancestors.', ab:[['Prize Money','When you win a space battle, gain 3 scrip, and 1 more for each ship you destroyed, Torches aside.'],['The Dead Serve','When you win a space battle, the biggest ship you destroyed, up to a Furnace, joins your fleet if there’s room.']], tech:['salvo','rigging'], start:{hauler:2,bastion:1,skiff:4,warden:8}},
  murmur:  {n:'The Murmuration',   c:'#7cc0f7', home:'Roost',        flag:{n:'The Whole Idea',t:'1 free Torch joins it each dawn, if there’s room.'}, t:'One mind, nine million wings.', ab:[['Flight','Your Torches need no berths and fly 2 systems on their own. Any without a berth still take up fleet limit, but yours starts at 4, not 3.'],['Replace What Is Missing','Your Torches hit on 9+. Each dawn, the Torches you lost in battle last round are rebuilt at your home, if there’s room.']], tech:['rigging','salvo'], start:{hauler:2,skiff:4,warden:3}},
  verdig:  {n:'Verdigris Compact', c:'#35cba8', home:'Patina',       flag:{n:'Still Afloat',t:'Counts as a Yard, so you can build wherever it is.'}, t:'Shipwrights gone slowly green with age.', ab:[['Part of the Boat','Your Furnaces cost 3 Forge, not 4.'],['Both Sides','Whenever two rivals fight a space battle, gain 1 scrip, up to 2 a round.']], tech:['slips','salvo'], start:{hauler:1,bastion:1,cutter:1,warden:4}},
  choir:   {n:'The Quiet Choir',   c:'#d795f0', home:'Hush',         flag:{n:'Pin Drop',t:'In its battles, the enemy can’t retreat or play gambits.'}, t:'They have never once raised their voices.', ab:[['The Bench They Watch','Gain 3 extra Voice every dawn, and win tied votes.'],['Dead Channel','Once a round, silence a rival fleet within 2 systems of you, away from its home. It can’t move until dawn.'],['Opening Note','Before a space battle, pay 1 Voice for each Taper you want to fire first, hitting on 7+.']], tech:['gardens','drill'], start:{hauler:2,lancer:1,skiff:4,warden:7}},
  thorn:   {n:'Thornmothers',      c:'#8fce3a', home:'Bramblehold',  flag:{n:'Perennial',t:'1 free Keeper grows aboard each dawn, if there’s a berth.'}, t:'They grow soldiers and harvest worlds.', ab:[['Seeded Ground','The first unclaimed world you take each round gains 2 extra Keepers.'],['Taking a Cutting','When you win a landing, gain 1 Keeper there for every 2 defenders killed.']], tech:['drill','gardens'], start:{hauler:2,lancer:1,skiff:4,warden:8}},
  marg:    {n:'The Marginalia',    c:'#ff6f57', home:'Colophon',     flag:{n:'Citation Needed',t:'Once a round, when it wins a space battle, copy a discovery that the loser knows.'}, t:'Living text from the margins of a burnt archive.', ab:[['Read Ahead','When you spend an order to follow the Analyst, you get its full power: one discovery free, and a second for 5 Forge.'],['Edited Orders','Once a round, take 1 order from a rival who has more orders than you.']], tech:['drill'], start:{hauler:2,lancer:1,skiff:4,warden:6}},
  noon:    {n:'Order of Noon',     c:'#fff04d', home:'Meridian',     flag:{n:'High Noon',t:'Enemy ships facing it hit 1 worse.'}, t:'On their world the sun has never set. They mean to share it.', ab:[['Glass, Not Guns','Your Keepers fight hand to hand. They hit 1 better, and the enemy hits them 1 worse. Before the first round, the enemy gets up to 2 free shots.'],['The Long Noon','The first time you take a rival’s world each round, gain 1 order and 2 scrip.'],['First Through the Door','Each of your Tapers carries 1 Keeper.']], tech:['drill','rigging'], start:{hauler:1,lancer:2,skiff:4,warden:8}},
  relief:  {n:'The Relief',        c:'#8580ff', home:'Handover',     flag:{n:'Nearly There',t:'Its fleet can leave a system that you’ve already kindled this round.'}, t:'Eleven thousand years late for their shift.', ab:[['The Last Boat','You start with a Corona. It’s worn out: until you know Corona Plans, yours roll 2 dice, move 1 and can’t take an extra hit.'],['Service Manuals','Corona Plans need only 2 Weapons discoveries, and your Coronas cost 8 Forge, not 9.']], tech:['gardens'], start:{hauler:1,cathedral:1,cutter:1,skiff:2,warden:4}},
  ret:     {n:'The Returned',      c:'#9aa9ad', home:'Departures',   flag:{n:'As You Were',t:'Fires first with the Snuffers when you attack, and slips away with them.'}, t:'They went to look. They came back very calm.', ab:[['Hit and Run','When you attack a fleet, your Snuffers fire first, and at every ship, for up to one hit each. Then you can fight on or slip away to a neighbouring system.'],['Lights Out','Once a round, when you attack a system where rivals hold worlds and you don’t, you can slip away and put out its sun. Those worlds make nothing until somebody relights it. Not a home, or the Mother Lamp.'],['Used to It','The dark never takes your ships.']], tech:['rigging','salvo'], start:{hauler:2,cutter:1,skiff:4,warden:5}}
};

const SCHOOLS = {sail:'Drives',arms:'Weapons',life:'Biotech',work:'Fabrication'};
const TECH = {
  rigging:{s:'sail',l:0,n:'Extended Bays',t:'Your Tenders have 2 more berths.'},
  charts: {s:'sail',l:1,n:'Blind Navigation',t:'Ignore dark-system losses. Pass rival fleets and cross debris fields.'},
  twin:   {s:'sail',l:3,n:'Twin Kindling',t:'Once a round, take another turn straight after a campaign.'},
  lanes:  {s:'sail',l:2,n:'Long Burn',t:'All your ships move 1 further.'},
  salvo:  {s:'arms',l:0,n:'Opening Salvo',t:'Snuffers fire 3 dice at Torches before a battle, hitting on 7+.'},
  glass:  {s:'arms',l:1,n:'Tuned Optics',t:'Torches and Snuffers hit 1 better.'},
  mirror: {s:'arms',l:2,n:'Ablative Plating',t:'Ignore the first hit against you in every space battle.'},
  plans:  {s:'arms',l:3,n:'Corona Plans',t:'You may build Coronas, and have up to 3 at a time.'},
  drill:  {s:'life',l:0,n:'Rapid Conditioning',t:'Each dawn, 1 free Keeper joins your home.'},
  gardens:{s:'life',l:1,n:'Deep Gardens',t:'Gain 1 Voice each dawn for every 3 worlds you hold.'},
  surgeon:{s:'life',l:2,n:'Combat Stims',t:'Keepers hit on 6+.'},
  second: {s:'life',l:3,n:'Second Dawn',t:'Gain 2 extra orders every dawn.'},
  slips:  {s:'work',l:0,n:'Modular Yards',t:'Yards build 3 more units at a time.'},
  guild:  {s:'work',l:1,n:'Smelter Grid',t:'Gain 2 extra Forge every dawn.'},
  exchange:{s:'work',l:2,n:'Grand Exchange',t:'Gain 2 extra scrip every dawn.'},
  master: {s:'work',l:3,n:'Autonomous Yards',t:'Every build costs 3 less Forge.'},
  cold:   {s:'sail',l:1,n:'Cold Running',t:'Gravity Sinks don’t stop your ships, and Batteries hit you 2 worse.'},
  light:  {s:'arms',l:2,n:'Lighthouse Guns',t:'Once a round each, your Batteries can also fire at rival fleets entering a neighbouring system, hitting on 7+. You choose when. They can’t see into or out of the dark.'},
  triage: {s:'life',l:1,n:'Triage',t:'After a ground battle you win, get back half of the Keepers you lost.'},
  prefab: {s:'work',l:1,n:'Prefabrication',t:'Torches and Keepers don’t count towards a Yard’s limit.'},
  /* each people's own: l counts everything you already know */
  lien:   {f:'tallow',l:2,n:'Standing Lien',t:'Each time a rival follows your mandate, gain 1 scrip.'},
  seize:  {f:'tallow',l:5,n:'Foreclosure',t:'When you take a rival’s world, take up to 4 scrip from them.'},
  graft:  {f:'ossuary',l:2,n:'Fresh Graft',t:'After a space battle, roll for each ship you lost, Torches aside. On 7+ it returns to your home.'},
  reading:{f:'ossuary',l:5,n:'The Reading',t:'All your ships hit 2 better in the first round of a space battle.'},
  spares: {f:'murmur',l:2,n:'Self-Replacement',t:'Each dawn, 1 free Torch joins your home fleet.'},
  quorum: {f:'murmur',l:5,n:'Quorum',t:'While you have 5 or more Torches in a battle, they hit 2 better.'},
  weld:   {f:'verdig',l:2,n:'Running Repairs',t:'After every round of a space battle, one of your damaged ships is repaired.'},
  stock:  {f:'verdig',l:5,n:'The Good Stock',t:'Your Furnaces hit on 4+.'},
  air:    {f:'choir',l:2,n:'Dead Air',t:'Enemy dice are 2 worse in the first round of a space battle.'},
  clocks: {f:'choir',l:5,n:'Stop the Clocks',t:'Before a space battle, roll 2 dice. Each 5+ destroys an enemy ship outright, smallest first.'},
  hardy:  {f:'thorn',l:2,n:'Hardy Stock',t:'Keepers hit 1 better when they attack.'},
  growth: {f:'thorn',l:5,n:'Overgrowth',t:'Each dawn, add 1 Keeper to each of your 3 weakest worlds.'},
  crib:   {f:'marg',l:2,n:'Cribbed Notes',t:'You can discover anything that a rival already knows, whatever it needs.'},
  cloak:  {f:'noon',l:2,n:'Mirror Cloaks',t:'The enemy no longer gets free shots at your Keepers.'},
  lastl:  {f:'noon',l:5,n:'No Night After',t:'When your last Keeper in a ground battle falls, up to 2 of the enemy fall too.'},
  codes:  {f:'relief',l:2,n:'Service Codes',t:'Batteries and Lighthouse Guns never fire on your fleets.'},
  shift:  {f:'relief',l:5,n:'Full Complement',t:'Your Coronas roll 1 more die and move 1 further.'},
  left:   {f:'ret',l:2,n:'Left Behind',t:'Once a round, when a rival plays a gambit, you can pick it up. They still get its effect.'},
  eyes:   {f:'ret',l:5,n:'Eyes Adjusted',t:'Your Snuffers hit 1 better in battles next to a dark system.'},
  comma:  {f:'marg',l:5,n:'One Comma',t:'Before a space battle, roll a die. On 5+ one enemy Snuffer, Taper or Tender joins your side.'}
};

const MANDATES = {
  1:{n:'Harbinger', t:'Draw 2 gambits and choose first next round.', f:'1 order: draw 1 gambit.'},
  2:{n:'Envoy',     t:'Gain 2 orders. Then raise your fleet limit by 1, up to 8, or give a rival an ultimatum: sign a truce until the end of next round, or hand over 1 of their orders.', f:'3 Voice: gain 1 order.'},
  3:{n:'Broker',    t:'Gain 5 scrip. Then buy all you can afford: orders for 3 scrip, gambits for 2, and pairs of Keepers for 2, sent to any world of yours.', f:'1 order: gain 3 scrip.'},
  4:{n:'Engineer',     t:'Raise a Yard and a Battery on worlds you hold. You can have three Yards, and four Batteries, two to a system.', f:'1 order and 1 Forge: raise a Battery.'},
  5:{n:'Shipwright',t:'Gain 3 Forge and build at one Yard without kindling it. Or switch off one of your lights and take the order back, so ships there can fly again.', f:'1 order: build at one Yard without kindling it.'},
  6:{n:'Analyst',   t:'Make one discovery free. You may make a second for 5 Forge.', f:'1 order and 4 Forge: make one discovery.'},
  7:{n:'Chronicler',t:'Draw a vow, then score a public ambition you meet right now. If you hold the Mother Lamp, gain 1 glory as well.', f:'1 order: draw a vow.'},
  8:{n:'Advocate',  t:'Gain 2 Voice. Then look at three motions and choose the next one to go to a vote, or repeal a law.', f:'1 order: gain 3 Voice.'}
};
/* the number on the card, which decides who goes first. It isn't the key: the keys stay put so that old saves still work */
const TURN={1:1,2:2,8:3,3:4,5:5,6:6,4:7,7:8};
const byTurn=L=>L.slice().sort((a,b)=>TURN[a]-TURN[b]),turnNo=x=>Math.min(...x.man.map(m=>TURN[m]));

const GAMBITS = {
  purse:  {n:'Skimmed Accounts', t:'Gain 3 scrip, or steal 2 from a rival.', k:'turn', pick:'purse'},
  spare:  {n:'Sealed Orders',    t:'Gain 1 order, 4 Forge or 4 Voice.', k:'turn', pick:'spare'},
  gang:   {n:'Conscription',       t:'Add 2 Keepers to your home, or your best world.', k:'turn'},
  pinch:  {n:'Cut the Light',    t:'Switch off one of your own lights, so ships there can move again.', k:'turn', pick:'lit'},
  rats:   {n:'Rats in the Hold', t:'Destroy one Tender, Taper or Snuffer in a rival fleet.', k:'turn', pick:'fleet'},
  dead:   {n:'Dead Weight',      t:'Choose a rival’s world. It produces nothing next dawn.', k:'turn', pick:'world'},
  nope:   {n:'Not Today',        t:'Cancel a gambit as a rival plays it.', k:'react', w:'You’ll be asked when a rival plays a gambit.'},
  slip:   {n:'Ghost Signal',    t:'When a rival heads for your fleet, slip it away into a neighbouring system first.', k:'react', w:'You’ll be asked when a rival attacks one of your fleets.'},
  turn:   {n:'Turncoats',        t:'Before you land, up to 2 enemy Keepers switch sides.', k:'react', w:'You’ll be asked when you land on a defended world.'},
  bought: {n:'Bought Votes',     t:'Double your Voice at one Conclave, then lose 2 scrip at dawn.', k:'vote'},
  lens:   {n:'Focused Lens',     t:'Your dice are 2 better in the next battle round.', k:'battle'},
  smoke:  {n:'Sensor Smoke',     t:'Enemy dice are 2 worse in the next battle round.', k:'battle'},
  brace:  {n:'Brace the Hull',   t:'Cancel up to 2 hits in the next battle round.', k:'battle'},
  fuse:   {n:'Short Fuse',       t:'Blow up your cheapest ship, Torches aside, to add 2 hits in the next battle round.', k:'battle'},
  look:   {n:'Look Again',       t:'Roll all your misses again in the next battle round.', k:'battle'},
  hold:   {n:'Stay Where You Are',t:'When a rival lands on your world, your Keepers hit 2 better in the first round.', k:'react', w:'You’ll be asked when a rival lands on one of your worlds.'},
  cellar: {n:'Everybody Downstairs',t:'When a rival shells your world, none of your Keepers die in that bombardment.', k:'react', w:'You’ll be asked when a rival shells one of your worlds.'},
  quiet:  {n:'Quiet Landing',    t:'Send up to 2 Keepers from a neighbouring system to land on a world, without fighting any fleet above it. Not a home, or the Mother Lamp.', k:'turn', pick:'near'},
  power:  {n:'Power Cut',        t:'Choose a system. A rival’s Batteries there can’t fire until dawn.', k:'turn', pick:'bats'},
  point:  {n:'Point of Order',   t:'After the votes are in, everybody votes again with whatever Voice they have left.', k:'react', w:'You’ll be asked at the Conclave, once the votes are in.'},
  leave:  {n:'Leave a Light On', t:'Relight a dark system within 2 of your ships, without going there.', k:'turn', pick:'dark'},
  heart:  {n:'Change of Heart',  t:'Swap one of your vows for a new one.', k:'turn', pick:'vow'}
};

const sum = o => Object.values(o||{}).reduce((a,b)=>a+b,0);
const myWorlds = (G,p) => G.worlds.filter(w=>w.o===p);
const fleetSys = (G,p) => G.sys.filter(s=>s.fl && s.fl.o===p && nShips(s.fl.u)+(s.fl.u.skiff||0)>0);
const nShips = u => SHIPS.reduce((a,k)=>a+(u[k]||0),0);
const LAMP = 18;

const GOALS = {
  a1:{pt:1,n:'Six Lit Worlds',      t:'Hold 6 worlds outside your home.', c:(G,p)=>[myWorlds(G,p).filter(w=>!w.home).length,6]},
  a2:{pt:1,n:'Lit Library',      t:'Know 5 discoveries.', c:(G,p)=>[G.pl[p].tech.length,5]},
  a3:{pt:1,n:'Kindred Soils',    t:'Hold 3 worlds of one kind.', c:(G,p)=>[Math.max(...['kiln','garden','tide'].map(k=>myWorlds(G,p).filter(w=>w.k===k).length)),3]},
  a4:{pt:1,n:'Wide Watch',       t:'Have fleets in 5 systems.', c:(G,p)=>[fleetSys(G,p).length,5]},
  a5:{pt:1,n:'Burn the Reserves', t:'Pay 7 Forge when you score this.', pay:['forge',7]},
  a6:{pt:1,n:'Speak as One',     t:'Pay 7 Voice when you score this.', pay:['voice',7]},
  a7:{pt:1,n:'Clear the Accounts',       t:'Pay 5 scrip when you score this.', pay:['crowns',5]},
  a8:{pt:1,n:'Lamp’s Doorstep',  t:'Have a fleet or a world in 2 systems beside the Mother Lamp.', c:(G,p)=>[NB[LAMP].filter(h=>present(G,p,h)).length,2]},
  a9:{pt:1,n:'Second Yard',   t:'Have 2 Yards.', c:(G,p)=>[myWorlds(G,p).filter(w=>w.yard).length,2]},
  a10:{pt:1,n:'Show of Hulls',   t:'Have 4 ships that aren’t Torches in one system.', c:(G,p)=>[Math.max(0,...fleetSys(G,p).map(s=>nShips(s.fl.u))),4]},
  b1:{pt:2,n:'An Empire of Light',t:'Hold 11 worlds outside your home.', c:(G,p)=>[myWorlds(G,p).filter(w=>!w.home).length,11]},
  b2:{pt:2,n:'The Whole Canon',  t:'Know 10 discoveries.', c:(G,p)=>[G.pl[p].tech.length,10]},
  b3:{pt:2,n:'One Good Earth',   t:'Hold 5 worlds of one kind.', c:(G,p)=>[Math.max(...['kiln','garden','tide'].map(k=>myWorlds(G,p).filter(w=>w.k===k).length)),5]},
  b4:{pt:2,n:'No Dark Corners',  t:'Have fleets in 8 systems.', c:(G,p)=>[fleetSys(G,p).length,8]},
  b5:{pt:2,n:'White Heat',       t:'Pay 14 Forge when you score this.', pay:['forge',14]},
  b6:{pt:2,n:'Thunderous Hush',  t:'Pay 13 Voice when you score this.', pay:['voice',13]},
  b7:{pt:2,n:'Write It All Off',    t:'Pay 10 scrip when you score this.', pay:['crowns',10]},
  b8:{pt:2,n:'Master of the Lamp',t:'Hold the Mother Lamp and be present in 3 systems beside it.', c:(G,p)=>[(lampOwner(G)===p?1:0)+Math.min(3,NB[LAMP].filter(h=>present(G,p,h)).length),4]},
  b9:{pt:2,n:'Uninvited Guest',  t:'Hold a world in a rival’s home system.', c:(G,p)=>[G.worlds.some(w=>w.o===p&&w.home&&w.homeOf!==p)?1:0,1]},
  b10:{pt:2,n:'Grand Review',    t:'Have 7 ships that aren’t Torches in one system.', c:(G,p)=>[Math.max(0,...fleetSys(G,p).map(s=>nShips(s.fl.u))),7]}
};
const VOWS = {
  v1:{n:'First Blood',       t:'Win a space battle this round.', c:(G,p)=>[G.pl[p].st.won||0,1]},
  v2:{n:'Breach',  t:'Take a rival’s world this round.', c:(G,p)=>[G.pl[p].st.took||0,1]},
  v3:{n:'Into the Dark',     t:'Relight 2 dark systems over the game.', c:(G,p)=>[G.pl[p].relit||0,2]},
  v4:{n:'Swarm',             t:'Have 6 Torches in one system.', c:(G,p)=>[Math.max(0,...fleetSys(G,p).map(s=>s.fl.u.skiff||0)),6]},
  v5:{n:'Standing Army',     t:'Have 6 Keepers on one world.', c:(G,p)=>[Math.max(0,...myWorlds(G,p).map(w=>w.w)),6]},
  v6:{n:'Three Batteries',   t:'Have 3 Batteries.', c:(G,p)=>[myWorlds(G,p).reduce((a,w)=>a+w.bat,0),3]},
  v7:{n:'Capital Class',     t:'Have 3 Furnaces, Coronas or flagships.', c:(G,p)=>[fleetSys(G,p).reduce((a,s)=>a+(s.fl.u.bastion||0)+(s.fl.u.flag||0)+(s.fl.u.cathedral||0),0),3]},
  v8:{n:'Specialist',        t:'Know 4 discoveries in one school.', c:(G,p)=>[Math.max(...Object.keys(SCHOOLS).map(s=>G.pl[p].tech.filter(t=>TECH[t].s===s).length)),4]},
  v9:{n:'Collector',         t:'Hold 2 academy worlds.', c:(G,p)=>[myWorlds(G,p).filter(w=>w.ac).length,2]},
  v10:{n:'Squatter’s Rights',t:'Hold the Mother Lamp.', c:(G,p)=>[lampOwner(G)===p?1:0,1]},
  v11:{n:'Both Ends',        t:'Have a fleet or world at both Twin Wells.', c:(G,p)=>[G.sys.filter(s=>s.well&&present(G,p,s.i)).length,2]},
  v12:{n:'Reach Across',     t:'Have a fleet beside a rival’s home.', c:(G,p)=>[G.pl.some((q,i)=>i!==p&&NB[q.home].some(h=>G.sys[h].fl&&G.sys[h].fl.o===p))?1:0,1]},
  v13:{n:'Fat Ledger',       t:'Have 7 scrip in hand.', c:(G,p)=>[G.pl[p].crowns,7]},
  v14:{n:'Edge of the Map',  t:'Hold 3 worlds on the outer ring outside your home.', c:(G,p)=>[myWorlds(G,p).filter(w=>!w.home&&HEX[w.s].ring===3).length,3]}
};

/* v(G,p): how much better a pass is than a fail, for player p */
const topG=G=>Math.max(...G.pl.map(p=>p.glory)),lowG=G=>Math.min(...G.pl.map(p=>p.glory));
const tops=G=>G.pl.map((_,i)=>i).filter(i=>G.pl[i].glory===topG(G)),lows=G=>G.pl.map((_,i)=>i).filter(i=>G.pl[i].glory===lowG(G));
const share=(G,to,n)=>{const o=to.slice().sort((a,b)=>G.pl[a].glory-G.pl[b].glory);for(let i=0;n>0&&o.length;i++,n--)G.pl[o[i%o.length]].crowns++};
const force=(G,p)=>G.sys.reduce((a,s)=>a+(s.fl&&s.fl.o===p?SPACE.reduce((b,k)=>b+(s.fl.u[k]||0)*U[k].cost,0):0),0);
const hasFlag=(G,p)=>G.sys.some(s=>s.fl&&s.fl.o===p&&s.fl.u.flag);
function gift(G,p,k,n){const s=G.sys[G.pl[p].home];if(!ownsHome(G,p)||(s.fl&&s.fl.o!==p))return;s.fl=s.fl||{o:p,u:{}};for(let i=0;i<n;i++)if(size(G,p,s.fl.u)<cap(G,p))add(s.fl.u,k,1);if(!sum(s.fl.u))s.fl=null}
const biggest=(G,p)=>{let b=null;for(const s of G.sys)if(s.fl&&s.fl.o===p)for(const k of ['cathedral','flag','bastion','hauler','lancer','cutter'])if(s.fl.u[k]&&(!b||U[k].cost>U[b.k].cost))b={k,h:s.i};return b};
const alone=(G,p)=>G.sys.filter(s=>s.fl&&s.fl.o===p&&nShips(s.fl.u)+(s.fl.u.skiff||0)===1).map(s=>s.i);
const MOTIONS = {
  tithe: {n:'Levy on the Great',  y:'Whoever leads in glory loses 4 scrip, shared among the rest.', no:'Whoever is last in glory pays the leader 2 scrip.',
    go(G){if(topG(G)===lowG(G))return;let n=0;const t=tops(G);for(const p of t){const k=Math.min(4,G.pl[p].crowns);G.pl[p].crowns-=k;n+=k}share(G,G.pl.map((_,i)=>i).filter(i=>!t.includes(i)),n)},
    alt(G){if(topG(G)===lowG(G))return;let n=0;for(const p of lows(G)){const k=Math.min(2,G.pl[p].crowns);G.pl[p].crowns-=k;n+=k}share(G,tops(G),n)},
    v(G,p){if(topG(G)===lowG(G))return 0;return tops(G).includes(p)?-1-Math.min(4,G.pl[p].crowns)*.6:lows(G).includes(p)?2.2:.8}},
  accord:{n:'The Hull Accord',     y:'Law: every fleet limit is 1 lower.', no:'Law: any ship left alone in a system at dusk is destroyed.', law:'accord', law2:'escort',
    v(G,p){const st=G.sys.filter(s=>s.fl&&s.fl.o===p&&size(G,p,s.fl.u)>=cap(G,p)).length;return alone(G,p).length*1.1-st*1.3-.3}},
  open:  {n:'Free Lanes',          y:'Law: once a round, everyone may send one fleet into an unclaimed system with no fleet in it, without spending an order. Not the Mother Lamp.', no:'Law: entering a system where a rival holds a world costs you 1 scrip, paid to them.', law:'drift', law2:'toll',
    v(G,p){const near=G.sys.filter(s=>unclaimed(G,s.i)&&G.sys.some(z=>z.fl&&z.fl.o===p&&dist(z.i,s.i)===1)).length,m=myWorlds(G,p).length,av=G.worlds.filter(w=>w.o>=0).length/G.pl.length;return (near?1.9:.1)-(m-av)*.45-1.2}},
  feast: {n:'Day of Remembrance',  y:'Nobody can land on a rival’s world next round.', no:'Everyone gains 2 Keepers at home.',
    go(G){G.peace=G.round+1}, alt(G){G.pl.forEach((p,i)=>addWardens(G,i,2))},
    v(G,p){return (tops(G).includes(p)?2:-.6)+(lampOwner(G)===p?1.8:0)-(G.pl[p].vows.includes('v2')?1.2:0)-.6}},
  last:  {n:'Lift Up the Last',    y:'The player with the least glory gains 1 glory. Ties: no one.', no:'Whoever leads in glory gains 1 order.',
    go(G){const l=lows(G);if(l.length===1)gain(G,l[0],1,'the Conclave')}, alt(G){for(const p of tops(G))G.pl[p].orders++},
    v(G,p){const l=lows(G);return l.length===1&&l[0]===p?6:tops(G).includes(p)?-3:-1}},
  charter:{n:'Academy Charter',    y:'Law: paid discoveries cost 1 more Forge, and builds cost 1 less.', no:'Law: paid discoveries cost 1 less Forge, and builds cost 1 more.', law:'works', law2:'study',
    v(G,p){return G.pl[p].f==='marg'?-2.2:(income(G,p).f-7)*.3-(G.goals.some(g=>['a2','b2'].includes(g.id)&&!g.by.includes(p))?1:0)}},
  muster:{n:'General Muster',      y:'Whoever has the weakest fleets gains 2 Tapers at home.', no:'Whoever has the strongest fleets gains a Furnace at home.',
    go(G){const f=G.pl.map((_,i)=>force(G,i)),m=Math.min(...f);gift(G,f.indexOf(m),'lancer',2)}, alt(G){const f=G.pl.map((_,i)=>force(G,i)),m=Math.max(...f);gift(G,f.indexOf(m),'bastion',1)},
    v(G,p){const f=G.pl.map((_,i)=>force(G,i));return f.indexOf(Math.min(...f))===p?3.4:f.indexOf(Math.max(...f))===p?-3.4:.5}},
  kilns: {n:'Foundry Rights',      y:'Law: foundry worlds yield 1 more Forge.', no:'Law: ocean worlds yield 1 more Voice.', law:'kilns', law2:'tides',
    v(G,p){const m=myWorlds(G,p);return (m.filter(w=>w.k==='kiln').length-m.filter(w=>w.k==='tide').length)*1.2+.3}},
  sacred:{n:'The Lamp Is Sacred',  y:'Law: the Mother Lamp gives no glory at dusk.', no:'The Lamp’s holder gains 3 scrip.', law:'sacred',
    alt(G){const o=lampOwner(G);if(o!=null&&o>=0)G.pl[o].crowns+=3}, v(G,p){const o=lampOwner(G);return o===p?-5:o>=0?2.4:0}},
  snuff: {n:'Let It Gutter',       y:'Two more empty systems go dark.', no:'Every dark system is relit.',
    go(G){spreadDark(G,2)}, alt(G){G.sys.forEach(s=>{s.dark=false;delete s.put})}, v(G,p){return has(G,p,'charts')||G.pl[p].vows.includes('v3')?1.4:-.6}},
  conduct:{n:'Safe Conduct',       y:'Choose a player. Next round, they can’t attack anyone or be attacked.', no:'Every truce ends now.', pick:'player',
    go(G,c){if(c!=null)G.safe={p:c,r:G.round+1}}, alt(G){G.truce={}},
    v(G,p){const t=G.pl.filter((_,q)=>q!==p&&truced(G,p,q)).length;return t*1.2+(lampOwner(G)===p?1.6:.4)}},
  trial: {n:'A World on Trial',    y:'Choose a world that isn’t a home. Its garrison is dismissed, and nobody owns it.', no:'Whoever holds the most worlds gains 1 order.', pick:'world',
    go(G,c){const w=G.worlds[c];if(w){w.o=-1;w.w=0;w.yard=0;w.bat=0}}, alt(G){const n=G.pl.map((_,i)=>myWorlds(G,i).length),m=Math.max(...n);n.forEach((k,i)=>{if(k===m)G.pl[i].orders++})},
    v(G,p){const n=G.pl.map((_,i)=>myWorlds(G,i).length);return lampOwner(G)===p?-4.5:n[p]===Math.max(...n)?-2.2:lampOwner(G)>=0?2.6:1}},
  disarm:{n:'Disarmament',         y:'Everyone scraps their biggest ship.', no:'Everyone loses 3 scrip.',
    go(G){const b=G.pl.map((_,i)=>biggest(G,i));b.forEach((x,i)=>{if(x){const s=G.sys[x.h];add(s.fl.u,x.k,-1);G.scrap=(G.scrap||[]);G.scrap.push(x.h)}})}, alt(G){G.pl.forEach(p=>p.crowns=Math.max(0,p.crowns-3))},
    v(G,p){const b=biggest(G,p);return Math.min(3,G.pl[p].crowns)*.7-(b?U[b.k].cost*.5:0)+2+(G.pl.reduce((a,_,i)=>{const z=i!==p&&biggest(G,i);return a+(z?U[z.k].cost:0)},0)/(G.pl.length-1))*.18}},
  count: {n:'The Long Count',      y:'The glory needed to win rises by 1.', no:'The glory needed to win falls by 1.',
    go(G){G.target++}, alt(G){G.target--;const t=topG(G);if(t>=G.target&&G.win==null){G.win=tops(G)[0];G.phase='over'}},
    v(G,p){const d=topG(G)-G.pl[p].glory,near=topG(G)>=G.target-4?2:1;return (d===0?-1.6:d>=2?1.8:.3)*near-(d===0&&G.pl[p].glory>=G.target-1?20:0)+(d>0&&topG(G)>=G.target-1?20:0)}},
  bonds: {n:'War Bonds',           y:'Law: winning a space battle pays 2 scrip.', no:'Law: truces are free.', law:'bonds', law2:'amity',
    v(G,p){const f=G.pl.map((_,i)=>force(G,i)),a=f.reduce((x,y)=>x+y,0)/f.length;return (f[p]-a)*.16+(G.pl[p].f==='ossuary'?1:0)}},
  ban:   {n:'Battery Ban',         y:'Law: nobody can raise new Batteries.', no:'Law: every Battery rolls 2 dice.', law:'ban', law2:'twinned',
    v(G,p){const b=G.pl.map((_,i)=>myWorlds(G,i).reduce((a,w)=>a+w.bat,0)),t=b.reduce((a,c)=>a+c,0);return (t-b[p])*.6-b[p]*1.4+.4-(G.pl[p].vows.includes('v6')?2:0)}},
  ledgers:{n:'Open Ledgers',       y:'Law: everyone’s vows are public.', no:'Everyone draws a vow.', law:'ledgers',
    alt(G){G.pl.forEach((_,i)=>drawVow(G,i))}, v(G,p){return G.pl[p].vows.length>=4?.9:(tops(G).includes(p)?-.8:.35)}},
  volun: {n:'A Volunteer Each',    y:'Everyone loses 2 Keepers. No more suns go out by themselves for the rest of the war.', no:'Twice as many suns go out next dawn.', law:'vigil',
    go(G){G.pl.forEach((_,i)=>{for(let k=0;k<2;k++){const w=myWorlds(G,i).sort((a,b)=>b.w-a.w)[0];if(w&&w.w>0)w.w--}})}, alt(G){G.gloom=G.round+1},
    v(G,p){const w=myWorlds(G,p).reduce((a,x)=>a+x.w,0);return (G.pl[p].f==='ret'?-1.6:.5)+(has(G,p,'charts')?-.6:.3)-(w<6?1.4:.2)-(G.pl[p].vows.includes('v3')?1:0)}},
  twice: {n:'Double Sitting',      y:'At the next dusk, everyone may score two things.', no:'At the next dusk, nobody may score an ambition or a vow.',
    go(G){G.twice=G.round+1}, alt(G){G.shut=G.round+1},
    v(G,p){const n=i=>scorable(G,i).length+G.pl[i].vows.filter(v=>canScore(G,i,v)).length,a=G.pl.map((_,i)=>n(i));return (a[p]-(a.reduce((x,y)=>x+y,0)-a[p])/(G.pl.length-1))*1.1+(topG(G)>=G.target-2&&!tops(G).includes(p)?-4:0)+.3}},
  terms: {n:'Term Limits',         y:'Law: nobody can take the same mandate two rounds running.', no:'Law: a mandate that nobody takes gains 2 scrip each round, not 1.', law:'terms', law2:'idle',
    v(G,p){return lampOwner(G)===p?-2.4:lampOwner(G)>=0?1.7:.3}},
  staff: {n:'Minimum Staffing',    y:'Law: a world with no Keepers on it at dusk is lost. Homes aside.', no:'Law: a world with 4 or more Keepers yields 1 more Voice.', law:'staff', law2:'barrack',
    v(G,p){const e=G.pl.map((_,i)=>myWorlds(G,i).filter(w=>!w.home&&!w.w).length),t=e.reduce((a,b)=>a+b,0);return (t-e[p])*.45-e[p]*1.5-myWorlds(G,p).filter(w=>w.w>=4).length*.7}},
  engage:{n:'Rules of Engagement', y:'Law: nobody can retreat from a battle. Slipping away doesn’t count, say the Returned.', no:'Law: a fleet under attack may retreat before the first round.', law:'stand', law2:'early',
    v(G,p){const f=G.pl.map((_,i)=>force(G,i)),a=f.reduce((x,y)=>x+y,0)/f.length;return (f[p]-a)*.14+(G.pl[p].f==='ossuary'?.8:G.pl[p].f==='ret'?.6:0)}},
  small: {n:'The Small Print',     y:'Law: truces last a round longer.', no:'Law: anyone can break a truce, for 1 glory.', law:'longer', law2:'outs',
    v(G,p){const t=G.pl.filter((_,q)=>q!==p&&truced(G,p,q)).length;return (tops(G).includes(p)?1.1:-.45)+t*.7}},
  ration:{n:'Rationing',           y:'Law: at dawn, any scrip over 5 is lost.', no:'Law: you keep up to 3 unspent Forge at dawn.', law:'ration', law2:'larder',
    v(G,p){const c=G.pl.map(x=>x.crowns),o=(c.reduce((a,b)=>a+b,0)-c[p])/(c.length-1);return (o-c[p])*.32-(G.pl[p].f==='tallow'?2:0)-.2}},
  treaty:{n:'The Corona Treaty',   y:'Law: Coronas can’t shell worlds.', no:'Law: Corona Plans needs one fewer discovery.', law:'treaty', law2:'leak',
    v(G,p){const c=G.pl.map((_,i)=>coronas(G,i)),t=c.reduce((a,b)=>a+b,0);return (t-c[p])*1.1-c[p]*1.8+(G.pl[p].f==='relief'?-1.6:has(G,p,'plans')?-.8:.3)}}
};
/* what a motion is worth to p, counting what it does for everyone else */
function motionEv(G,p,id){const M=MOTIONS[id],a=G.pl.map((_,i)=>M.v(G,i)),lv=skill(G,p),lead=tops(G);let e=a[p];G.pl.forEach((q,i)=>{if(i===p)return;const w=(lead.includes(i)&&q.glory>G.pl[p].glory?.12+.16*lv*(q.glory>=G.target/2?1.5:1):.07)*Math.max(-6,Math.min(6,a[i]));e-=w});return e}
const LAWTXT = {vigil:'No more suns go out by themselves',terms:'Nobody can take the same mandate two rounds running',idle:'A mandate that nobody takes gains 2 scrip each round',staff:'A world with no Keepers on it at dusk is lost, homes aside',barrack:'A world with 4 or more Keepers yields 1 more Voice',stand:'Nobody can retreat from a battle',early:'A fleet under attack may retreat before the first round',longer:'Truces last a round longer',outs:'Anyone can break a truce, for 1 glory',ration:'At dawn, any scrip over 5 is lost',larder:'You keep up to 3 unspent Forge at dawn',treaty:'Coronas can’t shell worlds',leak:'Corona Plans needs one fewer discovery',accord:'Fleet limits are 1 lower',escort:'Any ship alone in a system at dusk is destroyed',drift:'Once a round, one fleet can fly into an unclaimed system with no fleet in it without an order, though not to the Mother Lamp',toll:'Entering a system where a rival holds a world costs you 1 scrip, paid to them',kilns:'Foundry worlds yield 1 more Forge',tides:'Ocean worlds yield 1 more Voice',sacred:'The Mother Lamp gives no glory at dusk',works:'Paid discoveries cost 1 more Forge, and builds cost 1 less',study:'Paid discoveries cost 1 less Forge, and builds cost 1 more',bonds:'Winning a space battle pays 2 scrip',amity:'Truces are free',ban:'Nobody can raise new Batteries',twinned:'Every Battery rolls 2 dice',ledgers:'Everyone’s vows are public'};

const NAMES = 'Saltmere,Ashlar,Tindle,Corrow,Vesper Rest,Old Kiln,Marrow,Pell,Quillon,Nine Bells,Harrow End,Ferrule,Oriel,Sable Ford,Gantry,Loam,Cinderby,Tamsin,Bracken Hold,Lull,Thrice,Hollin,Candlefen,Pewter,Inkwell,Grist,Skerry,Lantry,Mothwing,Ember Quay,Sallow,Truss,Anvil Row,Cold Supper,Little Noon,Barrow,Tarn,Fallow,Kestle,Verge,Copperas,Dunmarrow,Sixpenny,Rookery,Thimble,Greyling,Marl,Ditch End,Osier,Wether,Plumb,Hasp,Sorrel,Cask,Bellows,Linnet'.split(',');

/* ---------- map geometry (flat-top hexes, radius 3) ---------- */
const HEX = [];
for (let q=-3;q<=3;q++) for (let r=-3;r<=3;r++) if (Math.abs(q+r)<=3) HEX.push({q,r,ring:Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))});
const at = (q,r)=>HEX.findIndex(h=>h.q===q&&h.r===r);
const DIR = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const NB = HEX.map(h=>DIR.map(d=>at(h.q+d[0],h.r+d[1])).filter(i=>i>=0));
const dist=(a,b)=>{const x=HEX[a],y=HEX[b];return Math.max(Math.abs(x.q-y.q),Math.abs(x.r-y.r),Math.abs(x.q+x.r-y.q-y.r))};
const CORNERS = [[0,3],[-3,3],[-3,0],[0,-3],[3,-3],[3,0]].map(c=>at(...c));

/* ---------- helpers ---------- */
function rnd(G){let t=G.rng=(G.rng+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const d10=G=>1+Math.floor(rnd(G)*10);
function shuffle(G,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(G)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const add=(u,k,n)=>{u[k]=(u[k]||0)+n;if(u[k]<=0)delete u[k]};
const has=(G,p,t)=>G.pl[p].tech.includes(t);
const lampOwner=G=>G.worlds[G.sys[LAMP].w[0]].o;
const ownsHome=(G,p)=>G.sys[G.pl[p].home].w.some(w=>G.worlds[w].o===p);
/* a Twin Well counts as next door to the other one */
const nextTo=(G,h)=>G.sys[h].well?[...NB[h],...G.sys.filter(x=>x.well&&x.i!==h&&!NB[h].includes(x.i)).map(x=>x.i)]:NB[h];
const live=(G,h)=>G.sys[h].cut!==G.round;
const truceTo=G=>G.round+1+(G.laws.includes('longer')?1:0);
function present(G,p,h){const s=G.sys[h];return !!(s.fl&&s.fl.o===p)||s.w.some(w=>G.worlds[w].o===p)}
const cap=(G,p)=>Math.min(8,G.pl[p].cap)-(G.laws.includes('accord')?1:0);
const rankOf=(G,p)=>G.pl.filter(x=>x.glory>G.pl[p].glory).length;
const fac=(G,p)=>FACTIONS[G.pl[p].f];
/* seats played by people. Text is written once for each of them, so that 'You' is always whoever is reading */
const humans=G=>G.pl.map((_,i)=>i).filter(i=>!G.pl[i].ai);
let EYE=-1;const nm=(G,p)=>p===EYE&&!G.pl[p].ai?'You':fac(G,p).n;
function tell(G,f){if(typeof f!=='function')return f;const H=humans(G),was=EYE,at=e=>{EYE=e;return f()};try{const t=at(H.length?H[0]:-1);if(H.length<2)return t;const v={};for(const p of H)v[p]=at(p);const n=at(-1);return H.every(p=>v[p]===n)?n:{n,v}}finally{EYE=was}}
/* the wording that one reader should see */
const read=(t,p)=>t&&typeof t==='object'?t.v[p]??t.n:t;
function note(G,k,o){const T=G.tale=G.tale||{from:1,e:[]};if(T.e.length<900)T.e.push({k,r:G.round,...o})}
const some=u=>Object.fromEntries(Object.entries(u).filter(([,n])=>n>0));
function log(G,p,t,h){t=tell(G,t);G.log.push({p,t,r:G.round,h});if(G.log.length>160)G.log.shift()}
function truced(G,a,b){return (G.truce[a+'-'+b]||0)>=G.round||(G.truce[b+'-'+a]||0)>=G.round}
function addWardens(G,p,n){const m=myWorlds(G,p);if(!m.length)return;const w=m.find(x=>x.homeOf===p)||m.sort((a,b)=>b.f+b.v-a.f-a.v)[0];settle(w,n)}
/* add Keepers up to what the world can feed; returns those with nowhere to go */
function settle(w,n){const k=Math.max(0,Math.min(n,wardenCap(w)-w.w));w.w+=k;return n-k}
function spreadDark(G,n){const c=shuffle(G,G.sys.filter(s=>!s.dark&&s.i!==LAMP&&!s.fl&&!s.lit.length&&s.homeOf==null&&!s.w.some(w=>G.worlds[w].o>=0)&&s.k!=='squall').map(s=>s.i));c.slice(0,n).forEach(i=>G.sys[i].dark=true);return c.slice(0,n)}
function hitOn(G,p,k){const h=U[k].hit;const w=k==='skiff'&&G.pl[p].f==='murmur'?1:0;if((k==='skiff'||k==='cutter')&&has(G,p,'glass'))return h-1-w;if(w)return h-1;if(k==='bastion'&&has(G,p,'stock'))return h-1;if(k==='warden'&&has(G,p,'surgeon'))return h-2;return h}
function moveOf(G,p,k){let m=U[k].move;if(k==='skiff'&&G.pl[p].f==='murmur')m=2;if(!m)return 0;if(k==='cathedral'&&worn(G,p))m=1;if(has(G,p,'lanes'))m++;if(k==='cathedral'&&has(G,p,'shift'))m++;return m}
const freeSkiff=(G,p)=>G.pl[p].f==='murmur';
const berthOf=(G,p,k)=>(U[k].berth||0)+(k==='hauler'&&p>=0&&has(G,p,'rigging')?2:0);
function berths(G,p,u){return Object.keys(u).reduce((a,k)=>a+berthOf(G,p,k)*u[k],0)}
/* berths that only take Keepers: the Order of Noon's Tapers */
const bunks=(G,p,u)=>p>=0&&G.pl[p].f==='noon'?u.lancer||0:0;
const lodge=(G,p,u)=>berths(G,p,u)+bunks(G,p,u);
const fits=(G,p,u)=>{const b=berths(G,p,u),k=bunks(G,p,u),w=u.warden||0;return w<=b+k&&(freeSkiff(G,p)?0:u.skiff||0)+Math.max(0,w-k)<=b};
/* the skill a rival plays with: its own, or the game's level */
const skill=(G,p)=>G.pl[p].lv??G.level;
/* Torches without a berth take up fleet limit */
/* what a people's ships can do, where it differs */
const worn=(G,p)=>p>=0&&G.pl[p].f==='relief'&&!has(G,p,'plans');
const diceOf=(G,p,k)=>k==='cathedral'&&p>=0?(worn(G,p)?2:3)+(has(G,p,'shift')?1:0):U[k].dice;
const bigs=(u,wn)=>(u.bastion||0)+(u.flag||0)+(wn?0:u.cathedral||0);
const armour=(G,p,u)=>bigs(u,worn(G,p));
/* how many Keepers a world can feed, and orbital shelling dice */
const wardenCap=w=>w.home?12:w.k==='lamp'?8:6;
const gunDice=(u,wn)=>(u.bastion||0)*2+(u.flag||0)*2+(u.cathedral||0)*(wn==='no'?0:wn?2:4);
/* what Coronas may shell with, under the Treaty */
const guns=(G,p)=>G.laws.includes('treaty')?'no':worn(G,p);
/* ground fighting: what side x needs against side y */
const isNoon=(G,p)=>p>=0&&G.pl[p].f==='noon';
function groundHit(G,x,y,att){return Math.min(10,Math.max(2,(x>=0?hitOn(G,x,'warden'):8)-(att&&x>=0&&has(G,x,'hardy')?1:0)-(isNoon(G,x)?1:0)+(isNoon(G,y)?1:0)))}
const freeShots=(G,x,y)=>isNoon(G,y)&&!has(G,y,'cloak')?2:0;
const loose=(G,p,u)=>Math.max(0,(u.skiff||0)-Math.max(0,berths(G,p,u)-Math.max(0,(u.warden||0)-bunks(G,p,u))));
const size=(G,p,u)=>nShips(u)+loose(G,p,u);
/* a Verdigris flagship is a Yard */
const floatYard=(G,p,h)=>{const f=G.sys[h].fl;return !!(f&&f.o===p&&f.u.flag&&G.pl[p].f==='verdig')};
const yardAt=(G,p,h)=>G.sys[h].w.some(w=>G.worlds[w].o===p&&G.worlds[w].yard)||floatYard(G,p,h);
/* who may not fight whom: truces, and Safe Conduct */
const isSafe=(G,p)=>!!(G.safe&&G.safe.p===p&&G.safe.r===G.round);
const barred=(G,a,b)=>truced(G,a,b)||isSafe(G,a)||isSafe(G,b);
const unclaimed=(G,h)=>{const s=G.sys[h];return h!==LAMP&&!s.fl&&s.homeOf==null&&!s.w.some(w=>G.worlds[w].o>=0)};
/* one fleet a round sails free under Free Lanes */
const drifts=(G,p,h,mv)=>G.laws.includes('drift')&&!G.pl[p].st.drift&&unclaimed(G,h)&&mv.length===1;
const orderCost=(G,p)=>5+2*(G.pl[p].st.bo||0),capCost=(G,p)=>2*G.pl[p].cap;
/* what a shopping list of o orders and c steps of fleet limit comes to */
const spendCost=(G,p,o,c)=>{let n=0;for(let i=0;i<o;i++)n+=orderCost(G,p)+2*i;for(let i=0;i<c;i++)n+=2*(G.pl[p].cap+i);return n};
const spendable=(G,p)=>{const x=G.pl[p];return canPay(G,p,'voice',orderCost(G,p))||(x.cap<8&&canPay(G,p,'voice',capCost(G,p)))};
/* the three abilities a player chooses when to use */
const POWER={tallow:1,choir:1,marg:1};
const buyCost=w=>Math.max(2,w.f+w.v+2*w.w);
function powerTargets(G,p){const x=G.pl[p];if(!POWER[x.f]||x.st.pow)return[];
  if(x.f==='tallow')return G.worlds.map((w,i)=>i).filter(i=>{const w=G.worlds[i],y=G.sys[w.s];return w.o<0&&w.k!=='lamp'&&!y.dark&&!(y.fl&&y.fl.o!==p)&&(present(G,p,w.s)||NB[w.s].some(h=>present(G,p,h)))});
  if(x.f==='choir')return G.sys.filter(y=>y.fl&&y.fl.o!==p&&y.homeOf!==y.fl.o&&!y.lit.includes(y.fl.o)&&!truced(G,p,y.fl.o)&&G.sys.some(z=>dist(z.i,y.i)<=2&&present(G,p,z.i))).map(y=>y.i);
  return G.pl.map((_,i)=>i).filter(i=>i!==p&&G.pl[i].orders>x.orders&&!truced(G,p,i))}
function costOf(G,p,k){return k==='cathedral'&&G.pl[p].f==='relief'?8:k==='bastion'&&G.pl[p].f==='verdig'?3:U[k].cost}
function buildCost(G,p,u){let c=0;for(const k in u)c+=costOf(G,p,k)*u[k];if(!c)return 0;c=Math.ceil(c)+(G.laws.includes('study')?1:0)-(G.laws.includes('works')?1:0)-(has(G,p,'master')?3:0);return Math.max(0,c)}
function canPay(G,p,res,n){const x=G.pl[p];return res==='crowns'?x.crowns>=n:x[res]+x.crowns>=n}
function pay(G,p,res,n){const x=G.pl[p];if(res==='crowns'){x.crowns-=n;return}const a=Math.min(x[res],n);x[res]-=a;x.crowns-=n-a}
function gain(G,p,n,why){G.pl[p].glory+=n;note(G,'gain',{p,v:n,y:why});log(G,p,()=>`${nm(G,p)} gained ${n} glory from ${why}.`);if(G.pl[p].glory>=G.target&&G.win==null){G.win=p;G.phase='over'}}
const HARD={f:2,o:1};
function income(G,p){let f=0,v=0;for(const w of myWorlds(G,p)){if(w.dead===G.round+(G.phase==='dawn'?0:1)||G.sys[w.s].dark)continue;f+=w.f+(w.k==='kiln'&&G.laws.includes('kilns')?1:0);v+=w.v+(w.k==='tide'&&G.laws.includes('tides')?1:0)+(w.w>=4&&G.laws.includes('barrack')?1:0)}
  let c=1,o=3;if(has(G,p,'guild'))f+=2;if(has(G,p,'gardens'))v+=Math.floor(myWorlds(G,p).length/3);if(G.pl[p].f==='choir')v+=3;if(G.pl[p].f==='tallow')c+=2;if(has(G,p,'exchange'))c+=2;if(has(G,p,'second'))o+=2;
  if(G.pl[p].ai){if(G.level===2){f+=HARD.f;o+=HARD.o}if(G.level===0){f=Math.max(1,f-1)}}
  return {f,v,c,o}}
function canTech(G,p,t){if(has(G,p,t))return false;const T=TECH[t],s=T.s;if(T.f)return T.f===G.pl[p].f&&G.pl[p].tech.length>=T.l;if(has(G,p,'crib')&&G.pl.some((q,i)=>i!==p&&q.tech.includes(t)))return true;if(t==='plans'&&G.pl[p].f==='relief')return G.pl[p].tech.filter(x=>TECH[x].s==='arms').length+myWorlds(G,p).filter(w=>w.ac==='arms').length>=2-(G.laws.includes('leak')?1:0);return G.pl[p].tech.filter(x=>TECH[x].s===s).length+myWorlds(G,p).filter(w=>w.ac===s).length>=TECH[t].l-(t==='plans'&&G.laws.includes('leak')?1:0)}
const techCost=(G,n)=>n+(G.laws.includes('works')?1:0)-(G.laws.includes('study')?1:0);

/* steps from a system to every other, for player p */
function reach(G,p,from){
  const d={[from]:0},q=[from],ch=has(G,p,'charts');
  while(q.length){const h=q.shift(),s=G.sys[h];
    if(h!==from){if(s.k==='undertow'&&!has(G,p,'cold'))continue;if(s.fl&&s.fl.o!==p&&!ch)continue}
    const nb=nextTo(G,h);
    for(const n of nb){if(d[n]!=null)continue;if(G.sys[n].k==='squall'&&!ch)continue;d[n]=d[h]+1;q.push(n)}}
  return d}

/* what could sail from `from` to `to` */
function available(G,p,from,to){
  const s=G.sys[from];if(from===to||(s.lit.includes(p)&&!(s.fl&&s.fl.o===p&&s.fl.u.flag&&G.pl[p].f==='relief')))return null;
  const steps=reach(G,p,from)[to];if(steps==null)return null;
  const u={};if(s.fl&&s.fl.o===p)for(const k in s.fl.u){if(k==='warden')u.warden=(u.warden||0)+s.fl.u[k];else if(k==='skiff'&&!freeSkiff(G,p))u.skiff=s.fl.u.skiff;else if(moveOf(G,p,k)>=steps)u[k]=s.fl.u[k]}
  for(const w of s.w){const x=G.worlds[w];if(x.o===p&&x.w)u.warden=(u.warden||0)+x.w}
  const b=berths(G,p,u);if(!lodge(G,p,u))delete u.warden;if(!b&&!freeSkiff(G,p))delete u.skiff;
  if(!sum(u))return null;return {from,u,steps}}
function checkMoves(G,p,to,moves){
  if(moves.length){const s=G.sys[to],q=[s.fl?s.fl.o:-1,...s.w.map(w=>G.worlds[w].o)].find(q=>q>=0&&q!==p&&barred(G,p,q));if(q!=null)return truced(G,p,q)?`You have a truce with ${fac(G,q).n}.`:'Safe Conduct: no attacks between you this round.'}
  const all={},t=G.sys[to];if(t.fl&&t.fl.o===p)Object.assign(all,t.fl.u);
  for(const m of moves){const a=available(G,p,m.from,to);if(!a)return 'That fleet can’t reach this system.';
    for(const k in m.u)if((m.u[k]||0)>(a.u[k]||0))return 'Not enough units there.';
    if(!fits(G,p,m.u))return 'Not enough berths. Bring more Tenders or fewer passengers.';
    for(const k in m.u)if(m.u[k])add(all,k,m.u[k])}
  if(moves.some(m=>nShips(m.u)||m.u.skiff)&&size(G,p,all)>cap(G,p))return `Your fleet limit is ${cap(G,p)} per system. ${loose(G,p,all)?'Torches without a berth count.':'Torches in berths are free.'}`;
  return null}

/* ---------- battle odds (uses Math.random, never the game's own dice) ---------- */
const isF=(G,p,f)=>p>=0&&G.pl[p].f===f;
/* mirrors: ships facing the Noon flagship aim worse */
const glare=(Y)=>Y.m.dim&&Y.u.flag?1:0;
/* the Returned, attacking: Snuffers and their flagship fire before anybody else */
const isRet=(G,p)=>p>=0&&G.pl[p].f==='ret',darkBy=(G,h)=>NB[h].some(n=>G.sys[n].dark);
const canSnuff=(G,p,h)=>isRet(G,p)&&!G.pl[p].st.snuff&&h!==LAMP&&G.sys[h].homeOf==null&&G.sys[h].w.some(w=>G.worlds[w].o>=0&&G.worlds[w].o!==p)&&!G.sys[h].w.some(w=>G.worlds[w].o===p);
function modsFor(G,p,hex,def){const eyes=isRet(G,p)&&has(G,p,'eyes')&&darkBy(G,hex)?1:0;return {strike:isRet(G,p)&&!def?1:0,plus:def&&G.sys[hex].k==='undertow'?1:0,flak:p>=0&&has(G,p,'salvo')?[3,7]:[2,8],mirror:p>=0&&has(G,p,'mirror')?1:0,r1:p>=0?(has(G,p,'reading')?2:0):0,dead:p>=0&&has(G,p,'air')?2:0,clock:p>=0&&has(G,p,'clocks')?2:0,weld:p>=0&&has(G,p,'weld'),quorum:p>=0&&has(G,p,'quorum'),comma:p>=0&&has(G,p,'comma'),worn:worn(G,p),dim:isF(G,p,'noon'),mute:isF(G,p,'choir'),kin:isF(G,p,'ossuary'),dice:(k,lost)=>diceOf(G,p,k)+(k==='flag'&&lost&&isF(G,p,'ossuary')?lost:0),hit:k=>p>=0?hitOn(G,p,k)-(eyes&&k==='cutter'?1:0):U[k].hit}}
function takeHits(u,arm,n,plan){ // mutates u; arm={left,worn}; plan: the owner's choices, in order
  const lost={};let pi=0;const kill=k=>{add(u,k,-1);add(lost,k,1);arm.left=Math.min(arm.left,bigs(u,arm.worn));n--};arm.left=Math.min(arm.left,bigs(u,arm.worn));
  while(n>0){const w=plan&&plan[pi++];if(w==='sustain'&&arm.left>0){arm.left--;n--;arm.took=(arm.took||0)+1;continue}if(w&&u[w]){kill(w);continue}
    if(arm.left>0){arm.left--;n--;arm.took=(arm.took||0)+1;continue}
    const k=LOSS.find(k=>u[k]);if(!k)break;kill(k)}
  return lost}
const spaceOnly=u=>{const o={};for(const k of SPACE)if(u[k])o[k]=u[k];return o};
function roll(u,m,r,bonus,lost){const out=[];for(const k of SPACE)for(let i=0;i<(u[k]||0)*(m.dice?m.dice(k,lost):U[k].dice);i++){const v=r(),need=Math.max(2,m.hit(k)-m.plus-(bonus||0)-(k==='skiff'&&m.quorum&&u.skiff>=5?2:0));out.push({k,v,h:v>=need||v===10})}return out}
function simSpace(au,am,du,dm,n,bat,ah,dh){const r=()=>1+Math.floor(Math.random()*10);let win=0,left=0;
  for(let i=0;i<n;i++){const a=spaceOnly(au),d=spaceOnly(du),aa={left:Math.max(0,bigs(a,am.worn)-(ah||0)),worn:am.worn},da={left:Math.max(0,bigs(d,dm.worn)-(dh||0)),worn:dm.worn},na=nShips(a),nd=nShips(d);let ma=am.mirror,md=dm.mirror;
    let bh=0;for(let j=0;j<(bat||0);j++)if(r()>=6)bh++;takeHits(a,aa,bh);
    const f=(x,m,y)=>{let h=0;for(let j=0;j<(x.cutter||0)*m.flak[0];j++)if(r()>=m.flak[1])h++;return Math.min(h,y.skiff||0)};
    if(am.strike){let h=0;for(let i=0;i<(a.cutter||0);i++)for(let j=0;j<am.flak[0];j++)if(r()>=am.flak[1]){h++;break}for(let j=0;j<(a.flag?am.dice('flag',0):0);j++)if(r()>=am.hit('flag')+(dm.dim&&d.flag?1:0))h++;if(h&&md){h--;md=0}takeHits(d,da,h)}
    const fa=am.strike?0:f(a,am,d),fd=f(d,dm,a);if(fa)add(d,'skiff',-fa);if(fd)add(a,'skiff',-fd);
    const ck=(m,y,ar)=>{for(let j=0;j<m.clock;j++)if(r()>=5){const k=LOSS.find(k=>y[k]);if(k)add(y,k,-1)}};ck(am,d);ck(dm,a);
    let g=0;while(sum(a)&&sum(d)&&g++<40){const f1=g===1;let ha=roll(a,am,r,(f1?am.r1-dm.dead:0)-(dm.dim&&d.flag?1:0),na-nShips(a)).filter(x=>x.h).length,hd=roll(d,dm,r,(f1?dm.r1-am.dead:0)-(am.dim&&a.flag?1:0),nd-nShips(d)).filter(x=>x.h).length;
      if(ha&&md){ha--;md=0}if(hd&&ma){hd--;ma=0}takeHits(d,da,ha);takeHits(a,aa,hd);if(am.weld&&aa.left<bigs(a,am.worn))aa.left++;if(dm.weld&&da.left<bigs(d,dm.worn))da.left++}
    if(sum(a)){win++;left+=sum(a)}}
  return win/n}
function simGround(G,p,a,q,d,shell,n){const ha=groundHit(G,p,q,true),hd=groundHit(G,q,p,false),fa=freeShots(G,p,q),fd=freeShots(G,q,p);let w=0;const r=()=>1+Math.floor(Math.random()*10);
  for(let i=0;i<n;i++){let x=a,y=d;for(let j=0;j<shell;j++)if(r()>=6)y--;for(let j=0;j<Math.min(fa,x);j++)if(r()>=ha)y--;for(let j=0;j<Math.min(fd,Math.max(0,y));j++)if(r()>=hd)x--;let g=0;while(x>0&&y>0&&g++<60){let k=0,l=0;for(let j=0;j<x;j++)if(r()>=ha)k++;for(let j=0;j<y;j++)if(r()>=hd)l++;y-=k;x-=l}if(x>0&&y<=0)w++}
  return w/n}
const batDice=G=>G.laws.includes('twinned')?2:1;
const batteries=(G,h,p)=>!live(G,h)?0:G.sys[h].w.reduce((a,w)=>a+(G.worlds[w].o>=0&&G.worlds[w].o!==p?G.worlds[w].bat:0),0);
/* undamaged ships sail first; this is how many damaged ones go with a move */
function hurtOf(G,p,m){const f=G.sys[m.from].fl;if(!f||f.o!==p||!f.hurt)return 0;return Math.max(0,armour(G,p,m.u)-(armour(G,p,f.u)-f.hurt))}
function odds(G,p,to,moves,n=150,dl=[]){const s=G.sys[to];const u={};let ah=0;if(s.fl&&s.fl.o===p){Object.assign(u,s.fl.u);ah=s.fl.hurt||0}for(const m of moves){for(const k in m.u)add(u,k,m.u[k]);ah+=hurtOf(G,p,m)}
  const foe=s.fl&&s.fl.o!==p&&!dl.includes('quit'+s.fl.o)?s.fl:null,b=s.w.reduce((a,w)=>{const W=G.worlds[w];return a+(live(G,to)&&W.o>=0&&W.o!==p&&!dl.includes('mute'+W.o)?W.bat:0)},0);if(!foe&&!b)return 1;
  return simSpace(u,modsFor(G,p,to,false),foe?foe.u:{},modsFor(G,foe?foe.o:-1,to,true),n,b*batDice(G),ah,foe?foe.hurt||0:0)}

/* ---------- new game ---------- */
function newGame(opt){
  const G={v:5,one:1,seed:opt.seed??Math.floor(Math.random()*2**31),round:1,phase:'draft',target:opt.target||10,level:opt.level??1,auto:!!opt.auto,
    pl:[],sys:[],worlds:[],goals:[],vowDeck:[],gdeck:[],laws:[],motions:[],truce:{},grudge:{},log:[],first:0,harb:0,win:null};
  G.rng=G.seed|0;
  const n=(opt.rivals??3)+1;
  const men=opt.humans||[[0,opt.faction||'tallow']],mf=men.map(m=>m[1]),keys=shuffle(G,Object.keys(FACTIONS).filter(k=>opt.humans?!mf.includes(k):k!==opt.faction)).slice(0,n-men.length);
  const seats={3:[0,2,4],4:[0,2,3,5],5:[0,1,2,4,5],6:[0,1,2,3,4,5]}[n].map(i=>CORNERS[i]);
  const at=i=>men.find(m=>m[0]===i);[...Array(n).keys()].map(i=>at(i)?at(i)[1]:keys.shift()).forEach((f,i)=>G.pl.push({f,ai:!at(i)||G.auto,home:seats[i],forge:0,voice:0,crowns:2,orders:1,cap:f==='murmur'?4:3,glory:0,tech:[...FACTIONS[f].tech],gambits:[],vows:[],vowsDone:[],man:[],used:[],passed:false,st:{},relit:0}));
  G.names=shuffle(G,NAMES.slice());
  G.vowDeck=shuffle(G,Object.keys(VOWS));G.pl.forEach((p,i)=>{p.vows=G.vowDeck.splice(0,2)});
  const A=shuffle(G,Object.keys(GOALS).filter(k=>GOALS[k].pt===1)).slice(0,7),B=shuffle(G,Object.keys(GOALS).filter(k=>GOALS[k].pt===2));
  G.goalDeck=[...A,...B];G.goals=G.goalDeck.splice(0,2).map(id=>({id,by:[]}));
  G.motions=shuffle(G,Object.keys(MOTIONS));G.first=Math.floor(rnd(G)*n);
  G.sys=HEX.map((_,i)=>({i,k:'plain',w:[],fl:null,lit:[],dark:false}));
  mkWorld(G,LAMP,{n:'The Mother Lamp',k:'lamp',f:1,v:5,w:3});
  G.pl.forEach((p,i)=>{mkWorld(G,p.home,{n:FACTIONS[p.f].home,k:'home',f:5,v:3,o:i,home:true,homeOf:i});G.sys[p.home].homeOf=i;const st={...FACTIONS[p.f].start},w=G.worlds[G.sys[p.home].w[0]];w.w=st.warden;delete st.warden;w.yard=1;G.sys[p.home].fl={o:i,u:st}});
  if(opt.setup==='build'){dealTiles(G);log(G,-1,'Seven signatures were not enough. Lay out the galaxy, from the centre outwards.')}
  else{makeMap(G);begin(G)}
  return G}
function begin(G){G.pl.forEach((p,i)=>dawnIncome(G,i));startDraft(G);log(G,-1,'The Mother Lamp’s signal falters. Round 1 begins.')}
function mkWorld(G,s,w){G.worlds.push({n:'',k:'garden',f:0,v:0,ac:null,o:-1,w:0,yard:0,bat:0,s,...w});G.sys[s].w.push(G.worlds.length-1)}
/* the systems that make up a galaxy, apart from homes and the centre */
function tileSet(G,count){const kinds=[];for(let i=0;i<count;i++)kinds.push(i<2?'squall':i<4?'undertow':i<6?'well':i<10?'void':i<10+Math.ceil((count-10)*.55)?'one':'two');
  return kinds.map(k=>{const ws=[];const c=k==='one'?1:k==='two'?2:(k==='well'||k==='undertow')&&rnd(G)<.5?1:0;
      for(let j=0;j<c;j++){const tot=c===1?2+Math.floor(rnd(G)*3):1+Math.floor(rnd(G)*3);const f=Math.floor(rnd(G)*(tot+1));ws.push({k:['kiln','garden','tide'][Math.floor(rnd(G)*3)],f,v:tot-f,ac:rnd(G)<.24&&tot<4?Object.keys(SCHOOLS)[Math.floor(rnd(G)*4)]:null,w:tot>=4||rnd(G)<.22?1:0})}
      return {k,ws}})}
const tileVal=t=>t.k==='squall'?-1.5:t.k==='undertow'&&!t.ws.length?-.6:t.ws.reduce((a,w)=>a+w.f*1.1+w.v+1+(w.ac?.6:0),0)+(t.k==='well'?.5:0);
function putTile(G,h,c){const s=G.sys[h];s.k=['squall','undertow'].includes(c.k)?c.k:'plain';s.well=c.k==='well';for(const w of c.ws)mkWorld(G,h,{...w,n:G.names.pop()})}
function makeMap(G){
  const homes=G.pl.map(p=>p.home);let best=null;const spots=HEX.map((_,i)=>i).filter(i=>i!==LAMP&&!homes.includes(i));
  for(let t=0;t<250;t++){
    const set=shuffle(G,tileSet(G,spots.length)),cand=spots.map((h,i)=>({h,...set[i]}));const by={};cand.forEach(c=>by[c.h]=c);
    let bad=0;const sc=homes.map(h=>{let v=0;const n=NB[h];if(n.filter(x=>by[x]&&by[x].k==='squall').length>0)bad+=3;if(!n.some(x=>by[x]&&by[x].ws.length))bad+=6;
      for(const c of cand){const d=dist(h,c.h);if(d<=2)for(const w of c.ws)v+=(w.f*1.1+w.v+1)/(d===1?1:1.8)}return v});
    if(NB[LAMP].filter(x=>by[x].k==='squall').length>1)bad+=4;const wells=cand.filter(c=>c.k==='well');if(dist(wells[0].h,wells[1].h)<4)bad+=3;
    const score=(Math.max(...sc)-Math.min(...sc))+bad*2-Math.min(...sc)*.15;if(!best||score<best.score)best={score,by}}
  for(const h in best.by)putTile(G,+h,best.by[h])}
/* building the galaxy by hand: equal hands, laid ring by ring */
function dealTiles(G){const n=G.pl.length,free=HEX.map((_,i)=>i).filter(i=>i!==LAMP&&G.sys[i].homeOf==null);free.forEach(i=>G.sys[i].k='unset');
  const set=tileSet(G,free.length).map(t=>({...t,x:tileVal(t)+rnd(G)*.4})).sort((a,b)=>b.x-a.x);G.hands=G.pl.map(()=>[]);
  let i=0,dir=1;const ord=[...G.pl.keys()].map(k=>(G.first+k)%n);while(set.length>=n){const row=set.splice(0,n);(dir>0?ord:ord.slice().reverse()).forEach((p,j)=>G.hands[p].push(row[j]));dir=-dir}
  G.spare=set.map(({x,...t})=>t);G.hands.forEach(h=>h.forEach(t=>delete t.x));
  G.tq=[];const per=G.hands[0].length;for(let r=0;r<per;r++)G.tq.push(...(r%2?ord.slice().reverse():ord));G.phase='build'}
function tileSpots(G,t){const open=G.sys.filter(s=>s.k==='unset');if(!open.length)return[];const ring=Math.min(...open.map(s=>HEX[s.i].ring));let c=open.filter(s=>HEX[s.i].ring===ring).map(s=>s.i);
  if(t&&t.k==='squall'){const g=c.filter(h=>!NB[h].some(x=>G.sys[x].homeOf!=null||G.sys[x].k==='squall')&&!(NB[LAMP].includes(h)&&NB[LAMP].some(x=>G.sys[x].k==='squall')));return g}
  if(t&&t.k==='well'){const w=G.sys.find(s=>s.well);if(w){const g=c.filter(h=>dist(h,w.i)>=3);if(g.length)c=g}}return c}
function dawnIncome(G,p){const x=G.pl[p],i=income(G,p);x.forge=i.f+(x.keep||0);x.keep=0;x.voice=i.v;x.crowns+=i.c;x.orders+=i.o;if(has(G,p,'drill')&&ownsHome(G,p))addWardens(G,p,1);if(has(G,p,'spares')&&ownsHome(G,p)){const s=G.sys[x.home];if(!s.fl||s.fl.o===p){s.fl=s.fl||{o:p,u:{}};add(s.fl.u,'skiff',1);if(size(G,p,s.fl.u)>cap(G,p))add(s.fl.u,'skiff',-1);if(!sum(s.fl.u))s.fl=null}}
  if(x.f==='murmur'&&x.st.skl&&ownsHome(G,p)){const s=G.sys[x.home];if(!s.fl||s.fl.o===p){s.fl=s.fl||{o:p,u:{}};for(let i=x.st.skl;i>0;i--){add(s.fl.u,'skiff',1);if(size(G,p,s.fl.u)>cap(G,p)){add(s.fl.u,'skiff',-1);break}}if(!sum(s.fl.u))s.fl=null}}if(has(G,p,'growth'))myWorlds(G,p).sort((a,b)=>a.w-b.w).slice(0,3).forEach(w=>settle(w,1));
  for(const k of x.back||[])if(ownsHome(G,p)){const s=G.sys[x.home];if(!s.fl||s.fl.o===p){s.fl=s.fl||{o:p,u:{}};if(size(G,p,s.fl.u)<cap(G,p)&&(k!=='flag'||!hasFlag(G,p)))add(s.fl.u,k,1)}}x.back=[];
  {const s=G.sys.find(s=>s.fl&&s.fl.o===p&&s.fl.u.flag);if(s){const u=s.fl.u;if(x.f==='murmur')for(let i=0;i<1;i++){add(u,'skiff',1);if(size(G,p,u)>cap(G,p)){add(u,'skiff',-1);break}}if(x.f==='thorn'){add(u,'warden',1);if(!fits(G,p,u))add(u,'warden',-1)}}}
  if(x.owe){x.crowns=Math.max(0,x.crowns-x.owe);x.owe=0}if(x.gambits.length<6)draw(G,p,1)}
function draw(G,p,n){for(let i=0;i<n;i++){if(!G.gdeck.length)G.gdeck=shuffle(G,Object.keys(GAMBITS).flatMap(k=>[k,k]));if(G.pl[p].gambits.length<7)G.pl[p].gambits.push(G.gdeck.pop())}}
function drawVow(G,p){if(G.pl[p].vows.length<4&&G.vowDeck.length){G.pl[p].vows.push(G.vowDeck.pop());return true}return false}
/* Term Limits: not the one you had last round, unless there's nothing else */
const mayTake=(G,p)=>{if(!G.laws.includes('terms'))return G.pool;const o=G.pool.filter(m=>!(G.pl[p].last||[]).includes(m));return o.length?o:G.pool};
function startDraft(G){G.pl.forEach(p=>{p.last=p.man||[]});G.held=G.held&&G.held.p===G.first?{p:G.first,n:G.held.n+1}:{p:G.first,n:1};const n=G.pl.length,per=n<=3?2:1;G.pool=byTurn(Object.keys(MANDATES).map(Number));G.bonus=G.bonus||{};G.pl.forEach(p=>{p.man=[];p.used=[];p.passed=false;p.st={}});
  G.dq=[];for(let r=0;r<per;r++){const o=[...Array(n).keys()].map(i=>(G.first+i)%n);G.dq.push(...(r%2?o.reverse():o))}G.phase='draft'}

/* ---------- deals over one campaign ---------- */
/* Lighthouse Guns that can reach a fleet sailing into to, by owner */
function gunsOn(G,p,to){const o=new Map();if(has(G,p,'codes')||G.sys[to].dark)return o;for(const h of NB[to]){if(G.sys[h].dark||!live(G,h))continue;for(const wi of G.sys[h].w){const w=G.worlds[wi];if(w.o<0||w.o===p||!w.bat||!has(G,w.o,'light')||truced(G,p,w.o))continue;const n=w.bat-(w.shot||0);if(n>0){if(!o.has(w.o))o.set(w.o,[]);o.get(w.o).push([wi,n])}}}return o}
const ownersAt=(G,h)=>{const s=G.sys[h],o=new Set(s.w.map(w=>G.worlds[w].o));if(s.fl)o.add(s.fl.o);o.delete(-1);return o};
const sore=(G,p,q)=>Math.min(3,Math.floor((G.grudge[q+'-'+p]||0)/2))+(G.pl[p].glory-G.pl[q].glory>=4?1:0);
/* what p has to pay q: a bystander to hold their guns, the people under attack to hold their Batteries, or to leave */
function bribe(G,p,q,k,to,n,dw){if(k==='quit'){const v=SPACE.reduce((a,z)=>a+(G.sys[to].fl.u[z]||0)*U[z].cost,0);return Math.min(14,Math.max(5,Math.round(3+v*(.2+.6*dw))+sore(G,p,q)))}return (k==='mute'||ownersAt(G,to).has(q)?3+2*n:1+n)+sore(G,p,q)}
/* everything p could ask for while planning this campaign, with a price, or the reason they won't */
const SURE='think they’ll win';
function dealsFor(G,p,to,mv){const s=G.sys[to],L=[],u={};for(const m of mv)for(const k in m.u)add(u,k,m.u[k]);const orbit=s.fl&&s.fl.o===p,sail=nShips(u)+(u.skiff||0)>0;if(!sail&&!orbit)return L;
  const no=q=>G.pl[q].ai&&!willTruce(G,p,q)?'won’t take your money':'',f=s.fl&&s.fl.o!==p?s.fl:null;
  if(sail)for(const[q,g]of gunsOn(G,p,to)){const n=g.reduce((a,z)=>a+z[1],0);L.push({k:'hold',q,n,c:bribe(G,p,q,'hold',to,n),no:no(q)})}
  if(!has(G,p,'codes')&&live(G,to)){const b={};for(const w of s.w){const W=G.worlds[w];if(W.o>=0&&W.o!==p&&W.bat)b[W.o]=(b[W.o]||0)+W.bat}for(const q in b)L.push({k:'mute',q:+q,n:b[q],c:bribe(G,p,+q,'mute',to,b[q]),no:no(+q)})}
  if(f&&sail){const q=f.o,dw=1-odds(G,p,to,mv,160),mine=s.homeOf===q||(to===LAMP&&lampOwner(G)===q);L.push({k:'quit',q,dw,c:bribe(G,p,q,'quit',to,0,dw),no:!escapes(G,q,to,f.u).length?'have nowhere to go':G.pl[q].ai&&mine?'won’t leave this system for any money':no(q)||(G.pl[q].ai&&dw>.65?SURE:'')})}
  return L}

/* ---------- the running game ---------- */
class Game{
  constructor(G,agent,hooks={}){this.G=G;this.agent=agent;this.h=hooks;this.stop=false}
  a(p){return this.G.pl[p].ai?AI:this.agent}
  /* two people deciding at once, each on their own screen */
  async both(p,q,f,g){if(this.agent.par&&!this.G.pl[p].ai&&q>=0&&!this.G.pl[q].ai)return Promise.all([f(),g()]);const a=await f();if(this.stop)return[];return[a,await g()]}
  async say(p,t,h){t=tell(this.G,t);log(this.G,p,t,h);if(this.h.event)await this.h.event({p,t,h})}
  async run(){while(!this.stop&&this.G.phase!=='over'){if(this.h.checkpoint)this.h.checkpoint(this.G);await this.step()}if(!this.stop&&this.h.checkpoint)this.h.checkpoint(this.G);if(!this.stop&&this.h.over)this.h.over(this.G)}
  async step(){const G=this.G;if(G.phase==='build')return this.build_();
    if(G.phase==='draft')return this.draft();if(G.phase==='spend')return this.spend();if(G.phase==='act')return this.act();if(G.phase==='dusk')return this.dusk();if(G.phase==='conclave')return this.conclave();if(G.phase==='dawn')return this.dawn()}
  async build_(){const G=this.G;if(!G.tq.length){G.sys.filter(s=>s.k==='unset').forEach(s=>{const t=G.spare.shift()||{k:'void',ws:[]};putTile(G,s.i,t)});delete G.hands;delete G.spare;delete G.tq;begin(G);return}
    const p=G.tq[0],H=G.hands[p];if(!H.some(t=>tileSpots(G,t).length)){const h=tileSpots(G)[0];putTile(G,h,{k:'void',ws:H.shift().ws});G.tq.shift();return}
    const a=await this.a(p).tile(G,p);if(this.stop||!a)return;const t=H[a.i];if(!t||!tileSpots(G,t).includes(a.h))return;H.splice(a.i,1);G.tq.shift();putTile(G,a.h,t);await this.say(p,()=>`${nm(G,p)} placed ${place(G,a.h)}.`,a.h)}
  async draft(){const G=this.G;if(!G.dq.length){
      for(const m of G.pool)G.bonus[m]=(G.bonus[m]||0)+(G.laws.includes('idle')?2:1);
      G.order=[...G.pl.keys()].sort((a,b)=>turnNo(G.pl[a])-turnNo(G.pl[b]));G.turn=0;G.phase='spend';return}
    const p=G.dq[0],open=mayTake(G,p);let m=await this.a(p).draft(G,p,open);if(this.stop)return;if(!open.includes(m))m=open[0];G.dq.shift();G.pool=G.pool.filter(x=>x!==m);G.pl[p].man.push(m);
    const b=G.bonus[m]||0;G.pl[p].crowns+=b;G.bonus[m]=0;await this.say(p,()=>`${nm(G,p)} took the ${MANDATES[m].n} mandate${b?` and its ${b} scrip`:''}.`)}
  /* Voice buys orders and fleet limit once a round, before the first turn. Everybody decides at the same time. */
  async spend(){const G=this.G,L=G.order.filter(p=>spendable(G,p)),get=p=>this.a(p).spend(G,p),got=new Map(),men=L.filter(p=>!G.pl[p].ai);
    for(const p of L)if(G.pl[p].ai)got.set(p,await get(p));
    if(this.agent&&this.agent.par&&men.length>1)(await Promise.all(men.map(get))).forEach((v,i)=>got.set(men[i],v));else for(const p of men){got.set(p,await get(p));if(this.stop)return}
    if(this.stop)return;G.phase='act';
    for(const p of L){const x=G.pl[p],v=got.get(p)||{};let o=0,c=0;while(o<(v.o||0)&&canPay(G,p,'voice',orderCost(G,p))){pay(G,p,'voice',orderCost(G,p));x.orders++;x.st.bo=(x.st.bo||0)+1;o++}
      while(c<(v.c||0)&&x.cap<8&&canPay(G,p,'voice',capCost(G,p))){pay(G,p,'voice',capCost(G,p));x.cap++;c++}
      if(o||c){const t=[o?`bought ${o>1?o+' orders':'an order'}`:'',c?`raised THEIR fleet limit to ${cap(G,p)}`:''].filter(Boolean).join(' and ');await this.say(p,()=>`${nm(G,p)} ${t.replace('THEIR',nm(G,p)==='You'?'your':'their')}.`);if(this.stop)return}}}
  async act(){const G=this.G;if(G.pl.every(p=>p.passed)){if(G.laws.includes('staff'))for(const w of G.worlds)if(w.o>=0&&!w.home&&!w.w){const q=w.o;w.o=-1;w.yard=0;w.bat=0;await this.say(q,()=>`${nm(G,q)} lost ${w.n}. There was nobody there.`,w.s);if(this.stop)return}if(G.laws.includes('escort'))for(let p=0;p<G.pl.length;p++)for(const h of alone(G,p)){const k=listU(G.sys[h].fl.u);G.sys[h].fl=null;await this.say(p,()=>`${nm(G,p)} lost ${k}, left alone at ${place(G,h)}.`,h);if(this.stop)return}G.phase='dusk';G.dskq=[...G.order];if(G.shut===G.round)log(G,-1,'The Conclave is closed for scoring this round.');return}
    const p=G.order[G.turn%G.order.length];if(G.pl[p].passed){G.turn++;return}
    if(G.pl[p].ai&&!G.auto)for(const me of humans(G)){await this.approach(p,me);if(this.stop)return}
    let a=await this.a(p).turn(G,p);if(this.stop)return;
    if(G.pl[p].ai){const k=G.round+':'+G.turn+':'+JSON.stringify(a);this.rep=this.last===k?(this.rep||0)+1:0;this.last=k;if(this.rep>4){const m=G.pl[p].man.find(m=>!G.pl[p].used.includes(m));a=m?{t:'mandate',id:m}:{t:'pass'}}}const again=await this.doAction(p,a);if(this.stop||G.phase==='over')return;if(!again){if(this.h.settle&&!G.pl[p].ai){await this.h.settle(p);if(this.stop)return}G.turn++}}
  async doAction(p,a){const G=this.G,x=G.pl[p];delete x.st.no;
    if(a.t==='pass'){if(x.used.length<x.man.length)return true;x.passed=true;await this.say(p,()=>`${nm(G,p)} passed for the round.`);return false}
    if(a.t==='power'){await this.power(p,a.v);return true}
    if(a.t==='sic'){if(x.crowns>=3&&a.q!==a.at&&a.at!==p){x.crowns-=3;G.pl[a.q].crowns+=3;G.grudge[a.q+'-'+a.at]=(G.grudge[a.q+'-'+a.at]||0)+5;await this.say(p,()=>`${nm(G,p)} paid ${fac(G,a.q).n} to turn on ${nm(G,a.at)==='You'?'you':fac(G,a.at).n}.`)}return true}
    /* another person has to agree to a truce */
    if(a.t==='truce'&&!G.pl[a.q].ai){if(a.q===p||truced(G,p,a.q)||(x.st.pact||0)>1)return true;x.st.pact=(x.st.pact||0)+1;const yes=await this.agent.offer(G,{t:'pact',p,to:a.q});if(this.stop)return true;if(yes)G.truce[p+'-'+a.q]=truceTo(G);const you=q=>nm(G,q)==='You'?'you':fac(G,q).n;await this.say(yes?p:a.q,yes?()=>`${nm(G,p)} signed a truce with ${you(a.q)} until the end of round ${truceTo(G)}.`:()=>`${nm(G,a.q)} turned down a truce with ${you(p)}.`);return true}
    if(a.t==='sic'&&!G.pl[a.q].ai)return true;
    if(a.t==='truce'&&!willTruce(G,p,a.q))return true;
    if(a.t==='truce'){const c=truceCost(G,p,a.q);if(x.crowns>=c){x.crowns-=c;G.pl[a.q].crowns+=c;G.truce[p+'-'+a.q]=truceTo(G);G.grudge[a.q+'-'+p]=0;await this.say(p,()=>`${nm(G,p)} signed a truce with ${fac(G,a.q).n} until the end of round ${truceTo(G)}.`)}return true}
    if(a.t==='break'){if(!G.laws.includes('outs')||!truced(G,p,a.q)||x.glory<1)return true;x.glory--;delete G.truce[p+'-'+a.q];delete G.truce[a.q+'-'+p];G.grudge[a.q+'-'+p]=(G.grudge[a.q+'-'+p]||0)+5;await this.say(p,()=>`${nm(G,p)} broke the truce with ${nm(G,a.q)==='You'?'you':fac(G,a.q).n}, for 1 glory.`);return true}
    if(a.t==='gambit'){await this.gambit(p,a);return true}
    if(a.t==='mandate'){if(!x.man.includes(a.id)||x.used.includes(a.id))return true;x.used.push(a.id);await this.mandate(p,a.id);return false}
    if(a.t==='campaign'){const s=G.sys[a.hex];if((x.orders<1&&!drifts(G,p,a.hex,a.moves))||s.lit.includes(p)||checkMoves(G,p,a.hex,a.moves))return true;
      if(s.fl&&s.fl.o!==p&&barred(G,p,s.fl.o))return true;
      const dl={hold:new Set(),mute:new Set(),quit:null};
      if(a.deals&&a.deals.length){const L=dealsFor(G,p,a.hex,a.moves).map(d=>{const z=a.deals.find(z=>z.k===d.k&&z.q===d.q);return z&&(!d.no||d.no===SURE)&&z.c>=d.c-3?{...d,c:z.c}:null}).filter(Boolean),c=L.reduce((t,d)=>t+d.c,0);if(c>x.crowns)return true;
        for(const d of L)if(!G.pl[d.q].ai){if((x.st.ask||0)>=2)return true;x.st.ask=(x.st.ask||0)+1;const yes=await this.agent.offer(G,{t:d.k,p,to:d.q,h:a.hex,c:d.c,n:d.n,ask:1});if(this.stop)return;if(!yes){x.st.no=d.q;await this.say(d.q,()=>`${nm(G,d.q)} turned down ${nm(G,p)==='You'?'your':fac(G,p).n+'’s'} money.`);return true}}
        for(const d of L){this.paid(p,d.q,d.c);if(d.k==='quit')dl.quit=d.q;else dl[d.k].add(d.q);await this.say(p,()=>`${nm(G,p)} paid ${nm(G,d.q)==='You'?'you':fac(G,d.q).n} ${d.c} scrip to ${d.k==='quit'?'leave':d.k==='mute'?`hold ${nm(G,d.q)==='You'?'your':'their'} Batteries’ fire at`:`hold ${nm(G,d.q)==='You'?'your':'their'} Lighthouse Guns’ fire at`} ${place(G,a.hex)}.`,a.hex);if(this.stop)return}}
      await this.campaign(p,a.hex,a.moves,dl);if(has(G,p,'twin')&&!x.st.twin&&G.phase!=='over'){x.st.twin=1;return true}return false}
    return true}
  paid(p,q,c){this.G.pl[p].crowns-=c;this.G.pl[q].crowns+=c}
  /* a computer on its way in offers money. People are only interrupted once a round by each of them. */
  async tempt(p,q,k,to,n,o){const G=this.G,x=G.pl[p],y=G.pl[q];if(!x.ai||x.st.lure)return false;const dw=o.dw||0,c=bribe(G,p,q,k,to,n,dw);if(x.crowns<c+(y.ai?2:0)||rnd(G)>(k==='quit'?.4:.45))return false;
    if(y.ai){if(!willTruce(G,p,q)||rnd(G)<.35)return false}else{x.st.lure=1;if(!await this.agent.offer(G,{t:k,p,to:q,h:to,c,n,dw,u:o.u}))return false;if(this.stop)return false}
    this.paid(p,q,c);await this.say(p,()=>`${nm(G,p)} paid ${nm(G,q)==='You'?'you':fac(G,q).n} ${c} scrip to ${k==='quit'?'leave':`hold ${nm(G,q)==='You'?'your':'their'} fire at`} ${place(G,to)}.`,to);return true}
  /* the paid-off fleet goes */
  async withdraw(q,to){const G=this.G,s=G.sys[to],o=escapes(G,q,to,s.fl.u);if(!o.length)return;let h=o[0];if(o.length>1&&!G.pl[q].ai){h=await this.a(q).choose(G,q,'flee',o);if(this.stop)return;if(!o.includes(h))h=o[0]}this.flee({u:s.fl.u,hurt:s.fl.hurt||0},to,q,h);await this.say(q,()=>`${nm(G,q)} withdrew to ${place(G,h)}.`,h)}
  async power(p,v){const G=this.G,x=G.pl[p];if(!powerTargets(G,p).includes(v))return;
    if(x.f==='tallow'){const w=G.worlds[v],c=buyCost(w);if(x.crowns<c)return;x.crowns-=c;w.o=p;x.st.pow=1;await this.say(p,()=>`${nm(G,p)} bought ${w.n} for ${c} scrip.`,w.s)}
    if(x.f==='choir'){const y=G.sys[v],o=y.fl.o;y.lit.push(o);x.st.pow=1;G.grudge[o+'-'+p]=(G.grudge[o+'-'+p]||0)+2;await this.say(p,()=>`${nm(G,p)} silenced ${nm(G,o)==='You'?'your':fac(G,o).n+'’s'} fleet at ${place(G,v)} until dawn.`,v)}
    if(x.f==='marg'){G.pl[v].orders--;x.orders++;x.st.pow=1;G.grudge[v+'-'+p]=(G.grudge[v+'-'+p]||0)+1;await this.say(p,()=>`${nm(G,p)} edited an order away from ${nm(G,v)==='You'?'you':fac(G,v).n}.`)}}
  /* a rival opens talks with the person playing */
  async approach(p,me){const G=this.G,x=G.pl[p],y=G.pl[me],K=me===humans(G)[0]?G:((G.talks=G.talks||{})[me]=G.talks[me]||{});K.talk=K.talk||{r:0,n:0,by:{}};if(K.talk.r!==G.round)K.talk={r:G.round,n:0,by:{}};const talk=K.talk;
    if(talk.n>=2||talk.by[p]||G.round<2&&rnd(G)<.6)return;let o=null;const tr=truced(G,p,me);
    const near=G.sys.filter(s=>s.fl&&s.fl.o===me&&nShips(s.fl.u)>=2&&NB[s.i].some(h=>G.sys[h].homeOf===p||G.sys[h].w.some(w=>G.worlds[w].o===p)));
    const mine=G.sys.filter(s=>s.fl&&s.fl.o===p).reduce((a,s)=>a+nShips(s.fl.u),0),his=G.sys.filter(s=>s.fl&&s.fl.o===me).reduce((a,s)=>a+nShips(s.fl.u),0),R0=rnd(G),sign=willTruce(G,me,p);
    if(!tr&&sign&&near.length&&R0<.5)o={t:'warn',h:near[0].i};
    else if(!tr&&sign&&mine<his*.75&&R0<.45)o={t:'peace',c:Math.min(x.crowns,2)};
    else if(!tr&&sign&&mine>his*1.35&&y.crowns>=3&&R0<.3)o={t:'tribute',c:Math.min(4,Math.max(2,Math.floor(y.crowns/2)))};
    else if(R0<.26&&x.crowns>=3&&y.forge>=4)o=y.forge>=6&&rnd(G)<.5?{t:'buyforge',f:5,c:3}:{t:'buyforge',f:4,c:2};
    else if(R0<.4&&x.forge>=4&&y.crowns>=2)o=x.forge>=7&&y.crowns>=4&&rnd(G)<.5?{t:'sellforge',f:6,c:4}:{t:'sellforge',f:3,c:2};
    else if(R0<.5&&x.gambits.length&&y.crowns>=2)o={t:'card',id:x.gambits[0],c:2};
    if(!o)return;o.p=p;o.to=me;talk.n++;talk.by[p]=1;const yes=await this.agent.offer(G,o);if(this.stop)return;const g=p+'-'+me,T=()=>{G.truce[me+'-'+p]=truceTo(G);G.grudge[g]=0};
    if(o.t==='warn'){if(yes){T();await this.say(me,()=>`${nm(G,me)} signed a truce with ${fac(G,p).n}.`)}else{G.grudge[g]=(G.grudge[g]||0)+3;await this.say(p,`${fac(G,p).n} will remember that.`)}}
    if(o.t==='peace'&&yes){x.crowns-=o.c;y.crowns+=o.c;T();await this.say(me,()=>`${nm(G,me)} signed a truce with ${fac(G,p).n}.`)}
    if(o.t==='tribute'){if(yes){y.crowns-=o.c;x.crowns+=o.c;T();await this.say(me,()=>`${nm(G,me)} paid ${fac(G,p).n} ${o.c} scrip to stay away.`)}else{G.grudge[g]=(G.grudge[g]||0)+4;await this.say(p,`${fac(G,p).n} took the refusal badly.`)}}
    if(o.t==='buyforge'&&yes){y.forge-=o.f;x.forge+=o.f;x.crowns-=o.c;y.crowns+=o.c}
    if(o.t==='sellforge'&&yes){x.forge-=o.f;y.forge+=o.f;y.crowns-=o.c;x.crowns+=o.c}
    if(o.t==='card'&&yes){x.gambits.splice(x.gambits.indexOf(o.id),1);y.gambits.push(o.id);y.crowns-=o.c;x.crowns+=o.c}
    if(yes&&['buyforge','sellforge','card'].includes(o.t)){G.grudge[g]=Math.max(0,(G.grudge[g]||0)-1);log(G,me,()=>`${nm(G,me)} traded with ${fac(G,p).n}.`)}}
  /* anyone holding Not Today may stop a gambit as it is played */
  async nope(p,id,at){const n=await this.nope_(p,id,at);if(this.stop)return true;await this.pickUp(p,id);return this.stop?true:n}
  async pickUp(p,id){const G=this.G;for(let q=0;q<G.pl.length;q++){const y=G.pl[q];if(q===p||!has(G,q,'left')||y.st.left||y.gambits.length>=7)continue;const yes=await this.a(q).react(G,q,'left',{p,id});if(this.stop)return;if(yes){y.st.left=1;y.gambits.push(id);await this.say(q,()=>`${nm(G,q)} picked up ${GAMBITS[id].n}.`)}}}
  async nope_(p,id,at){const G=this.G;for(let i=1;i<G.pl.length;i++){const q=(p+i)%G.pl.length,y=G.pl[q];if(!y.gambits.includes('nope'))continue;const yes=await this.a(q).react(G,q,'nope',{p,id,at});if(this.stop)return true;if(yes){y.gambits.splice(y.gambits.indexOf('nope'),1);await this.say(q,()=>`${nm(G,q)} played Not Today, and cancelled ${nm(G,p)==='You'?'your':fac(G,p).n+'’s'} ${GAMBITS[id].n}.`);return true}}return false}
  async gambit(p,a){const G=this.G,x=G.pl[p],i=x.gambits.indexOf(a.id);if(i<0)return;const g=GAMBITS[a.id];if(g.k!=='turn')return;
    if(a.id==='pinch'){const s=G.sys[a.hex];if(!s||!s.lit.includes(p))return}
    if(a.id==='rats'){const s=G.sys[a.hex];if(!s||!s.fl||s.fl.o===p||!['hauler','lancer','cutter'].some(k=>s.fl.u[k]))return}
    if(a.id==='dead'){const w=G.worlds[a.w];if(!w||w.o<0||w.o===p)return}
    if(a.id==='purse'&&a.v!=='gain'&&!(G.pl[a.v]&&a.v!==p))return;if(a.id==='quiet'&&!quietTo(G,p).includes(a.w))return;if(a.id==='power'&&!cutAt(G,p).includes(a.hex))return;if(a.id==='leave'&&!lightAt(G,p).includes(a.hex))return;if(a.id==='heart'&&(!x.vows.includes(a.v)||!G.vowDeck.length))return;
    x.gambits.splice(i,1);if(await this.nope(p,a.id,a))return;let t='',h=a.hex;const bear=q=>{G.grudge[q+'-'+p]=(G.grudge[q+'-'+p]||0)+1};
    if(a.id==='pinch'){const s=G.sys[a.hex];s.lit=s.lit.filter(q=>q!==p)}
    if(a.id==='rats'){const s=G.sys[a.hex],q=s.fl.o,k=['hauler','lancer','cutter'].find(k=>s.fl.u[k]);add(s.fl.u,k,-1);this.tidy(a.hex);bear(q);t=()=>` ${nm(G,q)} lost 1 ${U[k].n}.`}
    if(a.id==='dead'){const w=G.worlds[a.w];w.dead=G.round+1;h=w.s;bear(w.o);t=` ${w.n} will produce nothing next dawn.`}
    if(a.id==='purse'){if(a.v==='gain'){x.crowns+=3;t=' That’s 3 scrip.'}else{const c=Math.min(2,G.pl[a.v].crowns);G.pl[a.v].crowns-=c;x.crowns+=c;bear(a.v);t=()=>` That took ${c} scrip from ${nm(G,a.v)==='You'?'you':fac(G,a.v).n}.`}}
    if(a.id==='spare'){if(a.v==='forge')x.forge+=4;else if(a.v==='voice')x.voice+=4;else x.orders++}
    if(a.id==='gang')addWardens(G,p,2);
    if(a.id==='power'){const o=new Set(G.sys[a.hex].w.map(w=>G.worlds[w]).filter(w=>w.bat&&w.o>=0&&w.o!==p).map(w=>w.o));G.sys[a.hex].cut=G.round;o.forEach(bear);t=` The Batteries at ${place(G,a.hex)} can’t fire until dawn.`}
    if(a.id==='leave'){const s=G.sys[a.hex],put=s.put;s.dark=false;delete s.put;if(!put){x.crowns+=2;x.relit++}t=` The sun at ${place(G,a.hex)} came back on${put?'':', with 2 scrip'}.`}
    if(a.id==='heart'){x.vows=x.vows.filter(v=>v!==a.v);x.vows.push(G.vowDeck.pop());G.vowDeck.unshift(a.v)}
    if(a.id==='quiet'){const w=G.worlds[a.w],b=quietFrom(G,p,w.s);h=w.s;let n=Math.min(2,b.n),k=n;const f=G.sys[b.h].fl;if(f&&f.o===p&&f.u.warden){const z=Math.min(k,f.u.warden);add(f.u,'warden',-z);k-=z}for(const y of G.sys[b.h].w.map(i=>G.worlds[i]).filter(y=>y.o===p).sort((c,d)=>d.w-c.w)){const z=Math.min(k,y.w);y.w-=z;k-=z}this.tidy(b.h);
      await this.say(p,()=>`${nm(G,p)} played ${g.n}. ${n} Keeper${n>1?'s':''} went down to ${w.n} in the night.`,h);if(this.stop)return;const back={};await this.assault(p,h,a.w,n,back);if(this.stop)return;if(back.warden){const y=G.sys[b.h].w.map(i=>G.worlds[i]).find(y=>y.o===p);if(y)settle(y,back.warden)}this.tidy(h);return}
    await this.say(p,()=>`${nm(G,p)} played ${g.n}.${typeof t==='function'?t():t}`,h)}
  /* ----- mandates ----- */
  async mandate(p,id){const G=this.G,x=G.pl[p],me=this.a(p);await this.say(p,()=>`${nm(G,p)} used the ${MANDATES[id].n} mandate.`);
    if(id===1){draw(G,p,2);G.first=p;G.harb=1}
    if(id===2){x.orders+=2;const L=pressed(G,p),q=L.length?await me.envoy(G,p,L):null;if(this.stop)return;
      if(q==null||!L.includes(q)){if(x.cap<8){x.cap++;log(G,p,()=>`${nm(G,p)} raised ${nm(G,p)==='You'?'your':'their'} fleet limit to ${cap(G,p)}.`)}}
      else{const y=G.pl[q],give=y.orders>0&&await this.a(q).ultimatum(G,q,p)==='order';if(this.stop)return;
        if(give){y.orders--;x.orders++;G.grudge[p+'-'+q]=(G.grudge[p+'-'+q]||0)+1;await this.say(p,()=>`${nm(G,q)} refused a truce with ${nm(G,p)==='You'?'you':fac(G,p).n}, and handed over an order.`)}
        else{G.truce[p+'-'+q]=truceTo(G);await this.say(p,()=>`${nm(G,q)} signed a truce with ${nm(G,p)==='You'?'you':fac(G,p).n} until the end of round ${truceTo(G)}. It was that or an order.`)}if(this.stop)return}}
    if(id===3){x.crowns+=5;const got={order:0,gambit:0,keep:0};
      for(let n=0;n<40&&(stall(G,p).length||got.gambit);n++){const c=await me.market(G,p,{...got});if(this.stop)return;if(!c||!stall(G,p).includes(c.t)||(c.t==='keep'&&!roomy(G,p).includes(c.w)))break;
        x.crowns-=STALL[c.t];got[c.t]++;if(c.t==='order')x.orders++;if(c.t==='gambit')draw(G,p,1);if(c.t==='keep')settle(G.worlds[c.w],2)}
      const B=[got.order&&(got.order>1?got.order+' orders':'an order'),got.gambit&&(got.gambit>1?got.gambit+' gambits':'a gambit'),got.keep&&got.keep*2+' Keepers'].filter(Boolean);
      if(B.length)await this.say(p,()=>`${nm(G,p)} bought ${andList(B)} on the black market.`);if(this.stop)return}
    if(id===4){let w=await me.place(G,p,'yard'),shut=null;if(this.stop)return;if(w!=null&&yardsOf(G,p).length>=MAXY){const o=yardsOf(G,p).filter(i=>!G.worlds[i].home);shut=o.length>1?await me.choose(G,p,'close',o):o[0];if(this.stop)return;if(!o.includes(shut))w=null;else{G.worlds[shut].yard=0;log(G,p,()=>`${nm(G,p)} closed the Yard on ${G.worlds[shut].n}.`)}}
      if(w!=null){G.worlds[w].yard=1;log(G,p,()=>`${nm(G,p)} raised a Yard on ${G.worlds[w].n}.`)}w=await me.place(G,p,'battery');if(w!=null){G.worlds[w].bat++;log(G,p,()=>`${nm(G,p)} raised a Battery on ${G.worlds[w].n}.`)}}
    if(id===5){const L=G.sys.map((_,h)=>h).filter(h=>G.sys[h].lit.includes(p)),h=L.length?await me.refit(G,p,L):null;if(this.stop)return;if(h!=null&&L.includes(h)){const s=G.sys[h];s.lit=s.lit.filter(q=>q!==p);x.orders++;await this.say(p,()=>`${nm(G,p)} switched off ${nm(G,p)==='You'?'your':'their'} light at ${place(G,h)}, and took the order back.`,h);if(this.stop)return}else{x.forge+=3;await this.freeBuild(p)}}
    if(id===6){await this.research(p,0);if([...Object.keys(TECH)].some(t=>canTech(G,p,t))&&canPay(G,p,'forge',techCost(G,5)))await this.research(p,techCost(G,5))}
    if(id===7){drawVow(G,p);const o=G.goals.filter(g=>canScore(G,p,g.id)&&!g.by.includes(p)).map(g=>g.id);if(o.length){const g=await me.score(G,p,o,'public');if(g)this.score(p,g)}if(lampOwner(G)===p&&G.phase!=='over')gain(G,p,1,'keeping the Mother Lamp')}
    if(id===8){x.voice+=2;const three=tabled(G),laws=repealable(G);const c=three.length||laws.length?await me.advocate(G,p,three,laws):null;if(this.stop)return;
      if(c&&c.t==='repeal'&&laws.includes(c.v)){G.laws=G.laws.filter(l=>l!==c.v);if(c.v==='vigil')delete G.calm;note(G,'law',{n:LAWTXT[c.v],off:1});await this.say(p,()=>`${nm(G,p)} had a law repealed: ${LAWTXT[c.v]}.`)}
      else if(c&&c.t==='table'&&three.includes(c.v)){G.motions=[c.v,...G.motions.filter(m=>m!==c.v&&!three.includes(m)),...three.filter(m=>m!==c.v)];await this.say(p,()=>`${nm(G,p)} put ${MOTIONS[c.v].n} next on the Conclave’s list.`)}if(this.stop)return}
    if(G.phase==='over'||this.stop)return;
    for(let i=1;i<G.pl.length;i++){const q=(p+i)%G.pl.length;if(!canFollow(G,q,id))continue;const y=await this.a(q).follow(G,q,id,p);if(this.stop)return;if(!y)continue;const z=G.pl[q];
      if(id===2)pay(G,q,'voice',3);else z.orders--;if(has(G,p,'lien'))x.crowns++;
      if(id===1)draw(G,q,1);if(id===2)z.orders++;if(id===3)z.crowns+=3;
      if(id===4){const w=await this.a(q).place(G,q,'battery');if(w!=null){pay(G,q,'forge',1);G.worlds[w].bat++}else z.orders++}
      if(id===5)await this.freeBuild(q);if(id===6){if(z.f==='marg'){await this.research(q,0);if(this.stop)return;if(Object.keys(TECH).some(t=>canTech(G,q,t))&&canPay(G,q,'forge',techCost(G,5)))await this.research(q,techCost(G,5))}else await this.research(q,techCost(G,4))}if(id===7)drawVow(G,q);if(id===8)z.voice+=3;
      log(G,q,()=>`${nm(G,q)} followed the ${MANDATES[id].n}.`)}}
  async research(p,cost){const G=this.G,t=await this.a(p).research(G,p,cost);if(!t||!canTech(G,p,t)||!canPay(G,p,'forge',cost))return;pay(G,p,'forge',cost);G.pl[p].tech.push(t);await this.say(p,()=>`${nm(G,p)} discovered ${TECH[t].n}.`)}
  async freeBuild(p){const G=this.G,y=yards(G,p);if(!y.length)return;const h=y.length===1?y[0]:await this.a(p).yard(G,p,y);if(h!=null)await this.build(p,h)}
  async build(p,h){const G=this.G,s=G.sys[h],w=s.w.map(i=>G.worlds[i]).find(w=>w.o===p&&w.yard);if((!w&&!floatYard(G,p,h))||(s.fl&&s.fl.o!==p))return;
    const lim=buildLimit(G,p,w),u=await this.a(p).build(G,p,h,lim);if(!u||!sum(u))return;const bad=checkBuild(G,p,h,u,lim);if(bad)return;
    pay(G,p,'forge',buildCost(G,p,u));if(u.warden){if(w)w.w+=u.warden;else add(s.fl.u,'warden',u.warden)}for(const k of SPACE)if(u[k]){s.fl=s.fl||{o:p,u:{}};add(s.fl.u,k,u[k])}this.tidy(h);
    await this.say(p,()=>`${nm(G,p)} built ${listU(u)} ${w?`at ${w.n}`:`aboard the ${fac(G,p).flag.n}`}.`,h)}
  /* ----- campaigns ----- */
  async campaign(p,to,moves,dl={hold:new Set(),mute:new Set(),quit:null}){const G=this.G,x=G.pl[p],s=G.sys[to];if(drifts(G,p,to,moves))x.st.drift=1;else x.orders--;s.lit.push(p);
    const u={},H={n:0};for(const m of moves){const f=G.sys[m.from],hm=hurtOf(G,p,m);if(hm){H.n+=hm;f.fl.hurt-=hm}for(const k in m.u){let n=m.u[k];if(!n)continue;add(u,k,n);
        if(k==='warden'){if(f.fl&&f.fl.o===p&&f.fl.u.warden){const t=Math.min(n,f.fl.u.warden);add(f.fl.u,'warden',-t);n-=t}
          const ws=f.w.map(i=>G.worlds[i]).filter(w=>w.o===p).sort((a,b)=>b.w-a.w);while(n>0){ws.sort((a,b)=>b.w-a.w);if(!ws[0]||!ws[0].w)break;ws[0].w--;n--}}
        else add(f.fl.u,k,-n)}this.tidy(m.from)}
    const wh=s.w.length?G.worlds[s.w[0]].n:place(G,to),up=()=>nShips(u)+(u.skiff||0)>0;
    await this.say(p,()=>sum(u)?`${nm(G,p)} sent ${listU(u)} to ${wh}.`:`${nm(G,p)} kindled ${wh}.`,to);if(this.stop)return;
    if(up()&&G.laws.includes('toll'))for(const q of new Set(s.w.map(w=>G.worlds[w].o)))if(q>=0&&q!==p&&x.crowns>0){x.crowns--;G.pl[q].crowns++;log(G,p,()=>`${nm(G,p)} paid ${nm(G,q)==='You'?'you':fac(G,q).n} 1 scrip to enter.`,to)}
    if(s.dark&&(sum(u)||present(G,p,to))){if(!has(G,p,'charts')&&x.f!=='ret'){let lost={};for(const k of SHIPS)for(let i=(u[k]||0);i>0;i--)if(rnd(G)<.1){add(u,k,-1);add(lost,k,1)}
        if(sum(lost))await this.say(p,`The dark swallowed ${listU(lost)}.`,to);this.fit(p,u);H.n=Math.min(H.n,armour(G,p,u))}
      if(up()||present(G,p,to)){const put=s.put;s.dark=false;delete s.put;if(!put){x.crowns+=2;x.relit++}await this.say(p,()=>put?`${nm(G,p)} relit ${place(G,to)}.`:`${nm(G,p)} relit the system and found 2 scrip.`,to)}}
    // a fleet that has been paid to go, or that a computer would rather pay than fight
    if(up()&&s.fl&&s.fl.o!==p){const q=s.fl.o;if(dl.quit===q){await this.withdraw(q,to);if(this.stop)return}
      else if(G.pl[p].ai&&!G.pl[p].st.lure&&s.homeOf!==q&&!(to===LAMP&&lampOwner(G)===q)&&escapes(G,q,to,s.fl.u).length){const dw=1-simSpace(u,modsFor(G,p,to,false),s.fl.u,modsFor(G,q,to,true),40,batteries(G,to,p)*batDice(G),H.n,s.fl.hurt||0);if(dw>.12&&dw<.6&&await this.tempt(p,q,'quit',to,0,{dw,u}))await this.withdraw(q,to);if(this.stop)return}}
    // Ghost Signal
    if(up()&&s.fl&&s.fl.o!==p&&G.pl[s.fl.o].gambits.includes('slip')){const q=s.fl.o,o=escapes(G,q,to,s.fl.u);if(o.length){const h=await this.a(q).react(G,q,'slip',{p,hex:to,u,opts:o});if(this.stop)return;
        if(h!=null&&h!==false&&o.includes(h)){const y=G.pl[q];y.gambits.splice(y.gambits.indexOf('slip'),1);if(!await this.nope(q,'slip')){this.flee({u:s.fl.u,hurt:s.fl.hurt||0},to,q,h);await this.say(q,()=>`${nm(G,q)} played Ghost Signal, and slipped away to ${place(G,h)}.`,h)}if(this.stop)return}}}
    // batteries fire once a campaign: as you arrive, or back at you if you bombard from orbit
    const cold=has(G,p,'cold')?2:0,safe=has(G,p,'codes'),fired=new Set();
    if(!safe)for(const wi of s.w){const w=G.worlds[wi];if(up()&&w.o>=0&&w.o!==p&&w.bat&&live(G,to)){fired.add(wi);if(!dl.mute.has(w.o)&&G.pl[p].ai&&!dl.tried){dl.tried=1;if(await this.tempt(p,w.o,'mute',to,batteries(G,to,p),{u}))dl.mute.add(w.o);if(this.stop)return}if(dl.mute.has(w.o))continue;await this.volley(p,u,to,w,w.bat,6+cold,false,H);if(this.stop)return}}
    if(up())for(const[q,L]of gunsOn(G,p,to)){if(!up())break;if(dl.hold.has(q))continue;const n=L.reduce((a,z)=>a+z[1],0),c=bribe(G,p,q,'hold',to,n),X=G.pl[p],Y=G.pl[q];let pay_=0;
      if(X.ai&&X.crowns>=c+(Y.ai?2:0)&&rnd(G)<.45&&(!Y.ai||(willTruce(G,p,q)&&rnd(G)<.6)))pay_=c;
      const fire=Y.ai?!pay_&&await AI.fire(G,q,{p,h:to}):await this.agent.fire(G,{to:q,p,h:to,u,n,need:7+cold,c:pay_,w:L[0][0]});if(this.stop)return;
      if(!fire){if(pay_)this.paid(p,q,pay_);await this.say(q,()=>`${nm(G,q)} held ${nm(G,q)==='You'?'your':'their'} fire${pay_?`, for ${pay_} scrip`:''}.`,to);if(this.stop)return;continue}
      if(!ownersAt(G,to).has(q)){G.grudge[p+'-'+q]=(G.grudge[p+'-'+q]||0)+1}
      for(const[wi,k]of L){if(!up())break;const w=G.worlds[wi];w.shot=w.bat;await this.volley(p,u,to,w,k,7+cold,true,H);if(this.stop)return}}
    let ok=true;
    if(s.fl&&s.fl.o!==p){this.swept=0;if(up())ok=await this.battle(p,u,to,H);else ok=false;if(this.stop)return;
      if(ok&&this.swept&&s.fl&&s.fl.o===p){const o=escapes(G,p,to,s.fl.u);if(o.length){const z=await this.a(p).raid(G,p,null,{h:to,opts:o,dark:canSnuff(G,p,to),u:s.fl.u,clean:1});if(this.stop)return;if(z){const h=o.includes(z.to)?z.to:o[0],dk=z.dark&&canSnuff(G,p,to);this.flee({u:s.fl.u,hurt:s.fl.hurt||0},to,p,h);await this.say(p,()=>`${nm(G,p)} slipped away to ${place(G,h)}.`,h);if(this.stop)return;if(dk)await this.snuff(p,to);ok=false}}}}
    else if(up()&&!s.fl&&canSnuff(G,p,to)&&escapes(G,p,to,u).length){const o=escapes(G,p,to,u),z=await this.a(p).raid(G,p,null,{h:to,opts:o,dark:true,u});if(this.stop)return;if(z&&z.dark){const X={u,hurt:H.n},h=o.includes(z.to)?z.to:o[0];this.flee(X,to,p,h);await this.say(p,()=>`${nm(G,p)} slipped away to ${place(G,h)}.`,h);if(this.stop)return;await this.snuff(p,to);ok=false}else s.fl={o:p,u,hurt:H.n}}
    else if(sum(u)){if(s.fl){for(const k in u)add(s.fl.u,k,u[k]);s.fl.hurt=(s.fl.hurt||0)+H.n}else s.fl={o:p,u,hurt:H.n}}
    if(this.stop||G.phase==='over')return;this.tidy(to);
    if(ok&&s.fl&&s.fl.o===p){await this.siege(p,to,fired,dl.mute);if(this.stop)return;if(s.fl&&s.fl.o===p&&canLand(G,p,to))await this.landing(p,to);s.w.forEach(w=>{delete G.worlds[w].shelled})}
    if(this.stop||G.phase==='over')return;
    if(!(s.fl&&s.fl.o!==p))await this.build(p,to);
    this.tidy(to)}
  async volley(p,u,to,w,n,need,far,H,back){const G=this.G,q=w.o,human=!G.pl[p].ai||!G.pl[q].ai,B={kind:'battery',far,back,hex:to,w:G.worlds.indexOf(w),need,round:0,A:{p,u,m:modsFor(G,p,to,false),arm:{left:Math.max(0,armour(G,p,u)-H.n),worn:worn(G,p)},mir:0},D:{p:q,u:{battery:n}},lost:[{},{}],rolls:null,pre:[]};
    const show=async t=>{if(human&&this.agent.show)await this.agent.show(G,B,t)};if(human&&this.agent.open)await this.agent.open(G,B);if(this.stop)return;
    const d=Array.from({length:n*batDice(G)},()=>{const v=d10(G);return{k:'battery',v,h:v>=need}}),h=d.filter(z=>z.h).length;B.round=1;B.rolls=[[],d];B.hits=[0,h];await show('roll');if(this.stop)return;
    const plan=h&&!G.pl[p].ai&&this.agent.hits?await this.agent.hits(G,B,0,h):null;if(this.stop)return;const l=h?takeHits(u,B.A.arm,h,plan):{};this.fit(p,u);H.n=Math.max(0,armour(G,p,u)-B.A.arm.left);B.last=[l,{}];B.lost[0]=l;if(sum(l))note(G,'vol',{n:w.n,p,q,l:[some(l)]});await show('loss');if(this.stop)return;
    if(human&&this.agent.battleEnd)await this.agent.battleEnd(G,B);if(this.stop)return;const nmB=far?'Lighthouse Guns':'Batteries';
    await this.say(q,sum(l)?`${nmB} on ${w.n} destroyed ${listU(l)}.`:h?`${nmB} on ${w.n} struck armour.`:`${nmB} on ${w.n} fired and missed.`,to)}
  /* whoever owns the sky shells every hostile garrison below, landing or not */
  async siege(p,h,fired=new Set(),quiet=new Set()){const G=this.G,s=G.sys[h],T=sieged(G,p,h);if(!T.length)return;
    const bats=has(G,p,'codes')?[]:T.filter(i=>G.worlds[i].o>=0&&G.worlds[i].bat&&live(G,h)&&!fired.has(i)&&!quiet.has(G.worlds[i].o));
    if(bats.length){const ok=await this.a(p).siege(G,p,h,bats);if(this.stop||!ok)return;for(const wi of bats){const w=G.worlds[wi],H={n:s.fl.hurt||0};await this.volley(p,s.fl.u,h,w,w.bat,6+(has(G,p,'cold')?2:0),false,H,true);if(this.stop)return;s.fl.hurt=H.n;this.tidy(h);if(!s.fl||s.fl.o!==p)return}}
    for(const wi of T){const w=G.worlds[wi],u=s.fl.u;if(!gunDice(u,guns(G,p)))return;const q=w.o,human=!G.pl[p].ai||(q>=0&&!G.pl[q].ai),d=[];for(const k of ['cathedral','flag','bastion'])for(let i=0;i<gunDice({[k]:u[k]||0},guns(G,p));i++){const v=d10(G);d.push({k,v,h:v>=6})}
      let down=0;if(q>=0&&w.w&&G.pl[q].gambits.includes('cellar')){const y=await this.a(q).react(G,q,'cellar',{p,w:wi,n:d.length});if(this.stop)return;if(y){const g=G.pl[q].gambits;g.splice(g.indexOf('cellar'),1);if(!await this.nope(q,'cellar')){down=1;await this.say(q,()=>`${nm(G,q)} played Everybody Downstairs on ${w.n}.`,h)}if(this.stop)return}}
      const hit=d.filter(z=>z.h).length,k=down?0:Math.min(hit,w.w),B={kind:'siege',down,hex:h,w:wi,need:6,round:0,A:{p,u,m:modsFor(G,p,h,false),arm:{left:Math.max(0,armour(G,p,u)-(s.fl.hurt||0)),worn:worn(G,p)}},D:{p:q,u:{warden:w.w}},lost:[{},{}],rolls:[d,[]],hits:[hit,0],pre:[],had:w.w};
      const show=async t=>{if(human&&this.agent.show)await this.agent.show(G,B,t)};if(human&&this.agent.open)await this.agent.open(G,B);if(this.stop)return;B.round=1;await show('roll');if(this.stop)return;
      w.w-=k;w.shelled=k;if(k)note(G,'sie',{n:w.n,p,q,v:k});B.D.u.warden=w.w;B.last=[{},k?{warden:k}:{}];B.lost[1]=B.last[1];await show('loss');if(this.stop)return;if(human&&this.agent.battleEnd)await this.agent.battleEnd(G,B);if(this.stop)return;
      await this.say(p,()=>k?`${nm(G,p)} shelled ${w.n} from orbit and killed ${k} Keeper${k>1?'s':''}.`:`${nm(G,p)} shelled ${w.n} from orbit, to no effect.`,h);if(this.stop)return}}
  fit(p,u){const G=this.G;while(!fits(G,p,u)){if(!freeSkiff(G,p)&&u.skiff)add(u,'skiff',-1);else if(u.warden)add(u,'warden',-1);else break}}
  tidy(h){const G=this.G,s=G.sys[h];if(!s.fl)return;const p=s.fl.o,u=s.fl.u;const own=s.w.map(i=>G.worlds[i]).filter(w=>w.o===p);
    const b=lodge(G,p,u),ws=u.warden||0;if(ws>b){const x=ws-b;add(u,'warden',-x);let k=x;for(const w of own)k=settle(w,k)}
    {const l=loose(G,p,u),room=freeSkiff(G,p)||yardAt(G,p,h)?Math.max(0,cap(G,p)-nShips(u)):0;if(l>room)add(u,'skiff',room-l)}
    if(s.fl.hurt)s.fl.hurt=Math.min(s.fl.hurt,armour(G,p,u));if(!sum(u))s.fl=null}
  async battle(p,u,to,H={n:0}){const G=this.G,s=G.sys[to],q=s.fl.o,A={p,u,m:modsFor(G,p,to,false)},D={p:q,u:s.fl.u,m:modsFor(G,q,to,true)};
    const B={hex:to,A,D,round:0,rolls:null,lost:[{},{}],kind:'space',pre:[]};
    G.grudge[q+'-'+p]=(G.grudge[q+'-'+p]||0)+2;
    const human=!G.pl[p].ai||!G.pl[q].ai,show=async t=>{if(human&&this.agent.show)await this.agent.show(G,B,t)},all=X=>armour(G,X.p,X.u),alive=X=>nShips(X.u)+(X.u.skiff||0)>0;
    B.u0=[some(A.u),some(D.u)];A.arm={left:Math.max(0,all(A)-H.n),worn:worn(G,p)};D.arm={left:Math.max(0,all(D)-(s.fl.hurt||0)),worn:worn(G,q)};
    const pick=async(X,i,n)=>n&&!G.pl[X.p].ai&&this.agent.hits?await this.agent.hits(G,B,i,n):null;
    if(human&&this.agent.open)await this.agent.open(G,B);if(this.stop)return false;let fled=null,slip=null;
    /* Hit and Run */
    if(A.m.strike){const d=[];for(let i=0;i<(A.u.cutter||0);i++){let one=0;for(let j=0;j<A.m.flak[0];j++){const v=d10(G),h=!one&&v>=A.m.flak[1];if(h)one=1;d.push({k:'cutter',v,h})}}if(A.u.flag)for(let j=0;j<A.m.dice('flag',0);j++){const v=d10(G);d.push({k:'flag',v,h:v>=A.m.hit('flag')+glare(D)||v===10})}
      if(d.length){let h=d.filter(z=>z.h).length;if(h&&D.m.mirror){h--;D.m.mirror=0;B.note=['Ablative Plating turned a hit. ']}B.rolls=[d,[]];B.hits=[h,0];B.first=2;await show('roll');if(this.stop)return false;const pl=await pick(D,1,h);if(this.stop)return false;const l=h?takeHits(D.u,D.arm,h,pl):{};for(const k in l)add(B.lost[1],k,l[k]);B.last=[{},l];await show('loss');if(this.stop)return false;B.first=0;B.note=[];
        B.pre.push(tell(G,()=>`${nm(G,p)} fired first, for ${h} hit${h===1?'':'s'}.`));
        if(!alive(D))this.swept=1;else if(!(D.m.mute&&D.u.flag)){const o=escapes(G,p,to,A.u);if(o.length){slip=await this.a(p).raid(G,p,B,{h:to,opts:o,dark:canSnuff(G,p,to)});if(this.stop)return false;if(slip){const h=o.includes(slip.to)?slip.to:o[0];this.flee(A,to,p,h);fled=0;B.slip=1;slip.to=h}}}}}
    if(!slip){
    [[A,D,1],[D,A,0]].forEach(([X,Y,yi])=>{
      if(X.m.comma&&d10(G)>=5){const k=['hauler','lancer','cutter'].find(k=>Y.u[k]);if(k&&nShips(Y.u)+(Y.u.skiff||0)>1){add(Y.u,k,-1);add(X.u,k,1);B.pre.push(tell(G,()=>`One ${U[k].n} changed its mind and joined ${nm(G,X.p)==='You'?'you':fac(G,X.p).n}.`))}}
      let c=0;for(let j=0;j<X.m.clock;j++)if(d10(G)>=5){const k=LOSS.find(k=>Y.u[k]);if(k){add(Y.u,k,-1);add(B.lost[yi],k,1);c++}}if(c)B.pre.push(tell(G,()=>`${nm(G,X.p)} stopped the hearts aboard ${c} ship${c>1?'s':''}.`))});
    const flak=(X,Y,yi)=>{let h=0;for(let j=0;j<(X.u.cutter||0)*X.m.flak[0];j++)if(d10(G)>=X.m.flak[1])h++;h=Math.min(h,Y.u.skiff||0);return h};
    const c0=A.m.strike?0:flak(A,D,1),c1=flak(D,A,0);if(c0){add(D.u,'skiff',-c0);add(B.lost[1],'skiff',c0)}if(c1){add(A.u,'skiff',-c1);add(B.lost[0],'skiff',c1)}
    if(c0)B.pre.push(tell(G,()=>`${nm(G,p)}${nm(G,p)==='You'?'r':'’s'} Snuffers shot down ${c0} Torch${c0>1?'es':''}.`));if(c1)B.pre.push(tell(G,()=>`${nm(G,q)}${nm(G,q)==='You'?'r':'’s'} Snuffers shot down ${c1} Torch${c1>1?'es':''}.`));
    for(const X of [A,D])X.arm.left=Math.min(X.arm.left,all(X));A.mir=A.m.mirror;D.mir=D.m.mirror;
    /* the Choir's Tapers may fire first, for a price */
    for(const[X,Y,i]of [[A,D,0],[D,A,1]]){const z=G.pl[X.p],mx=X.m.mute?Math.min(X.u.lancer||0,z.voice+z.crowns):0;if(!mx||!alive(Y))continue;const n=Math.min(mx,(await this.a(X.p).shots(G,B,mx,i))|0);if(this.stop)return false;if(n<=0)continue;
      pay(G,X.p,'voice',n);let h=0;const need=X.m.hit('lancer')+glare(Y),d=[];for(let j=0;j<n;j++){const v=d10(G);d.push({k:'lancer',v,h:v>=need});if(v>=need)h++}
      B.rolls=i?[[],d]:[d,[]];B.hits=i?[0,h]:[h,0];B.first=1;await show('roll');if(this.stop)return false;const pl=await pick(Y,1-i,h);if(this.stop)return false;const l=h?takeHits(Y.u,Y.arm,h,pl):{};for(const k in l)add(B.lost[1-i],k,l[k]);B.last=i?[l,{}]:[{},l];await show('loss');if(this.stop)return false;B.first=0;
      B.pre.push(tell(G,()=>`${nm(G,X.p)} fired ${n} Taper${n>1?'s':''} first, for ${h} hit${h===1?'':'s'}.`))}
    await show('pre')}
    while(!slip&&alive(A)&&alive(D)&&B.round<60){
      const[oa={},od={}]=(await this.both(p,q,()=>this.a(p).battle(G,B,0),()=>this.a(q).battle(G,B,1))).map(o=>o||{});if(this.stop)return false;
      const hush=X=>X.m.mute&&X.u.flag;if(hush(A)){delete od.retreat;delete od.gambit}if(hush(D)){delete oa.retreat;delete oa.gambit}
      if(od.retreat&&mayFlee(G,B,1)&&this.flee(D,to,q)){fled=1;break}if(oa.retreat&&mayFlee(G,B,0)&&this.flee(A,to,p)){fled=0;break}
      const fx=[{b:0,c:0,x:0},{b:0,c:0,x:0}];B.note=[];for(const[o,i,pp,X]of [[oa,0,p,A],[od,1,q,D]]){const g=o.gambit,ix=g?G.pl[pp].gambits.indexOf(g):-1;if(ix<0||GAMBITS[g].k!=='battle')continue;const fk=SHIPS.find(k=>X.u[k]);if(g==='fuse'&&!fk)continue;G.pl[pp].gambits.splice(ix,1);if(await this.nope(pp,g)){B.note.push(`${GAMBITS[g].n} was cancelled. `);if(this.stop)return false;continue}log(G,pp,()=>`${nm(G,pp)} played ${GAMBITS[g].n}.`);
        if(g==='lens')fx[i].b+=2;if(g==='smoke')fx[1-i].b-=2;if(g==='brace')fx[i].c+=2;if(g==='look')fx[i].l=1;if(g==='fuse'){add(X.u,fk,-1);add(B.lost[i],fk,1);X.arm.left=Math.min(X.arm.left,all(X));fx[i].x+=2}B.note.push(tell(G,()=>`${nm(G,pp)} played ${GAMBITS[g].n}${g==='fuse'?`, and lost 1 ${U[fk].n}`:''}. `))}
      if(B.round===0){fx[0].b+=A.m.r1-D.m.dead;fx[1].b+=D.m.r1-A.m.dead}
      B.round++;const ra=roll(A.u,A.m,()=>d10(G),fx[0].b-glare(D),nShips(B.lost[0])),rd=roll(D.u,D.m,()=>d10(G),fx[1].b-glare(A),nShips(B.lost[1]));
      for(const[X,R,f,Y]of[[A,ra,fx[0],D],[D,rd,fx[1],A]])if(f.l){let n=0;for(const d of R)if(!d.h){const z=roll({[d.k]:1,skiff:d.k==='skiff'?X.u.skiff:0},X.m,()=>d10(G),f.b-glare(Y),0)[0];if(z){d.v=z.v;d.h=z.h;d.r=1;n+=z.h?1:0}}B.note.push(`Looking again found ${n} more hit${n===1?'':'s'}. `)}
      let ha=ra.filter(x=>x.h).length+fx[0].x,hd=rd.filter(x=>x.h).length+fx[1].x;ha=Math.max(0,ha-fx[1].c);hd=Math.max(0,hd-fx[0].c);if(ha&&D.mir){ha--;D.mir=0;B.note.push('Ablative Plating turned a hit. ')}if(hd&&A.mir){hd--;A.mir=0;B.note.push('Ablative Plating turned a hit. ')}
      B.rolls=[ra,rd];B.hits=[ha,hd];await show('roll');if(this.stop)return false;
      const[pa,pd]=await this.both(p,q,()=>pick(A,0,hd),()=>pick(D,1,ha));if(this.stop)return false;
      const ld=takeHits(D.u,D.arm,ha,pd),la=takeHits(A.u,A.arm,hd,pa);B.last=[la,ld];for(const k in la)add(B.lost[0],k,la[k]);for(const k in ld)add(B.lost[1],k,ld[k]);
      for(const X of[A,D])if(X.m.weld&&X.arm.left<all(X))X.arm.left++;await show('loss');if(this.stop)return false}
    let win=null;if(fled===1||(alive(A)&&!alive(D)))win=0;else if(fled===0||(alive(D)&&!alive(A)))win=1;
    if(fled!=null)B.fled=fled;B.win=win;
    if(win===0){this.fit(p,A.u);s.fl={o:p,u:A.u,hurt:Math.max(0,all(A)-A.arm.left)}}else if(win===1){if(D.u&&alive(D))s.fl.hurt=Math.max(0,all(D)-D.arm.left);else s.fl=null}else s.fl=null;let copy=null;if(slip&&slip.dark&&canSnuff(G,p,to))B.dark=1;
    if(win!=null&&fled==null){const W=win?q:p;G.pl[W].st.won=(G.pl[W].st.won||0)+1;{const L=win?p:q,z=G.pl[W],y=G.pl[L];if(G.laws.includes('bonds')){z.crowns+=2;B.end='War Bonds paid 2 scrip.'}if(s.fl&&s.fl.u.flag){if(z.f==='tallow'&&y.crowns){const c=Math.min(2,y.crowns);y.crowns-=c;z.crowns+=c;B.end=(B.end?B.end+' ':'')+`Paid in Full took ${c} scrip.`}if(z.f==='marg'&&!z.st.copy){const o=y.tech.filter(t=>!TECH[t].f&&!z.tech.includes(t));if(o.length)copy={W,o}}}}if(G.pl[W].f==='ossuary'&&s.fl){const L=B.lost[1-win];G.pl[W].crowns+=nShips(L)+3;const k=['bastion','hauler','lancer','cutter'].find(k=>L[k]);if(k||L.cathedral||L.flag){const g=k||'bastion';if(size(G,W,s.fl.u)<cap(G,W)){add(s.fl.u,g,1);B.raised=g}}}}
    [[p,0],[q,1]].forEach(([z,i])=>{const y=G.pl[z];if(y.f==='murmur')y.st.skl=(y.st.skl||0)+(B.lost[i].skiff||0)});
    G.pl.forEach((y,z)=>{if(y.f==='verdig'&&z!==p&&z!==q&&(y.st.arms||0)<2){y.st.arms=(y.st.arms||0)+1;y.crowns++}});
    [[p,0],[q,1]].forEach(([z,i])=>{if(has(G,z,'graft'))for(const k of SHIPS)for(let j=0;j<(B.lost[i][k]||0);j++)if(d10(G)>=7)(G.pl[z].back=G.pl[z].back||[]).push(k)});
    note(G,'bat',{h:to,n:s.w.length?G.worlds[s.w[0]].n:place(G,to),p,q,win,u:B.u0,l:[some(B.lost[0]),some(B.lost[1])],...(fled!=null?{fled}:{})});if(human&&this.agent.battleEnd)await this.agent.battleEnd(G,B);if(this.stop)return false;
    if(copy){const t=copy.o.length>1?await this.a(copy.W).choose(G,copy.W,'copy',copy.o):copy.o[0];if(this.stop)return false;if(copy.o.includes(t)){const z=G.pl[copy.W];z.tech.push(t);z.st.copy=1;await this.say(copy.W,()=>`${nm(G,copy.W)} copied ${TECH[t].n} from the wreckage.`)}}
    await this.say(win===1?q:p,()=>win==null?`Both fleets were destroyed at ${place(G,to)}.`:B.slip?`${nm(G,p)} hit the fleet at ${place(G,to)}, and slipped away to ${place(G,slip.to)}.`:fled!=null?`${nm(G,fled?q:p)} retreated from ${place(G,to)}.`:`${nm(G,win?q:p)} won the battle at ${place(G,to)}${B.raised?`, and raised a ${U[B.raised].n} from the wreckage`:''}.`,to);
    this.tidy(to);if(B.dark&&!this.stop)await this.snuff(p,to);return win===0}
  async snuff(p,h){const G=this.G,s=G.sys[h];s.dark=true;s.put=1;G.pl[p].st.snuff=1;await this.say(p,()=>`${nm(G,p)} put out the sun at ${place(G,h)}.`,h)}
  flee(X,to,p,dest){const G=this.G,o=escapes(G,p,to,X.u);if(!o.length)return false;const h=dest??o[0],t=G.sys[h],own=G.sys[to].fl,hurt=X.arm?Math.max(0,armour(G,p,X.u)-X.arm.left):X.hurt||0;if(own&&own.o===p)G.sys[to].fl=null;if(!t.fl)t.fl={o:p,u:{}};for(const k of Object.keys(X.u))add(t.fl.u,k,X.u[k]);t.fl.hurt=(t.fl.hurt||0)+hurt;X.u={};if(!t.lit.includes(p))t.lit.push(p);this.fit(p,t.fl.u);this.tidy(h);return true}
  async landing(p,h){const G=this.G,s=G.sys[h],x=s.fl.u;if(!s.w.length)return;
    const l=await this.a(p).land(G,p,h);if(this.stop||!l)return;
    /* lift Keepers off worlds you hold here, as far as there are berths */
    for(const wi in l){const w=G.worlds[wi];if(l[wi]>=0||w.o!==p)continue;for(let n=Math.min(-l[wi],w.w);n>0;n--){add(x,'warden',1);if(!fits(G,p,x)){add(x,'warden',-1);break}w.w--}}
    for(const wi of Object.keys(l).filter(i=>l[i]>0).sort((a,b)=>(G.worlds[a].o===p)-(G.worlds[b].o===p))){let n=Math.min(l[wi]|0,x.warden||0);if(n<=0)continue;const w=G.worlds[wi];if(w.o>=0&&w.o!==p&&(G.peace===G.round||barred(G,p,w.o)))continue;add(x,'warden',-n);if(w.o===p){const k=settle(w,n);if(k)add(x,'warden',k);continue}
      await this.assault(p,h,+wi,n,x);if(this.stop||G.phase==='over')return}
    if(!sum(s.fl.u))s.fl=null}
  /* n Keepers go down to one world; x is what they came in, for any that come back */
  async assault(p,h,wi,n,x){const G=this.G,s=G.sys[h],w=G.worlds[wi];
      let tc=0;if(w.w>0&&G.pl[p].gambits.includes('turn')){const y=await this.a(p).react(G,p,'turn',{w:+wi,n});if(this.stop)return;if(y){const g=G.pl[p].gambits;g.splice(g.indexOf('turn'),1);if(!await this.nope(p,'turn')){tc=Math.min(2,w.w);w.w-=tc;n+=tc;await this.say(p,()=>`${nm(G,p)} played Turncoats. ${tc} of the defenders on ${w.n} changed sides.`,h)}if(this.stop)return}}
      const q=w.o,had=w.w,n0=n,human=!G.pl[p].ai||(q>=0&&!G.pl[q].ai);let back=0;
      if(had>0){const ha=groundHit(G,p,q,true),hd=groundHit(G,q,p,false),B={kind:'ground',hex:h,w:+wi,round:0,A:{p,u:{warden:n},hit:ha},D:{p:q,u:{warden:had},hit:hd},lost:[{},{}],rolls:null,pre:[]};
        if(q>=0&&G.pl[q].gambits.includes('hold')){const y=await this.a(q).react(G,q,'hold',{p,w:wi,n,had});if(this.stop)return;if(y){const g=G.pl[q].gambits;g.splice(g.indexOf('hold'),1);if(!await this.nope(q,'hold')){B.dig=1;B.D.hit=Math.max(2,hd-2);B.pre.push(tell(G,()=>`${nm(G,q)} played Stay Where You Are.`));await this.say(q,()=>`${nm(G,q)} played Stay Where You Are.`,h)}if(this.stop)return}}
        const show=async t=>{if(human&&this.agent.show)await this.agent.show(G,B,t)};if(human&&this.agent.open)await this.agent.open(G,B);if(this.stop)return;
        {const fr=[[0,1,p,q,ha],[1,0,q,p,hd]];for(const[i,j,a,b,need]of fr){const X=i?B.D:B.A,Y=i?B.A:B.D,m=Math.min(freeShots(G,a,b),Math.max(0,X.u.warden));if(!m)continue;let k=0;for(let z=0;z<m;z++)if(d10(G)>=need)k++;k=Math.min(k,Y.u.warden);Y.u.warden-=k;if(k)add(B.lost[j],'warden',k);const who=()=>a<0?'The locals':nm(G,a);(B.free=B.free||[]).push({i:i?1:0,m,k});B.pre.push(tell(G,()=>`${who()} fired ${m} free shot${m>1?'s':''} as the blades closed in, and ${k?`killed ${k}`:'missed'}.`))}}
        if(w.shelled)B.pre.unshift(tell(G,()=>`The bombardment killed ${w.shelled} before ${nm(G,p)==='You'?'you landed':'the landing'}.`));await show('pre');
        while(B.A.u.warden>0&&B.D.u.warden>0&&B.round<80){
          const[oa={},od={}]=(await this.both(p,q,()=>this.a(p).battle(G,B,0),()=>q>=0?this.a(q).battle(G,B,1):{})).map(o=>o||{});if(this.stop)return;
          if(oa.retreat&&mayFlee(G,B,0)){back=B.A.u.warden;B.fled=0;break}
          B.round++;const f=(k,need)=>Array.from({length:k},()=>{const v=d10(G);return{k:'warden',v,h:v>=need}});B.rolls=[f(B.A.u.warden,ha),f(B.D.u.warden,B.D.hit)];B.D.hit=hd;const a=B.rolls[0].filter(z=>z.h).length,b=B.rolls[1].filter(z=>z.h).length;B.hits=[a,b];await show('roll');if(this.stop)return;
          const ka=Math.min(b,B.A.u.warden),kd=Math.min(a,B.D.u.warden);B.last=[ka?{warden:ka}:{},kd?{warden:kd}:{}];B.A.u.warden-=ka;B.D.u.warden-=kd;if(ka)add(B.lost[0],'warden',ka);if(kd)add(B.lost[1],'warden',kd);await show('loss');if(this.stop)return}
        {const ll=(z,L,W)=>{if(z>=0&&has(G,z,'lastl')&&L.u.warden<=0&&W.u.warden>1){const k=Math.min(2,W.u.warden-1);W.u.warden-=k;B.end=`No Night After: the last blade took ${k} with them.`}};if(!back){ll(p,B.A,B.D);ll(q,B.D,B.A)}}
        n=back?0:B.A.u.warden;w.w=B.D.u.warden;if(back)add(x,'warden',back);
        if(n>0&&has(G,p,'triage'))n+=Math.floor((n0-n)/2);if(n<=0&&w.w>0&&q>=0&&has(G,q,'triage'))w.w+=Math.floor((had-w.w)/2);
        B.win=n>0?0:1;if(human&&this.agent.battleEnd)await this.agent.battleEnd(G,B)}
      {const hm=G.sys[h].homeOf;if(had>0||q>=0||n>0&&+wi===G.sys[LAMP].w[0])note(G,'gnd',{n:w.n,p,q,win:n>0?0:1,l:[some({warden:n0-n}),some({warden:n>0?had:had-w.w})],...(hm!=null?{home:hm}:{})})}
      if(n>0){w.o=p;w.w=0;{const k=settle(w,n);if(k)add(x,'warden',k)}if(G.pl[p].f==='thorn'){settle(w,Math.floor((had+(w.shelled||0))/2));if(q<0&&!G.pl[p].st.thorn){settle(w,2);G.pl[p].st.thorn=1}}if(q>=0&&isNoon(G,p)&&!G.pl[p].st.noon){G.pl[p].st.noon=1;G.pl[p].orders++;G.pl[p].crowns+=2}w.yard=0;w.bat=0;if(q>=0){if(has(G,p,'seize')){const c=Math.min(4,G.pl[q].crowns);G.pl[q].crowns-=c;G.pl[p].crowns+=c}G.pl[p].st.took=(G.pl[p].st.took||0)+1;G.grudge[q+'-'+p]=(G.grudge[q+'-'+p]||0)+2}
        const t=()=>`${nm(G,p)} took ${w.n}${q>=0?` from ${nm(G,q)==='You'?'you':fac(G,q).n}`:''}${had&&n0>n?`, losing ${n0-n} Keeper${n0-n===1?'':'s'}`:''}.`;await this.say(p,t,h);
        if(wi==G.sys[LAMP].w[0]&&!G.lampOnce){G.lampOnce=1;gain(G,p,1,'reaching the Mother Lamp first');if(G.phase==='over')return}
        }
      else if(back)await this.say(p,()=>`${nm(G,p)} pulled back from ${w.n}.`,h);
      else if(had&&w.w<=0){w.o=-1;w.yard=0;w.bat=0;await this.say(p,`Nobody was left alive on ${w.n}.`,h)}
      else await this.say(q>=0?q:p,()=>`${q>=0?nm(G,q):'The locals'} held ${w.n} against ${nm(G,p)==='You'?'you':fac(G,p).n}.`,h)}
  /* ----- end of round ----- */
  score(p,id){const G=this.G;if(GOALS[id]){const g=G.goals.find(g=>g.id===id);if(!g||g.by.includes(p)||!canScore(G,p,id))return;const c=GOALS[id];if(c.pay)pay(G,p,c.pay[0],c.pay[1]);g.by.push(p);gain(G,p,c.pt,c.n)}
    else{const x=G.pl[p];if(!x.vows.includes(id)||!canScore(G,p,id))return;x.vows=x.vows.filter(v=>v!==id);x.vowsDone.push(id);gain(G,p,1,`the vow “${VOWS[id].n}”`)}}
  async dusk(){const G=this.G;if(G.dskq.length){const p=G.dskq[0],x=G.pl[p];
      if(G.shut===G.round){}else if(G.one)for(let t=G.twice===G.round?2:1;t>0;t--){const o=[...G.goals.filter(g=>!g.by.includes(p)&&canScore(G,p,g.id)).map(g=>g.id),...x.vows.filter(v=>canScore(G,p,v))];const id=o.length?await this.a(p).score(G,p,o,'dusk'):null;if(this.stop)return;if(id){this.score(p,id);if(this.h.event)await this.h.event({p,t:G.log[G.log.length-1].t})}if(G.phase==='over')return}else{
      const o=G.goals.filter(g=>!g.by.includes(p)&&canScore(G,p,g.id)).map(g=>g.id);const id=await this.a(p).score(G,p,o,'public');if(this.stop)return;if(id){this.score(p,id);if(this.h.event)await this.h.event({p,t:G.log[G.log.length-1].t})}if(G.phase==='over')return;
      const v=x.vows.filter(v=>canScore(G,p,v));if(v.length){const id=await this.a(p).score(G,p,v,'vow');if(this.stop)return;if(id){this.score(p,id);if(this.h.event)await this.h.event({p,t:G.log[G.log.length-1].t})}}if(G.phase==='over')return;
      }
      if(lampOwner(G)===p){if(G.lampBy===p&&G.lampAt===G.round-1){if(!G.laws.includes('sacred')){gain(G,p,1,'keeping the Mother Lamp');if(G.phase==='over')return}G.lampBy=null}else{G.lampBy=p;G.lampAt=G.round}}
      G.dskq.shift();return}
    G.phase=G.round>=2?'conclave':'dawn'}
  async conclave(){const G=this.G;const id=G.motions.shift();G.motions.push(id);const M=MOTIONS[id];if(!M||(M.law&&G.laws.includes(M.law))||(M.law2&&G.laws.includes(M.law2))){if(!M)G.motions=G.motions.filter(m=>MOTIONS[m]);return}
    let votes=[];const undo=()=>{G.motions.unshift(G.motions.pop())};let y=0,n=0,again=0;const ord=[...G.pl.keys()].map(i=>(G.first+1+i)%G.pl.length);G.tally=votes;const deals={};
    if(!G.auto)for(const me of humans(G)){const y=G.pl[me],c=[...G.pl.keys()].filter(i=>G.pl[i].ai).map(i=>[i,motionEv(G,i,id)]).filter(z=>Math.abs(z[1])>=1.6&&G.pl[z[0]].crowns>=3).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];if(c&&rnd(G)<.6){const o={t:'vote',p:c[0],to:me,y:c[1]>0,id,c:Math.abs(c[1])>3?3:2,n:Math.min(3,Math.max(1,y.voice))};if(y.voice+y.crowns>=o.n&&await this.agent.offer(G,o)){deals[me]=o;G.pl[c[0]].crowns-=o.c;y.crowns+=o.c}if(this.stop){undo();return}}}
    do{if(again){votes=[];G.tally=votes;y=n=0}again=0;for(const p of ord){const deal=this.redo?null:deals[p]||null,v=await this.a(p).vote(G,p,id,votes,deal);if(this.stop){undo();return}if(!v){votes.push({p,y:false,n:0});continue}if(deal){v.y=deal.y;v.n=Math.max(deal.n,v.n|0)}const x=G.pl[p],k=Math.max(0,Math.min(v.n|0,x.voice+x.crowns));pay(G,p,'voice',k);let b=false;
      if(v.bought&&k&&x.gambits.includes('bought')){x.gambits.splice(x.gambits.indexOf('bought'),1);b=!await this.nope(p,'bought');if(this.stop){undo();return}if(b){x.owe=2;await this.say(p,()=>`${nm(G,p)} played Bought Votes.`)}}
      const e=b?k*2:k;votes.push({p,y:v.y,n:e,b});if(v.y)y+=e;else n+=e}
      if(!this.redo)for(const p of ord){const x=G.pl[p];if(!x.gambits.includes('point'))continue;const yes=await this.a(p).react(G,p,'point',{id,y,n,votes});if(this.stop){undo();return}if(!yes)continue;x.gambits.splice(x.gambits.indexOf('point'),1);const no=await this.nope(p,'point');if(this.stop){undo();return}if(no)continue;this.redo=again=1;await this.say(p,()=>`${nm(G,p)} played Point of Order. The vote will be taken again.`);if(this.stop){undo();return}break}}while(again);this.redo=0;
    let pass=y>n;if(y===n){const c=votes.find(v=>G.pl[v.p].f==='choir');if(c&&c.n)pass=c.y}
    let c=null,who=()=>'';if(pass&&M.pick){const W=votes.filter(v=>v.y&&v.n).sort((a,b)=>b.n-a.n)[0],o=M.pick==='player'?G.pl.map((_,i)=>i):G.worlds.map((_,i)=>i).filter(i=>G.worlds[i].o>=0&&!G.worlds[i].home);if(W&&o.length){c=await this.a(W.p).choose(G,W.p,id,o);if(this.stop){undo();return}if(!o.includes(c))c=o[0];who=()=>` ${nm(G,W.p)} chose ${M.pick==='player'?(c===W.p?(nm(G,c)==='You'?'yourself':'themselves'):nm(G,c)==='You'?'you':fac(G,c).n):G.worlds[c].n}.`}}
    if(pass){if(M.law){G.laws.push(M.law);note(G,'law',{n:M.n})}if(M.go)M.go(G,c)}else{if(M.law2)G.laws.push(M.law2);if(M.alt)M.alt(G)}
    G.sys.forEach(s=>this.tidy(s.i));log(G,-1,()=>`${M.n} ${pass?'passed':'failed'}, ${y} to ${n}. ${pass?M.y:M.no}${who()}`);if(this.h.vote)await this.h.vote(G,id,votes,pass,y,n,tell(G,()=>who().trim()));if(G.phase!=='over')G.phase='dawn'}
  async dawn(){const G=this.G;if(!G.goalDeck.length&&G.round>=16){let b=0;G.pl.forEach((p,i)=>{const q=G.pl[b];if(p.glory>q.glory||(p.glory===q.glory&&myWorlds(G,i).length>myWorlds(G,b).length))b=i});G.win=b;G.phase='over';log(G,-1,'The last ambition has burned out. The highest glory wins.');return}
    G.round++;G.pl.forEach((p,i)=>{const k=G.laws.includes('larder')?Math.min(3,p.forge):0;p.keep=k;p.crowns+=Math.floor((p.forge-k)/3);p.forge=0;p.voice=0;if(G.laws.includes('ration'))p.crowns=Math.min(5,p.crowns)});G.sys.forEach(s=>{s.lit=[];if(s.fl)s.fl.hurt=0});G.worlds.forEach(w=>{w.shot=0});G.pl.forEach((p,i)=>dawnIncome(G,i));
    G.sys.forEach(z=>this.tidy(z.i));const dk=G.laws.includes('vigil')?[]:spreadDark(G,(G.pl.length<=4?2:1)*(G.gloom===G.round?2:1));if(G.goalDeck.length)G.goals.push({id:G.goalDeck.shift(),by:[]});log(G,-1,`Round ${G.round} begins.${dk.length?` ${dk.length} system${dk.length>1?'s':''} went dark.`:''}`);if(dk.length)note(G,'dark',{v:dk.length});startDraft(G);if(this.h.dawn)await this.h.dawn(G,dk)}
}
function canScore(G,p,id){const g=GOALS[id]||VOWS[id];if(g.pay)return canPay(G,p,g.pay[0],g.pay[1]);const[a,b]=g.c(G,p);return a>=b}
function progress(G,p,id){const g=GOALS[id]||VOWS[id];if(g.pay){const x=G.pl[p];return[Math.min(g.pay[1],g.pay[0]==='crowns'?x.crowns:x[g.pay[0]]+x.crowns),g.pay[1]]}const[a,b]=g.c(G,p);return[Math.min(a,b),b]}
function canFollow(G,p,id){const x=G.pl[p];if(id===2)return canPay(G,p,'voice',3);if(x.orders<1)return false;if(id===4)return canPay(G,p,'forge',1)&&placeable(G,p,'battery').length>0;if(id===5)return yards(G,p).length>0&&x.forge+x.crowns>0;if(id===6)return(x.f==='marg'||canPay(G,p,'forge',techCost(G,4)))&&Object.keys(TECH).some(t=>canTech(G,p,t));if(id===7)return x.vows.length<4&&G.vowDeck.length>0;return true}
/* the next three motions that would do something, and the laws that could go */
const inForce=(G,M)=>(M.law&&G.laws.includes(M.law))||(M.law2&&G.laws.includes(M.law2));
const tabled=G=>G.motions.filter(m=>MOTIONS[m]&&!inForce(G,MOTIONS[m])).slice(0,3);
const repealable=G=>G.laws.filter(l=>LAWTXT[l]);
const yards=(G,p)=>G.sys.filter(s=>(!s.fl||s.fl.o===p)&&yardAt(G,p,s.i)).map(s=>s.i);
/* when a side may leave a battle */
const mayFlee=(G,B,i)=>!G.laws.includes('stand')&&(B.round>0||(i===1&&B.kind==='space'&&G.laws.includes('early')));
/* where a fleet could slip away to, best first */
function escapes(G,p,to,u){return nextTo(G,to).filter(h=>{const t=G.sys[h];return t.k!=='squall'&&(!t.fl||(t.fl.o===p&&nShips(t.fl.u)+nShips(u)<=cap(G,p)))&&(present(G,p,h)||!t.w.some(w=>G.worlds[w].o>=0&&G.worlds[w].o!==p))}).sort((a,b)=>present(G,p,b)-present(G,p,a))}
/* Quiet Landing: where from, and where to */
const heads=(G,p,h)=>{const s=G.sys[h];return (s.fl&&s.fl.o===p?s.fl.u.warden||0:0)+s.w.reduce((a,w)=>a+(G.worlds[w].o===p?G.worlds[w].w:0),0)};
const quietFrom=(G,p,h)=>nextTo(G,h).map(z=>({h:z,n:heads(G,p,z)})).filter(z=>z.n>0).sort((a,b)=>b.n-a.n)[0]||{h:-1,n:0};
const quietTo=(G,p)=>G.worlds.map((_,i)=>i).filter(i=>{const w=G.worlds[i],y=G.sys[w.s];return w.o!==p&&!w.home&&w.k!=='lamp'&&!y.dark&&!(w.o>=0&&(G.peace===G.round||barred(G,p,w.o)))&&!(y.fl&&y.fl.o!==p&&barred(G,p,y.fl.o))&&quietFrom(G,p,w.s).n>0});
const cutAt=(G,p)=>G.sys.filter(y=>live(G,y.i)&&y.w.some(w=>G.worlds[w].o>=0&&G.worlds[w].o!==p&&G.worlds[w].bat)).map(y=>y.i);
const lightAt=(G,p)=>G.sys.filter(y=>y.dark&&G.sys.some(z=>z.fl&&z.fl.o===p&&nShips(z.fl.u)+(z.fl.u.skiff||0)>0&&dist(z.i,y.i)<=2)).map(y=>y.i);
/* the hostile garrisons a fleet in orbit would shell */
const sieged=(G,p,h)=>{const s=G.sys[h];return s.fl&&s.fl.o===p&&gunDice(s.fl.u,guns(G,p))?s.w.filter(i=>{const w=G.worlds[i];return w.o!==p&&w.w>0&&!(w.o>=0&&barred(G,p,w.o))}):[]};
/* anything to land: Keepers aboard, or Keepers here to lift onto another world */
const canLand=(G,p,h)=>{const s=G.sys[h];if(!s.fl||s.fl.o!==p||!s.w.length)return false;return !!s.fl.u.warden||(lodge(G,p,s.fl.u)>0&&s.w.some(i=>G.worlds[i].o===p&&G.worlds[i].w>0)&&s.w.some(i=>G.worlds[i].o!==p))};
/* three Yards at most, and three Coronas. With three, a Yard can only be moved. */
const MAXY=3,MAXC=3,yardsOf=(G,p)=>G.worlds.map((w,i)=>i).filter(i=>G.worlds[i].o===p&&G.worlds[i].yard),coronas=(G,p)=>G.sys.reduce((a,s)=>a+(s.fl&&s.fl.o===p?s.fl.u.cathedral||0:0),0);
/* the Broker's back room: what's for sale, and who has room for it */
const STALL={order:3,gambit:2,keep:2},roomy=(G,p)=>G.worlds.map((w,i)=>i).filter(i=>G.worlds[i].o===p&&wardenCap(G.worlds[i])-G.worlds[i].w>=2),stall=(G,p)=>Object.keys(STALL).filter(k=>G.pl[p].crowns>=STALL[k]&&(k!=='gambit'||G.pl[p].gambits.length<7)&&(k!=='keep'||roomy(G,p).length>0));
const placeable=(G,p,k)=>k==='yard'&&yardsOf(G,p).length>=MAXY&&!yardsOf(G,p).some(i=>!G.worlds[i].home)?[]:G.worlds.map((w,i)=>i).filter(i=>G.worlds[i].o===p&&(k==='yard'?!G.worlds[i].yard&&G.worlds[i].k!=='lamp':!G.laws.includes('ban')&&batsAt(G,G.worlds[i].s,p)<2&&myWorlds(G,p).reduce((a,w)=>a+w.bat,0)<4));
const batsAt=(G,h,p)=>G.sys[h].w.reduce((a,w)=>a+(G.worlds[w].o===p?G.worlds[w].bat:0),0);
const buildLimit=(G,p,w)=>(w?w.f:1)+3+(has(G,p,'slips')?3:0);
/* units that use up a Yard's limit */
const counted=(G,p,u)=>sum(u)-(has(G,p,'prefab')?(u.skiff||0)+(u.warden||0):0);
function checkBuild(G,p,h,u,lim){const s=G.sys[h];if(u.warden){const w=s.w.map(i=>G.worlds[i]).find(w=>w.o===p&&w.yard);if(w&&w.w+u.warden>wardenCap(w))return `${w.n} can only feed ${wardenCap(w)} Keepers.`;if(!w){const f=s.fl?{...s.fl.u}:{};for(const k in u)add(f,k,u[k]);if((f.warden||0)>lodge(G,p,f))return 'Not enough berths for those Keepers.'}}
  if(u.flag&&(u.flag>1||hasFlag(G,p)))return 'You can only have one flagship at a time.';
  if(u.cathedral&&coronas(G,p)+u.cathedral>MAXC)return `You can only have ${MAXC} Coronas at a time.`;
  if(counted(G,p,u)>lim)return `This Yard builds ${lim} units at a time.`;if(!canPay(G,p,'forge',buildCost(G,p,u)))return 'Not enough Forge.';
  const f=s.fl&&s.fl.o===p?{...s.fl.u}:{};for(const k of SPACE)if(u[k])add(f,k,u[k]);if((nShips(u)||u.skiff)&&size(G,p,f)>cap(G,p))return `Your fleet limit is ${cap(G,p)} per system.${loose(G,p,f)?' Torches without a berth count.':''}`;if(u.cathedral&&!has(G,p,'plans'))return 'Needs Corona Plans.';
  return null}
const might=(G,p)=>G.sys.reduce((a,s)=>a+(s.fl&&s.fl.o===p?SHIPS.reduce((b,k)=>b+(s.fl.u[k]||0)*U[k].cost,0):0),0);
/* nobody strong enough to contest it signs a truce with whoever holds the Mother Lamp, or is about to win */
function willTruce(G,p,q){const danger=(lampOwner(G)===p&&!G.laws.includes('sacred'))||G.pl[p].glory>=G.target-4;return !danger||might(G,q)<might(G,p)*.55}
function truceCost(G,p,q){return G.laws.includes('amity')?0:Math.max(2,(lampOwner(G)===p?3:0)+3+Math.min(4,G.grudge[q+'-'+p]||0)+Math.max(0,G.pl[p].glory-G.pl[q].glory))}
const listU=u=>{const a=Object.keys(u).filter(k=>u[k]).map(k=>`${u[k]} ${u[k]>1?U[k].pl:U[k].n}`);return a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||'nothing'};
const place=(G,h)=>{const s=G.sys[h];return s.w.length?G.worlds[s.w[0]].n:s.k==='squall'?'the debris field':s.k==='undertow'?'the Gravity Sink':s.well?'a Twin Well':'open space'};

/* ---------- rivals ---------- */
const PREF={tallow:['guild','slips','exchange','lanes','master','charts'],ossuary:['salvo','glass','mirror','plans','lanes'],murmur:['charts','lanes','salvo','glass','twin'],verdig:['rigging','charts','lanes','salvo','glass','mirror','master'],choir:['rigging','charts','lanes','surgeon','second','salvo'],thorn:['drill','hardy','gardens','surgeon','triage','growth','second'],marg:['guild','crib','charts','exchange','salvo','comma','gardens'],noon:['cloak','surgeon','gardens','triage','charts','lanes','lastl','guild'],relief:['salvo','plans','lanes','codes','guild','shift','glass'],ret:['salvo','lanes','charts','slips','glass','guild','gardens','second']};
const OWN={tallow:['lien','seize'],ossuary:['graft','reading'],murmur:['spares','quorum'],verdig:['weld','stock'],choir:['air','clocks'],thorn:['hardy','growth'],marg:['crib','comma'],noon:['cloak','lastl'],relief:['codes','shift'],ret:['left','eyes']};
/* points q could bank right now, and how badly that should worry p */
const scorable=(G,q)=>G.goals.filter(g=>!g.by.includes(q)&&canScore(G,q,g.id)).map(g=>g.id);
const alarm=(G,p,q,pts)=>{const y=G.pl[q];return pts*(.7+1.6*y.glory/G.target+(y.glory>=topG(G)?.5:0))+(y.glory+pts>=G.target?7:y.glory+pts>=G.target-2?2:0)};
const NERVE=[.12,.6,1.05];
/* what taking a world would cost its owner in ambitions about to be scored */
function denies(G,p,w){const q=w.o;if(q<0||q===p)return 0;let v=0;for(const id of scorable(G,q)){const g=GOALS[id];if(!g.c)continue;const o=w.o;w.o=-1;const still=canScore(G,q,id);w.o=o;if(!still)v+=alarm(G,p,q,g.pt)*.8}
  if(G.laws.includes('ledgers')||!G.pl[q].ai)for(const id of G.laws.includes('ledgers')?G.pl[q].vows:[]){if(!canScore(G,q,id))continue;const o=w.o;w.o=-1;const still=canScore(G,q,id);w.o=o;if(!still)v+=alarm(G,p,q,1)*.6}
  return v}
const wantsVow=(G,p,id)=>G.pl[p].vows.includes(id)&&!canScore(G,p,id)?[.35,1,1.25][skill(G,p)]:0;
const FAST=['v1','v2','v10','v11','v12','v4'];
/* what a law in force is worth to p: a pass and a fail of the same motion are mirror images */
function lawEv(G,p,l){const k=Object.keys(MOTIONS).find(k=>MOTIONS[k].law===l||MOTIONS[k].law2===l);if(!k)return 0;const e=motionEv(G,p,k);return MOTIONS[k].law===l?e:-e}
const AI={
  async advocate(G,p,three,laws){const o=[...three.map(v=>({t:'table',v,e:Math.abs(motionEv(G,p,v))*.8})),...laws.map(v=>({t:'repeal',v,e:-lawEv(G,p,v)}))].sort((a,b)=>b.e-a.e);return o[0]||null},
  async tile(G,p){const H=G.hands[p],home=G.pl[p].home;let best=null;const lead=G.pl.map((q,i)=>i).filter(i=>i!==p);
    H.forEach((t,i)=>{const v=tileVal(t);for(const h of tileSpots(G,t)){const d=dist(h,home),e=Math.min(...lead.map(q=>dist(h,G.pl[q].home)));const pull=(e-d)*.5+(d<=2?1.2:0);const sc=v*pull*.5+(v<0?-pull*1.2:0)+(t.k==='well'&&d<=2?.6:0)+Math.random()*.9;if(!best||sc>best.sc)best={sc,i,h}}});return best&&{i:best.i,h:best.h}},
  async draft(G,p,pool){const x=G.pl[p],lv=skill(G,p);const mine=scorable(G,p).reduce((a,id)=>Math.max(a,GOALS[id].pt),0);const v={1:G.first===p?1.5:1.7+Math.min(3,((G.held||{}).n||1)*.7)+(tops(G).includes(G.first)?.5:0),2:4,3:3,4:(myWorlds(G,p).length>3?2.2:1)+wantsVow(G,p,'v6')*1.4,5:2.6,6:3.6-x.tech.length*.25,7:lampOwner(G)===p?6+mine:mine?3+mine*1.2:G.round>3?2.2:1,8:G.round<2?.6:1.7+Math.min(2.4,Math.max(0,...tabled(G).map(m=>Math.abs(motionEv(G,p,m))),...repealable(G).map(l=>-lawEv(G,p,l)))*.45)};
    if(x.glory>=G.target-3)v[7]+=2;
    /* what would each mandate hand to whoever picks after me? */
    if(pool.includes(7)){const later=[...new Set(G.dq.slice(1))].filter(q=>q!==p);let w=0;later.forEach((q,i)=>{const pts=(lampOwner(G)===q?1:0)+scorable(G,q).reduce((a,id)=>Math.max(a,GOALS[id].pt),0);if(pts)w=Math.max(w,alarm(G,p,q,pts)*(i===0?1:.45))});v[7]+=w*NERVE[lv]}
    return pool.slice().sort((a,b)=>(v[b]+(G.bonus[b]||0)*.8+Math.random()*1.2)-(v[a]+(G.bonus[a]||0)*.8+Math.random()*1.2))[0]},
  wval(G,p,w){let v=w.f*1.1+w.v*.8+1.2+(w.ac?.8:0);if(w.k==='lamp')v+=G.laws.includes('sacred')?1:7+(w.o>=0&&w.o!==p?3+(G.lampBy===w.o?2.5:0)+Math.max(0,G.pl[w.o].glory-G.pl[p].glory)*.4:0);if(w.home&&w.homeOf===p)v+=12;else if(w.home)v+=2;
    for(const g of G.goals)if(!g.by.includes(p)){const id=g.id;if(['a1','b1'].includes(id))v+=.7;if(['a3','b3'].includes(id)&&['kiln','garden','tide'].includes(w.k))v+=myWorlds(G,p).filter(y=>y.k===w.k).length*.4}
    if(w.ac)v+=wantsVow(G,p,'v9')*1.2;if(w.k==='lamp')v+=wantsVow(G,p,'v10')*2;if(w.o>=0&&w.o!==p){v+=wantsVow(G,p,'v2')*1.8+denies(G,p,w)*NERVE[skill(G,p)]}
    if(w.o>=0){v+=1;const lead=Math.max(...G.pl.map(x=>x.glory));if(G.pl[w.o].glory===lead&&lead>=3)v+=1+(lead>=G.target-3?2.5:0);v+=Math.min(3,(G.grudge[p+'-'+w.o]||0)*.4)}return v},
  threat(G,p,h){let t=0;for(const s of G.sys)if(s.fl&&s.fl.o!==p&&dist(s.i,h)<=2&&!truced(G,p,s.fl.o))t+=(nShips(s.fl.u))*(dist(s.i,h)===1?1:.5);return t},
  plans(G,p){const x=G.pl[p],out=[],dr=G.laws.includes('drift')&&!x.st.drift,lone=G.laws.includes('escort'),toll=G.laws.includes('toll'),peace=G.peace===G.round;if(x.orders<1&&!dr)return out;const src=G.sys.filter(s=>s.fl&&s.fl.o===p&&(!s.lit.includes(p)||(x.f==='relief'&&s.fl.u.flag))).map(s=>s.i),rm={};src.forEach(h=>rm[h]=reach(G,p,h));
    const wantFleets=G.goals.some(g=>['a4','b4'].includes(g.id)&&!g.by.includes(p)),wantLamp=G.goals.some(g=>['a8','b8'].includes(g.id)&&!g.by.includes(p)),stack=G.goals.some(g=>['a10','b10'].includes(g.id)&&!g.by.includes(p));
    for(const s of G.sys){const to=s.i;if(s.lit.includes(p))continue;if(s.k==='squall'&&!has(G,p,'charts'))continue;
      const owners=new Set(s.w.map(w=>G.worlds[w].o).filter(o=>o>=0&&o!==p));if(s.fl&&s.fl.o!==p)owners.add(s.fl.o);if([...owners].some(o=>barred(G,p,o)))continue;if(x.orders<1&&!unclaimed(G,to))continue;
      const targets=s.w.map(w=>G.worlds[w]).filter(w=>w.o!==p&&!(peace&&w.o>=0));
      /* already in orbit: bombard, or land what is here */
      if(s.fl&&s.fl.o===p&&x.orders>0&&targets.length){const g=gunDice(s.fl.u,guns(G,p)),aboard=s.fl.u.warden||0,lift=Math.min(lodge(G,p,s.fl.u)-aboard,s.w.reduce((a,w)=>a+(G.worlds[w].o===p?Math.max(0,G.worlds[w].w-1):0),0)),n=aboard+Math.max(0,lift);let val=0,wl=n;const b=batteries(G,to,p)*batDice(G);
        for(const w of targets.slice().sort((a,b)=>AI.wval(G,p,b)-AI.wval(G,p,a))){const use=w.w?Math.min(wl,Math.ceil(w.w*2+1)):Math.min(1,wl);const pg=use?(w.w?simGround(G,p,use,w.o,w.w,g,30):1):0;val+=AI.wval(G,p,w)*(pg>.3?pg:0)+(w.w?Math.min(w.w,g*.5)*(w.o>=0?.55:.3):0);wl-=use}
        val-=b*.5*(armour(G,p,s.fl.u)-(s.fl.hurt||0)>b*.5?.5:1.8);if(val>0)out.push({v:val*(skill(G,p)===0&&owners.size?.55:1),a:{t:'campaign',hex:to,moves:[]}})}const foe=s.fl&&s.fl.o!==p;
      if(s.put&&x.orders>0&&present(G,p,to)&&!foe){const inc=s.w.reduce((a,w)=>a+(G.worlds[w].o===p?G.worlds[w].f+G.worlds[w].v*.8:0),0);if(inc)out.push({v:.4+inc*.5,a:{t:'campaign',hex:to,moves:[]}})}
      let av=src.map(h=>rm[h][to]!=null&&rm[h][to]<=4?available(G,p,h,to):null).filter(Boolean);if(!av.length)continue;
      if(x.f==='ret'&&owners.size&&!(s.fl&&s.fl.o===p)){const mv=[],u={};let room=cap(G,p);for(const a of av){const c=Math.min(a.u.cutter||0,room),f=a.u.flag&&foe&&room>c?1:0;if(!c&&!f)continue;const m={};if(c){m.cutter=c;add(u,'cutter',c)}if(f){m.flag=1;add(u,'flag',1)}room-=c+f;mv.push({from:a.from,u:m})}
        const dk=canSnuff(G,p,to);if(mv.length&&(foe||dk)&&!checkMoves(G,p,to,mv)&&escapes(G,p,to,u).length){const m=modsFor(G,p,to,false),b=batteries(G,to,p)*batDice(G)*.5;let h=foe?Math.max(0,(u.cutter||0)-b*.8)*(1-Math.pow((m.flak[1]-1)/10,m.flak[0]))+(u.flag?2*.6:0):0,v=0,L=foe?{...s.fl.u}:{};
          for(const k of ['skiff','cutter','hauler','lancer','bastion','flag','cathedral'])for(let i=0;i<(L[k]||0)&&h>0;i++){const t=Math.min(1,h);v+=t*U[k].cost*.62;h-=t}
          const q=foe?s.fl.o:[...owners][0],inc=dk?s.w.reduce((a,w)=>a+(G.worlds[w].o>=0?G.worlds[w].f+G.worlds[w].v*.8:0),0):0;v+=inc*.42-b*.9-(foe?.35:.1);v*=1+Math.max(-.25,Math.min(.6,(G.pl[q].glory-x.glory)*.08));if(skill(G,p)===0)v*=.6;if(v>0)out.push({v,raid:1,a:{t:'campaign',hex:to,moves:mv}})}}
      const here=s.fl&&s.fl.o===p?nShips(s.fl.u):0;const need=targets.reduce((a,w)=>a+1+w.w*1.7,0);
      const mk=(list,full)=>{const mv=[];let room=cap(G,p)-here,wn=0;for(const a of list){const u={};const o=G.sys[a.from];const home=o.homeOf===p;
          for(const k of (targets.length?['hauler','cathedral','flag','bastion','lancer','cutter']:['lancer','cutter','bastion','hauler','flag','cathedral'])){if(!a.u[k])continue;let n=Math.min(a.u[k],room);if(!full&&k!=='hauler'&&!foe&&!batteries(G,to,p))n=Math.min(n,targets.length?(u.hauler?0:1):(sum(u)?0:1));if(!full&&k==='hauler')n=Math.min(n,Math.ceil(Math.max(1,need)/berthOf(G,p,'hauler')));if(n>0){u[k]=n;room-=n}}
          let b=lodge(G,p,u);if(a.u.warden&&targets.length){const base=o.w.filter(w=>G.worlds[w].o===p).length;const keep=home?(AI.threat(G,p,a.from)>1?2:1):(AI.threat(G,p,a.from)>0||G.laws.includes('staff')?base:0);let n=Math.min(b,Math.max(0,a.u.warden-keep),Math.max(0,Math.ceil(need+(foe?1:0)-wn+(full?1:0))));if(n>0){u.warden=n;wn+=n;b-=n}}
          if(a.u.skiff){b=Math.max(0,berths(G,p,u)-Math.max(0,(u.warden||0)-bunks(G,p,u)));const n=freeSkiff(G,p)?Math.min(a.u.skiff,b+Math.max(0,room)):Math.min(b,a.u.skiff);if(freeSkiff(G,p))room-=Math.max(0,n-b);if(n>0&&(foe||full||freeSkiff(G,p)||targets.length))u.skiff=n}
          if(nShips(u)||(u.skiff&&freeSkiff(G,p)))mv.push({from:a.from,u})}
        return mv};
      av.sort((a,b)=>lodge(G,p,b.u)*(targets.length?1:0)+nShips(b.u)-lodge(G,p,a.u)*(targets.length?1:0)-nShips(a.u));
      const opts=[mk([av[0]],false),mk([av[0]],true)];if(av.length>1){opts.push(mk(av,true));opts.push(mk([av[1]],false))}
      for(const mv of opts){if(!mv.length||checkMoves(G,p,to,mv))continue;const u={};mv.forEach(m=>{for(const k in m.u)add(u,k,m.u[k])});
        const pw=(foe||batteries(G,to,p))?odds(G,p,to,mv,30):1;let val=0,wl=u.warden||0;const guns_=gunDice(u,guns(G,p));
        for(const w of targets.slice().sort((a,b)=>AI.wval(G,p,b)-AI.wval(G,p,a))){if(wl<=0)break;const use=w.w?Math.min(wl,Math.ceil(w.w*2+1)):1;const pg=w.w?simGround(G,p,use,w.o,w.w,guns_,30):1;val+=AI.wval(G,p,w)*pg*pw;wl-=use}
        if(foe){const fv=nShips(s.fl.u)*.9;val+=fv*pw-(1-pw)*nShips(u)*2.2;if(pw<.5)val-=3;if(x.vows.includes('v1')&&!x.st.won)val+=(1+wantsVow(G,p,'v1'))*pw;if(s.fl.hurt)val+=s.fl.hurt*.5*pw}
        if(toll&&owners.size)val-=.4;if(lone){if(here+nShips(u)+(u.skiff||0)===1&&!(s.fl&&s.fl.u.skiff))val-=1.6;for(const m of mv){const f=G.sys[m.from].fl;if(f&&nShips(f.u)+(f.u.skiff||0)-nShips(m.u)-(m.u.skiff||0)===1)val-=1}}
        if(dr&&drifts(G,p,to,mv))val+=1.2;val+=(s.dark?wantsVow(G,p,'v3')*1.2:0)+(!present(G,p,to)&&s.well?wantsVow(G,p,'v11')*1.1:0)+(NB[to].some(h=>G.sys[h].homeOf!=null&&G.sys[h].homeOf!==p)?wantsVow(G,p,'v12')*1.1*pw:0);
        if(!present(G,p,to)){if(wantFleets&&nShips(u)<=2)val+=1.4;if(wantLamp&&NB[LAMP].includes(to))val+=1.8;if(s.dark)val+=1.2}
        if(stack&&here+nShips(u)>=4)val+=1;if(!val)continue;
        if(s.dark&&!has(G,p,'charts')&&x.f!=='ret')val-=nShips(u)*.25;
        val-=nShips(u)*.22+(u.skiff||0)*.04;for(const m of mv)if(G.sys[m.from].homeOf===p&&AI.threat(G,p,m.from)>2)val-=1.5;if(s.w.some(w=>G.worlds[w].homeOf===p))val+=2;
        val*=skill(G,p)===0&&owners.size?0.55:skill(G,p)===2&&owners.size?1.15:1;out.push({v:val,a:{t:'campaign',hex:to,moves:mv}})}}
    if(x.orders>0)for(const h of yards(G,p)){if(G.sys[h].lit.includes(p))continue;const b=Math.min(9,x.forge);if(b>=2)out.push({v:.4+b*.24+(AI.threat(G,p,h)>2?1.5:0),a:{t:'campaign',hex:h,moves:[]}})}
    return out},
  async turn(G,p){const x=G.pl[p];
    if(G.laws.includes('outs')&&x.glory>0&&!x.st.brk&&skill(G,p)){x.st.brk=1;const q=G.pl.map((_,i)=>i).find(i=>i!==p&&truced(G,p,i)&&(lampOwner(G)===i||G.pl[i].glory>=x.glory+4));if(q!=null&&rnd(G)<.35)return{t:'break',q}}
    const foes=G.pl.map((_,i)=>i).filter(i=>i!==p).sort((a,b)=>G.pl[b].glory-G.pl[a].glory);
    for(const g of x.gambits){if(g==='gang')return{t:'gambit',id:g};
      if(g==='purse'){const q=foes.find(i=>G.pl[i].crowns>=2&&!truced(G,p,i));return{t:'gambit',id:g,v:q!=null&&skill(G,p)&&G.pl[q].glory>=x.glory+2?q:'gain'}}
      if(g==='quiet'){const c=quietTo(G,p).map(i=>{const w=G.worlds[i],n=Math.min(2,quietFrom(G,p,w.s).n);return{i,v:AI.wval(G,p,w)*(w.w?simGround(G,p,n,w.o,w.w,0,40):1)}}).sort((a,b)=>b.v-a.v)[0];if(c&&c.v>2.2)return{t:'gambit',id:g,w:c.i}}
      if(g==='leave'){const c=lightAt(G,p).sort((a,b)=>{const s=h=>G.sys[h].w.reduce((t,w)=>t+(G.worlds[w].o===p?3+G.worlds[w].f:0),0)+(G.sys[h].put?0:1);return s(b)-s(a)})[0];if(c!=null&&(x.f!=='ret'||G.sys[c].w.some(w=>G.worlds[w].o===p)))return{t:'gambit',id:g,hex:c}}
      if(g==='heart'&&G.round>1&&G.vowDeck.length){const c=x.vows.filter(v=>!canScore(G,p,v)).sort((a,b)=>{const s=v=>{const[c,n]=VOWS[v].c(G,p);return c/n+(FAST.includes(v)?.2:0)};return s(a)-s(b)})[0];if(c)return{t:'gambit',id:g,v:c}}
      if(g==='spare')return{t:'gambit',id:g,v:x.orders<2?'order':yards(G,p).length&&Math.random()<.5?'forge':'order'};
      if(g==='dead'&&G.round>1){const c=G.worlds.map((w,i)=>i).filter(i=>G.worlds[i].o>=0&&G.worlds[i].o!==p&&!truced(G,p,G.worlds[i].o)&&G.worlds[i].dead!==G.round+1).sort((a,b)=>{const s=i=>G.worlds[i].f*1.1+G.worlds[i].v*.8+G.pl[G.worlds[i].o].glory*.5;return s(b)-s(a)});if(c.length)return{t:'gambit',id:g,w:c[0]}}
      if(g==='rats'){const c=G.sys.filter(s=>s.fl&&s.fl.o!==p&&!truced(G,p,s.fl.o)&&['hauler','lancer','cutter'].some(k=>s.fl.u[k]));c.sort((a,b)=>(G.pl[b.fl.o].glory-G.pl[a.fl.o].glory)+((b.fl.u.hauler||0)-(a.fl.u.hauler||0))*.5);if(c.length&&G.round>1)return{t:'gambit',id:g,hex:c[0].i}}}
    {const T=powerTargets(G,p);if(T.length&&(skill(G,p)||rnd(G)<.5)){
      if(x.f==='tallow'){const b=T.filter(i=>x.crowns>=buyCost(G.worlds[i])).sort((a,c)=>AI.wval(G,p,G.worlds[c])/buyCost(G.worlds[c])-AI.wval(G,p,G.worlds[a])/buyCost(G.worlds[a]))[0];if(b!=null)return{t:'power',v:b}}
      if(x.f==='choir'){const v=h=>{const f=G.sys[h].fl;return size(G,f.o,f.u)+(G.sys.some(z=>dist(z.i,h)===1&&present(G,p,z.i))?2:0)+G.pl[f.o].glory*.25};const b=T.sort((a,c)=>v(c)-v(a))[0];if(size(G,G.sys[b].fl.o,G.sys[b].fl.u)>=2)return{t:'power',v:b}}
      if(x.f==='marg'){const b=T.sort((a,c)=>G.pl[c].glory-G.pl[a].glory||G.pl[c].orders-G.pl[a].orders)[0];return{t:'power',v:b}}}}
    const pl=AI.plans(G,p).sort((a,b)=>b.v-a.v),un=x.man.filter(m=>!x.used.includes(m));let best=pl[0];
    const urg={1:.8,2:x.orders<2?5:1.4,3:1.6,4:1.5+wantsVow(G,p,'v6'),5:x.forge>=3?2.4:1,6:2.2,7:1,8:1.3};
    if(un.includes(7)&&(lampOwner(G)===p||G.goals.some(g=>!g.by.includes(p)&&canScore(G,p,g.id))))urg[7]=9;
    un.sort((a,b)=>urg[b]-urg[a]);
    if(best&&best.v>.75&&x.gambits.includes('power')&&cutAt(G,p).includes(best.a.hex)&&!has(G,p,'codes'))return{t:'gambit',id:'power',hex:best.a.hex};
    if(un.length&&(!best||urg[un[0]]>best.v||best.v<1))return{t:'mandate',id:un[0]};
    if(best&&best.v>.75)return best.a;if(un.length)return{t:'mandate',id:un[0]};return{t:'pass'}},
  async spend(G,p){const x=G.pl[p],lv=skill(G,p),save=G.goals.find(g=>['a6','b6'].includes(g.id)&&!g.by.includes(p)&&x.voice+x.crowns>=GOALS[g.id].pay[1]-1);if(save||(!lv&&rnd(G)<.35))return null;
    let v=x.voice,o=0,c=0;const env=x.man.includes(2)?1:0,big=G.sys.reduce((a,s)=>s.fl&&s.fl.o===p?Math.max(a,size(G,p,s.fl.u)):a,0),want=Math.min(8,Math.max(4,Math.min(big+1,3+Math.ceil(G.round*.6))));
    const cb=()=>{const n=2*(x.cap+c);if(x.cap+c+env<want&&v>=n){v-=n;c++;return true}},ob=()=>{const n=5+2*o;if(v>=n&&x.orders+o+(env?2:0)<7){v-=n;o++;return true}};
    cb();ob();if(v>=(G.round>1?12:6))ob()||cb();return o||c?{o,c}:null},
  async follow(G,p,id){const x=G.pl[p];if(id===2)return x.voice>=3&&x.orders<4&&!G.goals.some(g=>['a6','b6'].includes(g.id)&&!g.by.includes(p));if(id===6)return x.f==='marg'?x.orders>=1:x.orders>=2&&x.forge>=4;if(id===5)return x.orders>=3&&x.forge>=5;if(id===3)return x.orders>=4;if(id===1)return x.orders>=5;if(id===4)return x.orders>=4;if(id===7)return x.orders>=2&&G.round>2;if(id===8)return x.orders>=4||(x.orders>=3&&G.goals.some(g=>['a6','b6'].includes(g.id)&&!g.by.includes(p)));return false},
  async place(G,p,k){const c=placeable(G,p,k);if(!c.length)return null;if(k==='yard'){const Y=yardsOf(G,p);if(Y.length>=MAXY){const f=Math.min(...Y.filter(i=>!G.worlds[i].home).map(i=>G.worlds[i].f));const d=c.filter(i=>G.worlds[i].f>f+1);if(!d.length)return null;return d.sort((a,b)=>G.worlds[b].f-G.worlds[a].f)[0]}}return c.sort((a,b)=>{const s=w=>{const x=G.worlds[w];return k==='yard'?x.f*2-dist(x.s,LAMP)*.8+x.w*.3-(AI.threat(G,p,x.s)>2?2:0)-(G.sys[x.s].w.some(j=>G.worlds[j].yard)?9:0):AI.wval(G,p,x)*.4+AI.threat(G,p,x.s)-x.bat*2};return s(b)-s(a)})[0]},
  /* is there somewhere worth going if one of those fleets could move again? */
  async refit(G,p,L){const x=G.pl[p],top=()=>AI.plans(G,p).reduce((a,z)=>Math.max(a,z.v),0),now=top();let b=null;for(const h of L){const s=G.sys[h];if(!s.fl||s.fl.o!==p)continue;s.lit=s.lit.filter(q=>q!==p);x.orders++;const v=top();x.orders--;s.lit.push(p);if(!b||v>b.v)b={h,v}}
    const build=yards(G,p).length?1.1+(x.forge>=5?.8:0):0;return b&&b.v-Math.min(now,x.orders?9:0)+.4>build?b.h:null},
  async envoy(G,p,L){const x=G.pl[p],want=Math.min(7,3+Math.ceil(G.round*.5));if(x.cap<want||x.cap<5)return null;
    /* the neighbour who could hurt most, unless they're the one who has to be stopped */
    const near=q=>{let n=0;for(const s of G.sys)if(s.fl&&s.fl.o===q){const d=Math.min(9,...G.worlds.filter(w=>w.o===p).map(w=>dist(w.s,s.i)));if(d<=2)n+=nShips(s.fl.u)*(3-d)}return n};
    const c=L.filter(q=>lampOwner(G)!==q&&G.pl[q].glory<G.target-3).map(q=>({q,v:near(q)*might(G,q)/Math.max(1,might(G,p))+(G.pl[q].orders?1.5:0)+rnd(G)})).sort((a,b)=>b.v-a.v)[0];return c&&(c.v>2||x.cap>=8)?c.q:x.cap>=8?L[0]:null},
  async ultimatum(G,p,by){const x=G.pl[p];if(lampOwner(G)===by||G.pl[by].glory>=G.target-4)return'order';const mine=might(G,p),his=might(G,by);
    const prey=G.worlds.some(w=>w.o===by&&G.sys.some(s=>s.fl&&s.fl.o===p&&dist(s.i,w.s)<=1));return(prey&&mine>his*1.15&&x.orders>=2)||x.orders>=5?'order':'truce'},
  async market(G,p,got){const x=G.pl[p],L=stall(G,p),due=G.goals.filter(g=>GOALS[g.id].pay&&GOALS[g.id].pay[0]==='crowns'&&!g.by.includes(p)).map(g=>GOALS[g.id].pay[1]).filter(n=>x.crowns>=n-2),keep=due.length?Math.min(...due):wantsVow(G,p,'v13')>.9?7:0,can=k=>L.includes(k)&&x.crowns-STALL[k]>=keep;
    /* a world somebody could take next turn comes before anything else */
    const w=can('keep')?roomy(G,p).map(i=>{const W=G.worlds[i];return{i,v:AI.threat(G,p,W.s)>W.w*.6?AI.wval(G,p,W)+(W.homeOf===p?6:0)-W.w*1.5:0}}).sort((a,b)=>b.v-a.v)[0]:null;
    if(w&&w.v>4&&!got.keep)return{t:'keep',w:w.i};if(can('order')&&x.orders<7)return{t:'order'};if(can('gambit')&&x.gambits.length<4)return{t:'gambit'};return null},
  async yard(G,p,y){return y.slice().sort((a,b)=>{const s=h=>Math.max(...G.sys[h].w.map(w=>G.worlds[w].yard?G.worlds[w].f:0))+(3-dist(h,LAMP))*.6-(G.sys[h].fl?nShips(G.sys[h].fl.u):0)*.5;return s(b)-s(a)})[0]},
  async build(G,p,h,lim){const x=G.pl[p],s=G.sys[h],u={},home=s.w.map(w=>G.worlds[w]).filter(w=>w.o===p);const saveF=G.goals.find(g=>['a5','b5'].includes(g.id)&&!g.by.includes(p));let bud=x.forge+Math.max(0,x.crowns-4);if(saveF&&x.forge+x.crowns-GOALS[saveF.id].pay[1]>=0&&!x.st.furn)bud=x.forge+x.crowns-GOALS[saveF.id].pay[1];
    const fl=()=>{const f=s.fl&&s.fl.o===p?{...s.fl.u}:{};for(const k in u)if(k!=='warden')add(f,k,u[k]);return f};const tr=k=>{const c={...u};add(c,k,1);if(buildCost(G,p,c)>bud||checkBuild(G,p,h,c,lim))return false;if(k==='skiff'){const f=fl();add(f,'skiff',1);if(loose(G,p,f)>(freeSkiff(G,p)?3:0))return false}add(u,k,1);return true};
    const all=G.sys.filter(z=>z.fl&&z.fl.o===p).reduce((a,z)=>{for(const k in z.fl.u)add(a,k,z.fl.u[k]);return a},{});const ws=home.reduce((a,w)=>a+w.w,0);let g=0;
    if(has(G,p,'plans')&&bud>=costOf(G,p,'cathedral'))tr('cathedral');
    if((all.hauler||0)<Math.min(4,1+G.round*.6))tr('hauler');
    if(!all.flag&&(all.hauler||0)+(u.hauler||0)>=1&&bud-buildCost(G,p,u)>=8&&(G.round>2||Math.random()<.4))tr('flag');
    if(G.laws.includes('escort')&&s.fl&&s.fl.o===p&&nShips(s.fl.u)+(s.fl.u.skiff||0)===1&&!sum(u))tr('skiff');
    if(x.f==='ret')for(let i=(all.cutter||0);i<Math.min(6,2+G.round*.5);i++)if(!tr('cutter'))break;
    if(['noon','choir'].includes(x.f)&&(all.lancer||0)<4){tr('lancer');if(x.f==='noon')tr('lancer')}
    {let sw=0;for(const z of G.sys)if(z.fl&&z.fl.o!==p&&dist(z.i,h)<=3)sw=Math.max(sw,z.fl.u.skiff||0);const want=Math.min(3,Math.floor(sw/3))-(all.cutter||0);for(let i=0;i<want;i++)tr('cutter')}
    {const want=wantsVow(G,p,'v5')?7:5;while(ws+(u.warden||0)<want&&g++<8)if(!tr('warden'))break}
    if(tr('warden'))tr('warden');
    for(g=0;g<8;g++){const f=fl();const r=Math.random();let ok=false;if(bud-buildCost(G,p,u)>=4||(G.pl[p].f==='verdig'&&bud-buildCost(G,p,u)>=3))ok=tr(r<.7+wantsVow(G,p,'v7')*.2?'bastion':'lancer');if(!ok)ok=tr('lancer');if(!ok)ok=tr('cutter');if(!ok)break}
    {let en=0;for(const z of G.sys)if(z.fl&&z.fl.o!==p&&dist(z.i,h)<=3)en=Math.max(en,z.fl.u.cutter||0);const mx=G.pl[p].f==='murmur'||wantsVow(G,p,'v4')>.9?6:en>=2?1:3;for(g=0;g<mx;g++)if(!tr('skiff'))break}if(sum(u)%1===0&&((u.skiff||0)+(u.warden||0))%2===1)tr('warden');return u},
  async land(G,p,h){const s=G.sys[h],l={};const peace=G.peace===G.round,own=s.w.filter(w=>G.worlds[w].o===p&&G.worlds[w].w>0);let n=s.fl.u.warden||0;
    const t=s.w.filter(w=>{const o=G.worlds[w].o;return o!==p&&!(o>=0&&(peace||barred(G,p,o)))}).sort((a,b)=>AI.wval(G,p,G.worlds[b])-AI.wval(G,p,G.worlds[a]));
    if(t.length&&own.length){let room=Math.max(0,lodge(G,p,s.fl.u)-n);const need=t.reduce((a,w)=>a+(G.worlds[w].w?Math.ceil(G.worlds[w].w*2+1):1),0);for(const w of own){const k=Math.min(room,G.worlds[w].w-1,Math.max(0,need-n));if(k>0){l[w]=-k;n+=k;room-=k}}}
    const lifted=Object.keys(l);for(const w of t){if(n<=0)break;const W=G.worlds[w];const use=W.w?Math.min(n,Math.ceil(W.w*2+1)):1;if(W.w&&simGround(G,p,use,W.o,W.w,0,30)<.35)continue;l[w]=use;n-=use}
    const took=Object.keys(l).filter(k=>l[k]>0);if(!took.length){for(const k of lifted)delete l[k]}
    else if(n>0){const k=took.sort((a,b)=>AI.wval(G,p,G.worlds[b])-AI.wval(G,p,G.worlds[a]))[0];if(k!=null&&(G.worlds[k].w||G.worlds[k].k==='lamp'||AI.threat(G,p,h)>1)){l[k]+=n;n=0}}return l},
  /* fire the Lighthouse Guns at p? Not if they are off to hurt somebody who is further ahead */
  async fire(G,q,o){if(!o){o=q;q=o.to;if(o.c)return false}const V=[...ownersAt(G,o.h)].filter(v=>v!==o.p&&v!==q),me=G.pl[q].glory,x=G.pl[o.p].glory;if(ownersAt(G,o.h).has(q))return true;if(!skill(G,q)&&rnd(G)<.3)return false;return !(V.some(v=>G.pl[v].glory>=Math.max(me,x)+2)&&(G.grudge[q+'-'+o.p]||0)<4)},
  /* shell a world whose Batteries will fire back? */
  async siege(G,p,h,bats){const f=G.sys[h].fl,b=bats.reduce((a,i)=>a+G.worlds[i].bat,0)*batDice(G),tough=armour(G,p,f.u)-(f.hurt||0);return gunDice(f.u,guns(G,p))*.5+tough*.5>=b*.5+.4},
  async shots(G,B,mx,i){const X=i?B.D:B.A,Y=i?B.A:B.D,x=G.pl[X.p],save=G.goals.some(g=>['a6','b6'].includes(g.id)&&!g.by.includes(X.p)&&x.voice+x.crowns>=GOALS[g.id].pay[1]);return Math.min(mx,save?0:x.voice+Math.max(0,x.crowns-3),nShips(Y.u)+(Y.u.skiff||0)+1)},
  /* stay and fight, or go? */
  async raid(G,p,B,o){const best=o.opts.slice().sort((a,b)=>(AI.threat(G,p,a)-(G.sys[a].fl?.5:0)-(G.sys[a].homeOf===p?.4:0))-(AI.threat(G,p,b)-(G.sys[b].fl?.5:0)-(G.sys[b].homeOf===p?.4:0)))[0];
    if(!B&&!o.dark)return null;if(!B)return(o.u.warden||0)>0&&G.sys[o.h].w.some(w=>{const W=G.worlds[w];return W.o!==p&&simGround(G,p,o.u.warden,W.o,W.w,0,40)>.45})?null:{to:best,dark:true};
    const z=X=>({...X.m,strike:0,flak:X===B.A?[0,11]:X.m.flak}),pw=simSpace(B.A.u,z(B.A),B.D.u,z(B.D),60,0,bigs(B.A.u,B.A.m.worn)-B.A.arm.left,bigs(B.D.u,B.D.m.worn)-B.D.arm.left);
    if(pw>.72&&(B.A.u.warden||0)>0||pw>.8&&!o.dark)return null;return{to:best,dark:o.dark}},
  async react(G,p,id,o){const lv=skill(G,p);if(id==='left'){const v={gang:1,purse:2.2,spare:2.6,nope:3,slip:2,turn:2,dead:2.2,rats:2.4,bought:1.6,lens:2.4,smoke:2.4,brace:2.4,fuse:1.4,pinch:1.8,look:2.4,hold:2.1,cellar:1.9,quiet:2.4,power:1.6,point:1.4,leave:1.8,heart:2}[o.id]||1.8;return v>=2+(G.pl.length>4?.2:0)||G.pl.every((y,i)=>i===p||y.passed)||Math.random()<.35}if(id==='turn')return G.worlds[o.w].w>=2||G.worlds[o.w].k==='lamp';if(id==='hold')return o.had>=2&&o.n<o.had*4;if(id==='cellar')return o.n>=2;if(id==='point'){const e=motionEv(G,p,o.id),won=o.y>o.n?e:-e,left=q=>G.pl[q].voice+G.pl[q].crowns*.3;return won<-1.4&&left(p)>=1&&left(p)>=Math.max(...G.pl.map((_,q)=>q===p?0:left(q)))*.7}
    if(id==='slip'){const me=G.sys[o.hex].fl,w=simSpace(me.u,modsFor(G,p,o.hex,true),o.u,modsFor(G,o.p,o.hex,false),40,0,me.hurt||0,0);return w<.4&&nShips(me.u)?o.opts[0]:null}
    if(id==='nope'){if(!lv)return Math.random()<.2;const q=G.pl[o.p],a=o.at||{},hit=(o.id==='dead'&&G.worlds[a.w]&&G.worlds[a.w].o===p)||(o.id==='purse'&&a.v===p)||(o.id==='rats'&&G.sys[a.hex]&&G.sys[a.hex].fl&&G.sys[a.hex].fl.o===p);return hit||(q.glory>=topG(G)&&q.glory>=G.target*.5&&o.id!=='gang'&&Math.random()<.35*lv)}
    return false},
  async choose(G,p,kind,o){const by=f=>o.slice().sort((a,b)=>f(b)-f(a))[0];
    if(kind==='copy')return by(t=>{const i=PREF[G.pl[p].f].indexOf(t);return (i>=0?8-i:0)+TECH[t].l+Math.random()*.5});
    if(kind==='flee')return o[0];if(kind==='close')return by(i=>-G.worlds[i].f);
    if(kind==='conduct'){const lead=tops(G);if(lead.includes(p)||lampOwner(G)===p)return p;return by(q=>q===p?force(G,p)*-.1+2:force(G,q)*.12+(G.grudge[q+'-'+p]||0)*.3)}
    if(kind==='trial')return by(i=>{const w=G.worlds[i];return w.o===p?-9:w.f+w.v+(w.k==='lamp'?9:0)+w.w*.4+G.pl[w.o].glory*.5+denies(G,p,w)});
    return o[0]},
  async research(G,p){const o=Object.keys(TECH).filter(t=>canTech(G,p,t));if(!o.length)return null;const pr=PREF[G.pl[p].f];const s=t=>{const i=pr.indexOf(t);const v8=wantsVow(G,p,'v8');return(i>=0?10-i:3)+(OWN[G.pl[p].f].includes(t)?7:0)+(v8&&TECH[t].s?v8*1.3*G.pl[p].tech.filter(z=>TECH[z].s===TECH[t].s).length:0)+(G.pl[p].f==='relief'&&(t==='plans'||(t==='salvo'&&!has(G,p,'plans')))?12:0)-TECH[t].l*.2+Math.random()*1.5};return o.sort((a,b)=>s(b)-s(a))[0]},
  async score(G,p,o,kind){if(!o.length)return null;const lv=skill(G,p),s=id=>{const g=GOALS[id];if(!g)return lv&&FAST.includes(id)?3.3:2.4;return g.pt*3-(g.pay?.5:0)};return o.slice().sort((a,b)=>s(b)-s(a))[0]},
  async battle(G,B,side){const X=side?B.D:B.A,Y=side?B.A:B.D,o={};if(B.kind==='ground'){if(side===0&&B.round>0&&X.u.warden*2<Y.u.warden)o.retreat=true;return o}const gs=G.pl[X.p].gambits.filter(g=>GAMBITS[g].k==='battle'&&(g!=='fuse'||nShips(X.u)>=3));const str=u=>SPACE.reduce((a,k)=>a+(u[k]||0)*(11-U[k].hit)*U[k].dice*(1+(U[k].armour||0)*.6),0);const r=str(X.u)/(str(Y.u)||1);
    if(gs.length&&r<1.8&&r>.4)o.gambit=gs.includes('fuse')&&gs.length>1?gs.find(g=>g!=='fuse'):gs[0];if(mayFlee(G,B,side)&&r<.35)o.retreat=true;return o},
  async offer(){return false},async vote(G,p,id){const x=G.pl[p],e=motionEv(G,p,id)+(skill(G,p)?0:(Math.random()-.5)*2),v=x.voice;const w=Math.min(v+(Math.abs(e)>4?Math.max(0,Math.min(3,x.crowns-2)):0),Math.ceil(Math.abs(e)*1.7+Math.random()*1.5));const n=Math.abs(e)<.2?0:w;return{y:e>0,n,bought:Math.abs(e)>2.4&&n>=3&&x.crowns>=2}}
};

/* carry a game saved under the first rules into these */
function migrate(G){if(G.harb==null&&G.round>1)G.harb=1;if(G.v>=5)return G;if(G.v===3)G.v=4;if(G.v===4){G.v=5;const m={accord:'accord',kilns:'kilns',tides:'tides',sacred:'sacred',charter:'study'};G.laws=[...new Set(G.laws.map(l=>m[l]).filter(Boolean))];G.motions=shuffle(G,Object.keys(MOTIONS));const g={draught:'spare',loyal:'spare'};G.pl.forEach(p=>{p.gambits=p.gambits.map(k=>g[k]||k).filter(k=>GAMBITS[k])});G.gdeck=[];G.sys.forEach(s=>{if(s.fl){s.fl.hurt=0;if(G.phase!=='over')Game.prototype.tidy.call({G},s.i)}});return G}if(G.v===2){G.v=3;if(G.phase!=='over')G.sys.forEach(s=>{if(!s.fl)return;const p=s.fl.o,n=s.fl.u.skiff||0;if(!s.fl.u)return;Game.prototype.tidy.call({G},s.i);G.pl[p].crowns+=Math.floor((n-(s.fl?s.fl.u.skiff||0:0))/2)});return migrate(G)}
  G.v=2;for(const p of G.pl){p.back=[];if(!FACTIONS[p.f])p.f='tallow'}const seen=new Set([...G.goals.map(g=>g.id),...G.goalDeck]);const more=Object.keys(GOALS).filter(k=>!seen.has(k));G.goalDeck.push(...shuffle(G,more.filter(k=>GOALS[k].pt===1)),...shuffle(G,more.filter(k=>GOALS[k].pt===2)));G.names=[];return migrate(G)}
/* rivals who can be given an ultimatum: anybody you aren't already at peace with */
const pressed=(G,p)=>G.pl.map((_,q)=>q).filter(q=>q!==p&&!truced(G,p,q));
const andList=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' and '+L[L.length-1];
const api={andList,STALL,stall,roomy,pressed,TURN,byTurn,turnNo,nextTo,live,truceTo,guns,mayTake,tabled,repealable,mayFlee,quietTo,quietFrom,cutAt,lightAt,lawEv,truceTo,isRet,canSnuff,darkBy,MAXY,MAXC,yardsOf,coronas,spendCost,spendable,gunsOn,dealsFor,bribe,ownersAt,humans,read,HARD,PREF,skill,barred,isSafe,unclaimed,drifts,motionEv,hasFlag,berthOf,bunks,lodge,fits,bigs,hurtOf,glare,floatYard,alone,escapes,sieged,canLand,counted,batDice,force,scorable,worn,diceOf,armour,wardenCap,gunDice,groundHit,freeShots,willTruce,settle,loose,size,yardAt,orderCost,capCost,powerTargets,buyCost,POWER,migrate,ownsHome,dealTiles,tileSpots,tileVal,modsFor,simSpace,batsAt,U,SHIPS,SPACE,FACTIONS,SCHOOLS,TECH,MANDATES,GAMBITS,GOALS,VOWS,MOTIONS,LAWTXT,HEX,NB,LAMP,Game,AI,newGame,reach,available,checkMoves,odds,simGround,canScore,progress,canTech,techCost,canPay,canFollow,placeable,yards,buildLimit,checkBuild,buildCost,costOf,truceCost,truced,income,cap,berths,nShips,sum,hitOn,moveOf,has,present,myWorlds,lampOwner,place,listU,fac,batteries,freeSkiff,dist,add};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WV=api;
})(typeof self!=='undefined'?self:this);
