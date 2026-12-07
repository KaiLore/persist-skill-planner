const fs=require('fs'),vm=require('vm'),assert=require('assert');vm.runInThisContext(fs.readFileSync(__dirname+'/i18n.js','utf8'));const testLocale=createI18n(['de','en'].map(c=>JSON.parse(fs.readFileSync(__dirname+'/locales/'+c+'.json'))));const D=testLocale.resolve(JSON.parse(fs.readFileSync(__dirname+'/data/planner-daten.json')));vm.runInThisContext(fs.readFileSync(__dirname+'/engine.js','utf8'));const E=createPlanner(D,testLocale.t);let n=0;function ok(x){assert(x);n++;}
let s=E.fresh();ok(!E.validate(s));ok(D.trees.length===25);ok(new Set(D.trees.flatMap(t=>t.nodes.map(n=>n.id))).size===590);
for(const t of D.trees){ok(t.nodes.filter(n=>n.kind==='Aktiv').length===3);ok(t.nodes.filter(n=>n.kind==='Way').length===6);const base=t.nodes.find(n=>n.tier==='T1'&&n.kind==='Aktiv');ok(!E.change(s,t.id,base.id,1).error);ok(!!E.change(s,t.id,t.nodes.find(n=>n.kind==='Enhancer').id,1).error);}
const t=D.trees.find(t=>t.id==='MINING'),base=t.nodes.find(n=>n.tier==='T1'&&n.kind==='Aktiv');s.characterLevel=11;s.caps[t.id]=20;ok(!E.validate(s));ok(JSON.stringify(E.usage(s))==='[2,0]');
s.points[t.id]={[base.id]:1};const enh=t.nodes.filter(n=>n.parent===base.id&&n.kind==='Enhancer');s.points[t.id][enh[0].id]=5;s.points[t.id][enh[1].id]=5;ok(!E.validate(s));const ways=t.nodes.filter(n=>n.parent===base.id&&n.kind==='Way');let result=E.change(s,t.id,ways[0].id,1);ok(!result.error);s=result.state;ok(E.sum(s.points[t.id])===12);ok(!E.change(s,t.id,enh[0].id,-1).error);result=E.change(s,t.id,ways[1].id,1);ok(!result.error);s=result.state;ok(s.points[t.id][ways[0].id]===0);ok(E.sum(s.points[t.id])===12);
let bad=structuredClone(s);bad.caps[t.id]=10;ok(!!E.validate(bad));bad=structuredClone(s);bad.characterLevel=10;ok(!E.validate(bad));bad=structuredClone(s);bad.points[t.id][base.id]=2;ok(!!E.validate(bad));bad=structuredClone(s);bad.points[t.id].unknown=1;ok(!!E.validate(bad));
bad=E.fresh();bad.points.MINING={'MINING-ULT':1};ok(!!E.validate(bad));bad=E.fresh();bad.points.MINING={'MINING-P1':10,'MINING-P2':5,'MINING-P3':1};ok(!!E.validate(bad)); // exceeds basic budget
ok(JSON.stringify(E.parse(JSON.parse(JSON.stringify(s))))===JSON.stringify(s));assert.throws(()=>E.parse({schemaVersion:1}));n++;
// Every tree can unlock ultimate after a reachable 45-point investment.
for(const t of D.trees){let state=E.fresh();state.characterLevel=85;state.caps[t.id]=50;for(let loop=0;loop<60&&E.sum(state.points[t.id]||{})<45;loop++){let changed=false;for(const node of t.nodes){if(node.kind==='Way'||node.kind==='Ultimate'||E.sum(state.points[t.id]||{})>=45)continue;const res=E.change(state,t.id,node.id,1);if(!res.error){state=res.state;changed=true;}}if(!changed)break;}const ult=t.nodes.find(n=>n.kind==='Ultimate'),res=E.change(state,t.id,ult.id,1);assert(!res.error,t.name+': '+res.error);n++;}
const html=fs.readFileSync(__dirname+'/Persist-Skill-Planner.html','utf8'),scripts=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);const els=new Map();function el(id){if(!els.has(id))els.set(id,{value:'',style:{setProperty(){}},files:[],textContent:id==='dataset'?JSON.stringify(D):'',setAttribute(){},click(){}});return els.get(id);}
const tooltipEvents={};const context={console,btoa,atob,document:{addEventListener:(type,handler)=>tooltipEvents[type]=handler,defaultView:{addEventListener:(type,handler)=>tooltipEvents['window-'+type]=handler},getElementById:el,querySelectorAll:()=>[],createElement:()=>({click(){}})},localStorage:{getItem:()=>null,setItem(){}},setTimeout,URL,Blob};vm.createContext(context);vm.runInContext(scripts[1],context);vm.runInContext(scripts[2],context);vm.runInContext(scripts[3],context);ok(el('nav').innerHTML.includes('Schrotflinten'));ok(el('tree').innerHTML.includes('data-node'));ok(!html.includes('id="tasklist"'));el('charlevel').value='23';el('charlevel').onchange();ok(el('charlevel').value===23);ok(!/\b(?:src|href)=["']https?:/.test(html));console.log(n+' Prüfungen bestanden.');

for(const [level,expected] of [[1,[0,0]],[9,[0,0]],[10,[1,0]],[44,[35,0]],[45,[35,1]],[46,[36,1]],[55,[44,2]],[85,[71,5]]])ok(JSON.stringify(E.earned(level))===JSON.stringify(expected));
let q=E.fresh();q.characterLevel=44;q.caps.MINING=50;ok(!E.validate(q));q.characterLevel=45;ok(!E.validate(q));ok(JSON.stringify(E.usage(q))==='[7,1]');q.caps.CONSTR=50;ok(!E.validate(q));q.characterLevel=55;ok(!E.validate(q));console.log('Zusätzliche Badge-Grenzfälle bestanden.');

ok(E.usage(q)[0]===14&&E.usage(q)[1]===2);console.log("Bedarfsplanung über verfügbare Badges hinaus bestanden.");
// Exercise actual skill handlers and tooltip instead of only generated markup.
const first=D.trees[0].nodes.find(n=>n.kind==='Aktiv'&&n.tier==='T1');const btn={dataset:{node:first.id},getBoundingClientRect:()=>({right:200,top:100})};context.window={innerWidth:1400,innerHeight:900};el('skilltooltip').offsetWidth=400;el('skilltooltip').offsetHeight=250;context.document.querySelectorAll=q=>q==='[data-node]'?[btn]:[];vm.runInContext('render()',context);btn.onmouseenter();ok(!el('skilltooltip').hidden);ok(el('skilltooltip').innerHTML.includes(first.name));el('tree').onclick({target:{closest:()=>btn},preventDefault(){}});ok(el('tree').innerHTML.includes('1/'+first.max));let prevented=false;el('tree').oncontextmenu({target:{closest:()=>btn},preventDefault(){prevented=true;}});ok(prevented);ok(el('tree').innerHTML.includes('0/'+first.max));el('tree').onclick({target:{closest:()=>btn},preventDefault(){}});el('tree').onkeydown({target:{closest:()=>btn},key:'-',preventDefault(){}});ok(el('tree').innerHTML.includes('0/'+first.max));ok(el('treebadges').innerHTML.includes('Silberner Stern'));console.log('Klicks, Rechtsklick, Tastatur und Tooltip geprüft.');
const fish=D.trees.find(t=>t.id==='FISH');ok(fish.levels.filter(x=>x.skillId==='FISH-P1').length===10);ok(fish.levels.find(x=>x.skillId==='FISH-P4'&&x.rank===5&&x.metricKey==='MetricSwimSpeed').value===25);ok(D.trees.filter(t=>t.documented).every(t=>Object.keys(t.iconVariants).length===t.nodes.length));el('iconmode').value='locked';el('iconmode').onchange();ok(el('iconmode').value==='locked');const variants={locked:'LOCK.png',unlocked:'OPEN.png'};D.trees[0].iconVariants={[first.id]:variants};vm.runInContext('D.trees[0].originalIcons={};D.trees[0].iconVariants='+JSON.stringify(D.trees[0].iconVariants)+';state.iconMode="rank";render()',context);ok(el('tree').innerHTML.includes('LOCK.png'));el('tree').onclick({target:{closest:()=>btn},preventDefault(){}});ok(el('tree').innerHTML.includes('OPEN.png'));console.log('Neue Werte, 96 Icon-Zuordnungen und Rangwechsel geprüft.');

vm.runInContext('state=E.fresh();current=D.trees[0].id;render()',context);const lockedNode=D.trees[0].nodes.find(n=>n.kind==='Enhancer');el('tree').onclick({target:{closest:()=>({dataset:{node:lockedNode.id}})},preventDefault(){}});ok(el('treestatus').textContent.startsWith('Keine Änderung:'));console.log('Delegierte Klicks auf Icon-Kindelemente und sichtbare Blockiermeldung geprüft.');
// Fill an actual tree and cross all eight badge boundaries without touching the cap selector.
let auto=E.fresh(),crossings=[];const mining=D.trees.find(t=>t.id==='MINING');
for(let loop=0;loop<80&&E.sum(auto.points.MINING||{})<50;loop++){let progress=false;for(const node of mining.nodes){if(node.kind==='Way')continue;const res=E.change(auto,'MINING',node.id,1);if(!res.error){if(res.badge)crossings.push(res.badge);auto=res.state;progress=true;}}if(!progress)break;}
ok(E.sum(auto.points.MINING)===50);ok(auto.caps.MINING===50);ok(crossings.length>0);ok(crossings.some(x=>x.kind==='ultimate'&&x.to===50));ok(E.usage(auto)[0]===7&&E.usage(auto)[1]===1);const invalid=E.change(auto,'MINING',mining.nodes[0].id,1);ok(!!invalid.error);ok(auto.caps.MINING===50);
// UI announces silver and gold badges and cancels the earlier popup timer.
context.clearTimeout=clearTimeout;vm.runInContext('badgePopup({kind:"regular",from:10,to:15})',context);ok(el('badgepopup').className==='regular');ok(el('badgepopup').innerHTML.includes('10 → 15'));vm.runInContext('badgePopup({kind:"ultimate",from:45,to:50})',context);ok(el('badgepopup').className==='ultimate');ok(el('badgepopup').innerHTML.includes('Ultimate Badge'));vm.runInContext('clearTimeout(badgeTimer)',context);console.log('Alle automatischen Badge-Schwellen und beide Popup-Farben geprüft.');

for(const [badges,expected] of [[[0,0],1],[[7,0],16],[[7,1],45],[[14,2],55],[[21,3],65],[[28,4],75],[[35,5],85],[[0,6],null],[[72,0],86]])ok(E.requiredLevel(badges)===expected);vm.runInContext('state=E.fresh();state.caps.MINING=50;render()',context);ok(el('planrequirement').innerHTML.includes('benötigt: 45'));vm.runInContext('state.caps.CONSTR=50;render()',context);ok(el('planrequirement').innerHTML.includes('benötigt: 55'));console.log('Mindestlevel, Ultimate-Engpässe und Gesamtanzeige geprüft.');
for(const [level,points] of [[1,0],[9,0],[10,1],[14,1],[15,2],[20,3],[100,19]])ok(E.perkPoints(level)===points);ok(D.perks.length===16);ok(E.perkTotal('PERK-1',3)===12);ok(E.perkTotal('PERK-17',3)===3.5);ok(!D.perks.some(p=>p.id==='PERK-15'));let ps=E.fresh();ps.perks={'PERK-1':3};ok(!E.validate(ps));ok(E.planLevel(ps)===20);ok(E.parse(JSON.parse(JSON.stringify(ps))).perks['PERK-1']===3);ps.caps.MINING=50;ok(E.planLevel(ps)===45);ps.perks['PERK-1']=4;ok(!!E.validate(ps));ps.perks={'unknown':1};ok(!!E.validate(ps));const old=E.fresh();delete old.perks;ok(!E.validate(old));vm.runInContext('state=E.fresh();state.perks={"PERK-1":3};render()',context);ok(el('perklist').innerHTML.includes('teilweise geschätzt'));ok(el('planrequirement').innerHTML.includes('benötigt: 20'));console.log('Perk-Vergabe, kumulative Ränge, Schätzmarkierungen und Build-Kompatibilität geprüft.');

const perkPlus={dataset:{perk:'PERK-1',delta:'1'}},perkMinus={dataset:{perk:'PERK-1',delta:'-1'}};context.document.querySelectorAll=q=>q==='[data-perk]'?[perkPlus,perkMinus]:[];vm.runInContext('state=E.fresh();render()',context);perkPlus.onclick();ok(el('perklist').innerHTML.includes('+6 '));ok(el('perklist').innerHTML.includes('1 von 3 Punkten'));perkPlus.onclick();ok(el('perklist').innerHTML.includes('+10 '));perkMinus.onclick();ok(el('perklist').innerHTML.includes('1 von 3 Punkten'));ok(!el('perklist').innerHTML.includes('<select'));console.log('Perk-Box: Plus, Minus, Gesamtbonus und Rangpunkte geprüft.');
// Reverse a fully trained tree; every accepted refund releases unnecessary badges.
let refund=structuredClone(auto),capsSeen=[];for(let loop=0;loop<80&&E.sum(refund.points.MINING||{});loop++){let changed=false;for(const n of [...mining.nodes].reverse()){const res=E.change(refund,'MINING',n.id,-1);if(!res.error){refund=res.state;capsSeen.push(refund.caps.MINING);ok(refund.caps.MINING>=Math.max(10,Math.ceil(E.sum(refund.points.MINING)/5)*5));changed=true;}}if(!changed)break;}ok(E.sum(refund.points.MINING)===0);ok(refund.caps.MINING===10);ok(E.planLevel(refund)===1);vm.runInContext('state=E.fresh();state.points.MINING={"MINING-T1":1};render()',context);ok(el('overviewcontent').innerHTML.includes(D.trees.find(t=>t.id==='MINING').nodes.find(n=>n.id==='MINING-T1').name));ok(el('overviewcontent').innerHTML.includes('Aktiv nutzbare Fähigkeiten'));ok(!html.includes('data-budget='));console.log('Rückbau bis null, Badge-Freigabe und neue Build-Übersicht geprüft.');
vm.runInContext('state.caps.MINING=15;switchLanguage("en")',context);ok(el('planrequirement').innerHTML.includes('Entered: 1 · required: 10'));vm.runInContext('switchLanguage("de")',context);ok(el('planrequirement').innerHTML.includes('Eingegeben: 1 · benötigt: 10'));console.log('Direkter Sprachwechsel mit Schlüsseln geprüft.');
const thief=D.trees.find(t=>t.id==='THIEVERY');ok(thief.documented);ok(thief.nodes.length===24);ok(thief.nodes.find(n=>n.id==='THIEVERY-T2').details.baseCooldownSeconds===220);ok(thief.levels.find(v=>v.skillId==='THIEVERY-T2-CD'&&v.rank===1).value===192);ok(thief.levels.find(v=>v.skillId==='THIEVERY-ULT'&&v.rank===5&&v.metric==='Sichtbarkeit nach Verlassen').value===60);const enPack=JSON.parse(fs.readFileSync(__dirname+'/locales/en.json'));ok(!enPack.reference);for(const t of D.trees)for(const n of t.nodes){ok(typeof enPack.texts[n.nameKey]==='string');ok(typeof enPack.texts[n.descriptionKey]==='string');}console.log('Dieberei und übersetzte Skilltexte in englischer Datei geprüft.');
const elec=D.trees.find(t=>t.id==='ELECTRONICS'),wood=D.trees.find(t=>t.id==='WOODWORKING');ok(elec.nodes.find(n=>n.id==='ELECTRONICS-T1').details.baseActiveWeaponDpsPercent===70);ok(elec.nodes.find(n=>n.id==='ELECTRONICS-T2').details.baseCooldownSeconds===180);ok(elec.nodes.find(n=>n.id==='ELECTRONICS-T2').details.baseHealingPercent===2);ok(wood.documented);ok(wood.levels.find(x=>x.skillId==='WOODWORKING-ULT'&&x.rank===5&&x.metric==='Abklingzeitverkürzung aktiver Fähigkeiten').value===78);ok(wood.nodes.find(n=>n.id==='WOODWORKING-T2').details.blockedMentalDebuffs===1);console.log('Elektronik-Grundwerte und Holzverarbeitungsstaffeln geprüft.');
const hunt=D.trees.find(t=>t.id==='HUNTING');ok(hunt.documented&&hunt.nodes.length===24);ok(hunt.nodes.find(n=>n.id==='HUNTING-T3').details.baseCooldownSeconds===600);ok(hunt.levels.find(v=>v.skillId==='HUNTING-T3-STA'&&v.rank===5).value===0);ok(hunt.levels.find(v=>v.skillId==='HUNTING-ULT'&&v.rank===5&&v.metric==='Schaden maximaler Ziel-HP').value===40);console.log('Jagd-Sonderstaffeln und Mine geprüft.');
const mech=D.trees.find(t=>t.id==='MECHANICS');ok(mech.documented&&mech.nodes.length===24);ok(mech.nodes.find(n=>n.id==='MECHANICS-T1').details.baseProcChancePercent===25);ok(mech.levels.find(v=>v.skillId==='MECHANICS-T3-IMP'&&v.rank===2&&v.metric==='Geblendet').value===3);ok(mech.levels.find(v=>v.skillId==='MECHANICS-T3-IMP'&&v.rank===2&&v.metric==='Benommen').value===4);ok(mech.nodes.find(n=>n.id==='MECHANICS-ULT').details.ammo===120);console.log('Mechanik-Grundwerte, Blackout-Wechselstaffeln und Geschütz geprüft.');
const street=D.trees.find(t=>t.id==='STREETSMARTS');ok(street.documented);ok(street.nodes.find(n=>n.id==='STREETSMARTS-T2').details.damageBonusPercentPerMissingHpPercent===1);ok(street.nodes.find(n=>n.id==='STREETSMARTS-T3').details.baseActiveWeaponDpsPercent===150);ok(street.levels.find(v=>v.skillId==='STREETSMARTS-ULT'&&v.rank===5&&v.metric==='Betäubt').value===4);console.log('Street-Smarts-Skalierung und Ultimate geprüft.');

const flex=D.trees.find(t=>t.id==='FLEXIBLEARMOR');ok(flex.documented&&flex.nodes.length===25);ok(flex.levels.find(v=>v.skillId==='FLEXIBLEARMOR-P2'&&v.rank===5&&v.armorPieces===7).value===320);ok(flex.levels.find(v=>v.skillId==='FLEXIBLEARMOR-P1'&&v.rank===5&&v.armorPieces===7).value===-40);vm.runInContext('state=E.fresh();current="FLEXIBLEARMOR";render()',context);ok(!el('armorpiecesfield').hidden);el('armorpieces').value='4';el('armorpieces').onchange();ok(el('armorpieces').value===4);vm.runInContext('current="MINING";render()',context);ok(el('armorpiecesfield').hidden);console.log('Rüstungstabellen, Teileauswahl und Bestehende-Build-Kompatibilität geprüft.');
const sturdy=D.trees.find(t=>t.id==='STURDYARMOR');ok(sturdy.documented&&sturdy.nodes.length===25);ok(sturdy.levels.find(v=>v.skillId==='STURDYARMOR-P4'&&v.rank===5&&v.armorPieces===7).value===40);ok(sturdy.nodes.find(n=>n.id==='STURDYARMOR-ULT').details.minimumArmorPieces===7);vm.runInContext('current="STURDYARMOR";render()',context);ok(!el('armorpiecesfield').hidden);console.log('Robuste Rüstung: Tabellen und Teileanzeige geprüft.');
const endurance=D.trees.find(t=>t.id==='ENDURANCE');ok(endurance.documented&&endurance.nodes.length===23);ok(endurance.nodes.find(n=>n.id==='ENDURANCE-P1').max===15);ok(endurance.levels.find(v=>v.skillId==='ENDURANCE-P1'&&v.rank===15).value===45);ok(endurance.nodes.find(n=>n.id==='ENDURANCE-T2').details.baseCooldownSeconds===390);ok(endurance.nodes.find(n=>n.id==='ENDURANCE-T3').details.baseCooldownSeconds===900);ok(endurance.levels.find(v=>v.skillId==='ENDURANCE-T3-STA'&&v.rank===5).value===0);ok(endurance.levels.find(v=>v.skillId==='ENDURANCE-ULT'&&v.rank===5&&v.metric==='Statuseffektdauer').value===5);console.log('Ausdauer: 15-Rang-Passiv und eigene Kosten-/CD-Staffeln geprüft.');
const aid=D.trees.find(t=>t.id==='FIRSTAID');ok(aid.nodes.find(n=>n.id==='FIRSTAID-P1').max===10);ok(aid.nodes.find(n=>n.id==='FIRSTAID-P3').max===5);ok(aid.levels.find(v=>v.skillId==='FIRSTAID-ULT'&&v.rank===5&&v.metric==='Heilung maximaler Ziel-HP').value===100);ok(aid.documented);console.log('Erste Hilfe: Passiv-Ränge, Wiederbelebung und offener Datenstatus geprüft.');

const ar=D.trees.find(t=>t.id==='ASSAULTRIFLES');ok(ar.documented);ok(ar.nodes[0].max===10);ok(ar.levels.find(v=>v.skillId==='ASSAULTRIFLES-P1'&&v.rank===10).value===35);ok(aid.nodes.find(n=>n.id==='FIRSTAID-T1').details.baseCooldownSeconds===105);ok(ar.nodes.find(n=>n.id==='ASSAULTRIFLES-ULT').details.accuracyBonusPercent===50);console.log('Focus Serum und Sturmgewehr inklusive zehn Passiv-Rängen und Ultimate geprüft.');
const rifle=D.trees.find(t=>t.id==='RIFLES');ok(rifle.documented);ok(rifle.levels.find(v=>v.skillId==='RIFLES-T1-IMP'&&v.rank===5).value===60);ok(rifle.nodes.find(n=>n.id==='RIFLES-T3').details.baseActiveWeaponDpsPercent===170);ok(rifle.levels.find(v=>v.skillId==='RIFLES-ULT'&&v.rank===5&&v.metric==='Statuseffektdauer').value===10);console.log('Gewehr: eigene Schadensstaffeln und Ultimate-Dauer geprüft.');
const mg=D.trees.find(t=>t.id==='MACHINEGUNS');ok(mg.documented&&mg.nodes[0].max===10);ok(mg.levels.find(v=>v.skillId==='MACHINEGUNS-P4'&&v.rank===5&&v.metric==='Chance auf Verwundbar').value===100);ok(mg.nodes.find(n=>n.id==='MACHINEGUNS-ULT').details.stacksPerHit);ok(mg.levels.find(v=>v.skillId==='MACHINEGUNS-ULT'&&v.rank===5&&v.metric==='Statuseffektdauer').value===10);console.log('MG: Rip & Tear und stapelnder Ultimate geprüft.');
const mp=D.trees.find(t=>t.id==='SUBMACHINEGUNS');ok(mp.documented&&mp.nodes[0].max===10);ok(mp.nodes.find(n=>n.id==='SUBMACHINEGUNS-T2').details.secondaryHitsApplyDebuffs===false);ok(mp.levels.find(v=>v.skillId==='SUBMACHINEGUNS-T2-IMP'&&v.rank===5).value===12);ok(mp.levels.find(v=>v.skillId==='SUBMACHINEGUNS-ULT'&&v.rank===5&&v.metric==='Schadensbonus').value===160);console.log('MP: Ricochet und Apex Gunman geprüft.');
const pistol=D.trees.find(t=>t.id==='PISTOLS');ok(pistol.documented);ok(pistol.nodes.find(n=>n.id==='PISTOLS-T2').details.bleedDurationSeconds===10);ok(pistol.levels.find(v=>v.skillId==='PISTOLS-T3-IMP'&&v.rank===5).metric==='Kopfschussschaden');ok(pistol.levels.find(v=>v.skillId==='PISTOLS-ULT'&&v.rank===5&&v.metric==='Schadensbonus je Treffer').value===32);console.log('Pistole: Blutungsdauer, Kopfschussschaden und Stapelbonus geprüft.');
const rev=D.trees.find(t=>t.id==='REVOLVERS');ok(rev.documented);ok(rev.levels.find(v=>v.skillId==='REVOLVERS-T2-IMP'&&v.rank===5).value===200);ok(rev.nodes.find(n=>n.id==='REVOLVERS-ULT').details.shots===6);console.log('Revolver: Schadensstaffel und automatische Schussfolge geprüft.');
const sg=D.trees.find(t=>t.id==='SHOTGUNS');ok(sg.documented);ok(sg.nodes.find(n=>n.id==='SHOTGUNS-T2').details.baseStaminaCost===85);ok(sg.nodes.find(n=>n.id==='SHOTGUNS-T2').details.baseActiveWeaponDpsPercent===100);ok(sg.nodes.find(n=>n.id==='SHOTGUNS-P4').details.maxStacks===5);ok(sg.levels.find(v=>v.skillId==='SHOTGUNS-ULT'&&v.rank===5&&v.metric==='Kritischer Schaden').value===300);console.log('Schrotflinte: bestätigte Grundwerte, Stapelregel und Ultimate geprüft.');
const axe=D.trees.find(t=>t.id==='AXES');ok(axe.documented);ok(axe.levels.find(v=>v.skillId==='AXES-T2-IMP'&&v.rank===3&&v.metric==='Aktive Waffen-DPS').value===180);ok(axe.levels.find(v=>v.skillId==='AXES-T2-IMP'&&v.rank===3&&v.metric==='Statuseffektdauer').value===7);ok(axe.nodes.find(n=>n.id==='AXES-ULT').details.hits===5);console.log('Axt: gemischte Impact-Ränge und fünf Ultimate-Treffer geprüft.');
const hammer=D.trees.find(t=>t.id==='HAMMERS');ok(hammer.documented);ok(hammer.levels.some(v=>v.skillId==='HAMMERS-T1-IMP'));ok(hammer.nodes.find(n=>n.id==='HAMMERS-T1').details.baseActiveWeaponDpsPercent===60);ok(hammer.levels.find(v=>v.skillId==='HAMMERS-ULT'&&v.rank===3&&v.metric==='Betäubt').value===3);console.log('Hammer: T1-Lücke und Ultimate-Staffeln geprüft.');

const knife=D.trees.find(t=>t.id==='KNIVES');ok(knife.documented);ok(knife.nodes.find(n=>n.id==='KNIVES-ULT').details.buffDurationSeconds===4);ok(knife.levels.find(v=>v.skillId==='KNIVES-ULT'&&v.rank===5&&v.metric==='Angriffsgeschwindigkeit').value===380);console.log('Messer-Ultimate und vervollständigter Hammer geprüft.');
const sword=D.trees.find(t=>t.id==='SWORDS');ok(sword.documented);ok(sword.nodes.find(n=>n.id==='SWORDS-T1').details.baseStaminaCost===65);ok(sword.nodes.find(n=>n.id==='SWORDS-T1').details.baseActiveWeaponDpsPercent===70);ok(sword.levels.find(v=>v.skillId==='SWORDS-T3-IMP'&&v.rank===4&&v.metric==='Aktive Waffen-DPS').value===175);ok(sword.nodes.find(n=>n.id==='SWORDS-ULT').details.attacks===3);console.log('Schwert: Grundwerte, gemischte Rangwerte und drei Ultimate-Angriffe geprüft.');
// Level-lock budgets are enforced centrally, including auto-expansion, perks and imports.
let limited=E.fresh();limited.levelLocked=true;limited.characterLevel=9;limited.caps.MINING=15;ok(E.validate(limited).includes('Badges'));limited.characterLevel=10;ok(!E.validate(limited));limited.caps.CONSTR=15;ok(E.validate(limited).includes('Badges'));limited.caps.CONSTR=10;limited.levelLocked=false;ok(!E.validate(limited));
limited=E.fresh();limited.levelLocked=true;limited.characterLevel=44;limited.caps.MINING=50;ok(E.validate(limited).includes('Badges'));limited.characterLevel=45;ok(!E.validate(limited));limited.caps.CONSTR=50;ok(E.validate(limited).includes('Badges'));limited.characterLevel=55;ok(!E.validate(limited));
limited=E.fresh();limited.levelLocked=true;limited.perks[D.perks[0].id]=1;ok(E.validate(limited).includes('Perk'));limited.characterLevel=10;ok(!E.validate(limited));limited.perks[D.perks[0].id]=2;ok(E.validate(limited).includes('Perk'));assert.throws(()=>E.parse(limited));
limited=E.fresh();limited.levelLocked=true;limited.points.MINING={'MINING-P1':10};const crossing=E.change(limited,'MINING','MINING-P2',1);ok(crossing.error.includes('Badges'));ok(limited.caps.MINING===10);limited.characterLevel=10;const allowed=E.change(limited,'MINING','MINING-P2',1);ok(!allowed.error&&allowed.state.caps.MINING===15);ok(E.change(allowed.state,'MINING','MINING-P2',-1).state.caps.MINING===10);
vm.runInContext('state=E.fresh();render()',context);el('levellock').checked=true;el('levellock').onchange();ok(vm.runInContext('state.levelLocked',context));el('charlevel').value='10';el('charlevel').onchange();ok(el('badges').innerHTML.includes('0 / 1'));ok(el('badges').innerHTML.includes('1 frei'));vm.runInContext('state.caps.MINING=15;render()',context);el('charlevel').value='9';el('charlevel').onchange();ok(vm.runInContext('state.characterLevel',context)===10);ok(el('charlevel').value===10);ok(el('feedback').textContent.includes('Level-Sperre'));el('levellock').checked=false;el('levellock').onchange();el('charlevel').value='9';el('charlevel').onchange();ok(el('badges').innerHTML.includes('1 fehlen'));
ok(!html.includes('data-tab="character"'));ok(!html.includes('data-tab="tasks"'));ok(!html.includes('id="knownissues"'));ok(html.includes('data-hint'));const dePack=JSON.parse(fs.readFileSync(__dirname+'/locales/de.json'));ok(Object.keys(dePack.texts).length>1000);ok(fs.existsSync(__dirname+'/data/schwert-daten.json'));console.log('Level-Sperre: normale/Ultimate-Badges, Perks, Import, Rückbau, UI und Datenstruktur geprüft.');
{ let named=E.fresh();named.characterName='Wolf';named.familyName='Mond';ok(E.buildFilename(named)==='Mond-Wolf.json');named.familyName='';ok(E.buildFilename(named)==='Wolf.json');named.characterName='';ok(E.buildFilename(named)==='Charakter.json');named.characterName='CON';ok(E.buildFilename(named)==='_CON.json');named.characterName='Wölfchen/?:*';named.familyName='Mönd';ok(E.buildFilename(named)==='Mönd-Wölfchen.json');named.characterName='Wolf';ok(E.parse(JSON.parse(JSON.stringify(named))).familyName==='Mönd');const old=E.fresh();delete old.characterName;delete old.familyName;ok(!E.validate(old));ok(E.validate({...old,characterName:123}).includes('Namen'));ok(E.validate({...old,familyName:'a'.repeat(81)}).includes('Namen'));
vm.runInContext('state=E.fresh();render()',context);el('charactername').value='Wolf';el('charactername').onchange();el('familyname').value='Mond';el('familyname').onchange();ok(vm.runInContext('E.buildFilename(state)',context)==='Mond-Wolf.json');ok(el('charactername').value==='Wolf');const firstCategory=D.trees[0].category;vm.runInContext('categoryOpen['+JSON.stringify(firstCategory)+']=false;render()',context);const groupStart=el('nav').innerHTML.split('</details>')[0];ok(!groupStart.split('<summary>')[0].includes(' open'));vm.runInContext('categoryOpen['+JSON.stringify(firstCategory)+']=true;render()',context);ok(el('nav').innerHTML.split('<summary>')[0].includes('open'));ok((el('nav').innerHTML.match(/<details /g)||[]).length===new Set(D.trees.map(t=>t.category)).size);console.log('Namen, Dateinamen, alte Builds und aufklappbare Kategorien geprüft.');

}
// Key catalog parity, parameter compatibility and text-only skill reworks.
const de2=JSON.parse(fs.readFileSync(__dirname+'/locales/de.json')),en2=JSON.parse(fs.readFileSync(__dirname+'/locales/en.json'));
ok(de2.schemaVersion===2&&en2.schemaVersion===2);ok(JSON.stringify(Object.keys(de2.texts))===JSON.stringify(Object.keys(en2.texts)));ok(de2.texts.TitleCharPlanner==='Charakter & Skill Planner');ok(D.trees.find(t=>t.id==='SHOTGUNS').nodes.find(n=>n.id==='SHOTGUNS-T1').name===de2.texts.SkillShotgunT1Name);
const paramsOf=s=>[...s.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)].map(m=>m[1]).sort().join('|');for(const k of Object.keys(de2.texts))ok(paramsOf(de2.texts[k])===paramsOf(en2.texts[k]));
const il=createI18n([de2,en2]);ok(il.t('BadgeRemaining',{count:7})==='7 frei');il.setCode('en');ok(il.t('BadgeRemaining',{count:7})==='7 remaining');assert.throws(()=>il.check({schemaVersion:1,code:'fr',label:'Français',strings:{},skills:{}}));assert.throws(()=>il.check({schemaVersion:2,code:'fr',label:'Français',texts:{BadgeRemaining:'Restant'}}));il.install({schemaVersion:2,code:'fr',label:'Français',texts:{BadgeRemaining:'{count} libres',SkillShotgunT1Name:'Nouveau nom'}});ok(il.t('BadgeRemaining',{count:3})==='3 libres');ok(il.t('TitleCharPlanner')===de2.texts.TitleCharPlanner);const keyData=JSON.parse(fs.readFileSync(__dirname+'/data/planner-daten.json'));const rebuilt=il.resolve(keyData);ok(rebuilt.trees.find(t=>t.id==='SHOTGUNS').nodes.find(n=>n.id==='SHOTGUNS-T1').name==='Nouveau nom');ok(keyData.trees.find(t=>t.id==='SHOTGUNS').nodes.find(n=>n.id==='SHOTGUNS-T1').name===undefined);
// Static labels and placeholders bind directly to keys; no text matching or TreeWalker.
const titleBinding={dataset:{i18n:'TitleCharPlanner'},textContent:''};const placeholderBinding={getAttribute:()=> 'LabelCharName',setAttribute(k,v){this[k]=v;}};context.document.querySelectorAll=q=>q==='[data-i18n]'?[titleBinding]:q==='[data-i18n-placeholder]'?[placeholderBinding]:[];vm.runInContext('switchLanguage("en")',context);ok(titleBinding.textContent==='Character & Skill Planner');ok(placeholderBinding.placeholder==='Character name');vm.runInContext('switchLanguage("de")',context);ok(titleBinding.textContent==='Charakter & Skill Planner');ok(placeholderBinding.placeholder==='Charaktername');
let missing=[];context.missing=missing;vm.runInContext('const normalT=I.t;I.t=(key,p)=>{if(!Object.hasOwn(I.catalog.de.texts,key))missing.push(key);return normalT(key,p);};switchLanguage("en");',context);
for(const t of D.trees){vm.runInContext('current='+JSON.stringify(t.id)+';render()',context);for(const n of t.nodes)vm.runInContext('showTip({getBoundingClientRect:()=>({right:100,top:100})},'+JSON.stringify(n.id)+')',context);}
ok(missing.length===0);vm.runInContext('switchLanguage("de")',context);ok(!fs.readFileSync(__dirname+'/app.js','utf8').includes('translateText'));ok(!fs.readFileSync(__dirname+'/app.js','utf8').includes('createTreeWalker'));console.log('DE/EN-Schlüssel, Platzhalter, Fallback, importierte Sprache, Skill-Rework, statische Texte und alle Tooltips geprüft.');

const localeKeys=Object.keys(enPack.texts);ok(localeKeys.every(k=>k.length<=44));ok(!localeKeys.some(k=>k.startsWith('Issue')));ok(!localeKeys.some(k=>k.startsWith('Text')||k.startsWith('PerkPERK')));console.log('Kurze semantische Sprachschlüssel geprüft.');

let triggerPlan=E.fresh();const triggerResult=E.change(triggerPlan,'SHOTGUNS','SHOTGUNS-T1',1);ok(!triggerResult.error);ok(triggerResult.state.points.SHOTGUNS['SHOTGUNS-T1']===1);ok(E.sum(triggerResult.state.points.SHOTGUNS)===1);
vm.runInContext('state=E.fresh();state.characterName="Wolf <Test>";categoryOpen={};render()',context);ok(el('characterheading').textContent==='Wolf <Test>');ok(el('characterheading').hidden===false);ok(!el('nav').innerHTML.includes('" open>'));vm.runInContext('state.characterName="";render()',context);ok(el('characterheading').hidden===true);console.log('Trigger Control als erster Punkt, Namensanzeige und standardmäßig geschlossene Kategorien geprüft.');
// Threshold loss keeps the allocation editable and marks dependent skills.
let gatePlan=E.fresh();gatePlan.caps.ASSAULTRIFLES=20;gatePlan.points.ASSAULTRIFLES={'ASSAULTRIFLES-P1':10,'ASSAULTRIFLES-P2':1,'ASSAULTRIFLES-P3':1};ok(!E.validate(gatePlan));const below=E.change(gatePlan,'ASSAULTRIFLES','ASSAULTRIFLES-P2',-1);ok(!below.error);ok(!E.invalidSkills(below.state,'ASSAULTRIFLES').includes('ASSAULTRIFLES-P3'));ok(E.parse(JSON.parse(JSON.stringify(below.state))).points.ASSAULTRIFLES['ASSAULTRIFLES-P3']===1);ok(!E.change(below.state,'ASSAULTRIFLES','ASSAULTRIFLES-P3',1).error);const fixed=E.change(below.state,'ASSAULTRIFLES','ASSAULTRIFLES-P2',1);ok(!fixed.error);ok(!E.invalidSkills(fixed.state,'ASSAULTRIFLES').length);
let orphan=E.fresh();orphan.points.MINING={'MINING-T1':1,'MINING-T1-CD':5,'MINING-T1-STA':5,'MINING-T1-WAY-BERSERKER':1};orphan.caps.MINING=15;const lostWay=E.change(orphan,'MINING','MINING-T1-CD',-1);ok(!lostWay.error);ok(E.invalidSkills(lostWay.state,'MINING').includes('MINING-T1-WAY-BERSERKER'));const lostBase=E.change(orphan,'MINING','MINING-T1',-1);ok(!lostBase.error);ok(E.invalidSkills(lostBase.state,'MINING').includes('MINING-T1-CD'));ok(E.invalidSkills(lostBase.state,'MINING').includes('MINING-T1-WAY-BERSERKER'));
context.gateWarningState=lostWay.state;vm.runInContext('state=gateWarningState;current="MINING";render()',context);ok(el('tree').innerHTML.includes('unmet'));ok(el('tree').innerHTML.includes('skill-warning'));ok(el('buildwarnings').innerHTML.includes('Voraussetzungen'));ok(el('overviewcontent').innerHTML.includes('Voraussetzungen'));console.log('Rückskillen: Schwellenverlust, abhängige Skills und Ways, Wiederherstellung, Import und Warnanzeigen geprüft.');

// Required build level appears next to the unchanged character level only on deficit.
context.document.querySelectorAll=q=>q==='[data-perk]'?[perkPlus,perkMinus]:[];
vm.runInContext('state=E.fresh();render()',context);ok(el('planrequirement').hidden);
perkPlus.onclick();ok(Number(el('charlevel').value)===1);ok(!el('planrequirement').hidden);ok(el('planrequirement').innerHTML.includes('Eingegeben: 1 · benötigt: 10'));
perkPlus.onclick();ok(Number(el('charlevel').value)===1);ok(el('planrequirement').innerHTML.includes('benötigt: 15'));
el('charlevel').value='15';el('charlevel').onchange();ok(el('planrequirement').hidden);
perkMinus.onclick();ok(Number(el('charlevel').value)===15);ok(el('planrequirement').hidden);
vm.runInContext('state=E.fresh();state.caps.MINING=50;render()',context);ok(!el('planrequirement').hidden);ok(el('planrequirement').innerHTML.includes('benötigt: 45'));
vm.runInContext('state=E.fresh();state.levelLocked=true;render()',context);perkPlus.onclick();ok(Number(el('charlevel').value)===1);ok(vm.runInContext('E.sum(state.perks)',context)===0);ok(el('planrequirement').hidden);
ok(html.includes('aria-describedby="planrequirement"'));ok(!html.includes('<section id="planrequirement"'));
console.log('Levelbedarf neben Eingabefeld: Perks, Badges, ausreichende Stufe und Level-Sperre geprüft.');

// Every documented impact rank is read as a final value (not added a second time).
let impactCases=0;for(const tree of D.trees)for(const base of tree.nodes.filter(n=>n.kind==='Aktiv')){const imp=tree.nodes.find(n=>n.parent===base.id&&n.id.endsWith('-IMP'));for(let rank=1;rank<=5;rank++){const plan=E.fresh();plan.points[tree.id]={[base.id]:1,[imp.id]:rank};const effective=E.effectiveSkill(plan,tree.id,base.id),rows=tree.levels.filter(v=>v.skillId===imp.id&&v.rank===rank);if(!rows.length){ok(effective.missingImpact);continue;}for(const row of rows){const value=effective.values.find(v=>v.metricKey===row.metricKey);assert(value,base.id+' '+row.metricKey);ok(value.value===(value.mode==='add'?value.base+row.value:row.value));impactCases++;}}}
let deadlockPlan=E.fresh();deadlockPlan.points.MECHANICS={'MECHANICS-T1':1,'MECHANICS-T1-IMP':2};ok(E.effectiveSkill(deadlockPlan,'MECHANICS','MECHANICS-T1').params.effect0===52);
context.deadlockPlan=deadlockPlan;vm.runInContext('state=deadlockPlan;current="MECHANICS";render()',context);const stripMarkup=s=>s.replace(/<[^>]*>/g,'');ok(stripMarkup(el('overviewcontent').innerHTML).includes('52 % Chance'));ok(!stripMarkup(el('overviewcontent').innerHTML).includes('25 % Chance'));ok(el('overviewcontent').innerHTML.includes('debuff-physical'));
vm.runInContext('showTip({getBoundingClientRect:()=>({right:200,top:100})},"MECHANICS-T1")',context);ok(stripMarkup(el('skilltooltip').innerHTML).includes('52 % Chance'));
vm.runInContext('state.points.MECHANICS["MECHANICS-T1-IMP"]=0;render()',context);ok(stripMarkup(el('overviewcontent').innerHTML).includes('25 % Chance'));
vm.runInContext('state.points.MECHANICS["MECHANICS-T1-IMP"]=2;switchLanguage("en")',context);ok(stripMarkup(el('overviewcontent').innerHTML).includes('52% chance'));
for(const code of ['de','en']){vm.runInContext('switchLanguage('+JSON.stringify(code)+')',context);for(const tree of D.trees)for(const base of tree.nodes.filter(n=>n.effectiveDescriptionKey)){const plan=E.fresh(),imp=tree.nodes.find(n=>n.parent===base.id&&n.id.endsWith('-IMP'));plan.points[tree.id]={[base.id]:1,[imp.id]:2};context.effectPlan=plan;context.effectTree=tree.id;context.effectId=base.id;const text=vm.runInContext('state=effectPlan;skillDescription(D.trees.find(t=>t.id===effectTree),D.trees.find(t=>t.id===effectTree).nodes.find(n=>n.id===effectId))',context);ok(!/\{effect\d+\}/.test(text));}}
vm.runInContext('switchLanguage("de")',context);
ok(vm.runInContext('richText("physische Debuffs, mentale Debuffs, Statuseffekt Statuseffekte Statuseffekten, HP Ausweichen Absorption")',context).includes('status-effect'));ok(vm.runInContext('richText("<img src=x onerror=alert(1)>")',context).includes('&lt;img'));
const armorPlan=E.fresh();armorPlan.points.FLEXIBLEARMOR={'FLEXIBLEARMOR-T2':1,'FLEXIBLEARMOR-T2-IMP':2};armorPlan.armorPieces=7;ok(E.effectiveSkill(armorPlan,'FLEXIBLEARMOR','FLEXIBLEARMOR-T2').params.effect0===30);armorPlan.armorPieces=1;ok(E.effectiveSkill(armorPlan,'FLEXIBLEARMOR','FLEXIBLEARMOR-T2').params.effect0===9);
const axePlan=E.fresh();axePlan.points.AXES={'AXES-T2':1,'AXES-T2-IMP':4};const axeValues=E.effectiveSkill(axePlan,'AXES','AXES-T2').params;ok(axeValues.effect0===180&&axeValues.effect1===6&&axeValues.effect2===7&&axeValues.effect3===50);
console.log(impactCases+' Impact-Endwerte sowie Deadlock in Übersicht/Tooltip, DE/EN, Farben, Rüstung und Mehrfacheffekte geprüft.');

// Fishing: alternating enhancements retain previous improvements, no additive stacking.
const fishTrauma=[1,2,2,3,3,4],fishDazed=[1,1,2,2,3,3],fishSteadfast=[10,12,14,16,18,20];
for(let rank=0;rank<=5;rank++){const plan=E.fresh();plan.points.FISH={'FISH-T1':1,'FISH-T1-IMP':rank,'FISH-T2':1,'FISH-T2-IMP':rank};const t1=E.effectiveSkill(plan,'FISH','FISH-T1'),t2=E.effectiveSkill(plan,'FISH','FISH-T2');ok(t1.params.effect0===fishTrauma[rank]);ok(t1.params.effect1===fishDazed[rank]);ok(t2.params.effect0===fishSteadfast[rank]);ok(!t1.missingImpact&&!t2.missingImpact);}
vm.runInContext('switchLanguage("de");state=E.fresh();state.caps.FISH=20;state.points.FISH={"FISH-T1":1,"FISH-T1-IMP":3,"FISH-T2":1,"FISH-T2-IMP":2};current="FISH";render()',context);const fishOverview=stripMarkup(el('overviewcontent').innerHTML);ok(fishOverview.includes('Benommen 2 s und Traumatisiert 3 s'));ok(fishOverview.includes('Blockiert 14 s lang'));ok(!el('overviewcontent').innerHTML.includes('Für diesen Skill fehlen'));console.log('Angeln T1/T2: alle Ränge, kumulative Dauerwechsel und Build-Übersicht geprüft.');

// Rank tables group every effect for one rank on a single row.
vm.runInContext('current="FISH";showTip({getBoundingClientRect:()=>({right:200,top:100})},"FISH-T1-IMP")',context);let groupedRows=[...el('skilltooltip').innerHTML.matchAll(/<div class="rank-value-row" role="listitem">([\s\S]*?)<\/div>/g)].map(m=>stripMarkup(m[1]));ok(groupedRows.length===5);ok(groupedRows[0].includes('1: Traumatisiert für 2 s · Benommen für 1 s'));ok(groupedRows[1].includes('2: Traumatisiert für 2 s · Benommen für 2 s'));
vm.runInContext('current="AXES";showTip({getBoundingClientRect:()=>({right:200,top:100})},"AXES-T2-IMP")',context);groupedRows=[...el('skilltooltip').innerHTML.matchAll(/<div class="rank-value-row" role="listitem">([\s\S]*?)<\/div>/g)].map(m=>stripMarkup(m[1]));ok(groupedRows.length===5);ok(groupedRows.every(row=>row.split(' · ').length===4));
vm.runInContext('switchLanguage("en");current="FISH";showTip({getBoundingClientRect:()=>({right:200,top:100})},"FISH-T1-IMP")',context);ok(stripMarkup(el('skilltooltip').innerHTML).includes('1: Traumatized for 2 s · Dazed for 1 s'));vm.runInContext('switchLanguage("de")',context);console.log('Rangweise Gruppierung aller Boni inklusive Angeln, Axt und Sprachwechsel geprüft.');

// User-confirmed base damage, bleed duration and single-instance bleed behavior.
ok(D.trees.find(t=>t.id==='MINING').nodes.find(n=>n.id==='MINING-T1').details.baseDamageWeaponDpsPercent===90);ok(!D.trees.find(t=>t.id==='MINING').nodes.find(n=>n.id==='MINING-T1').details.inferenceStatusKey);ok(D.trees.find(t=>t.id==='RIFLES').nodes.find(n=>n.id==='RIFLES-T3').details.bleedDurationSeconds===20);
vm.runInContext('state=E.fresh();state.points.RIFLES={"RIFLES-T3":1,"RIFLES-T3-IMP":2};state.caps.RIFLES=35;render()',context);ok(stripMarkup(el('overviewcontent').innerHTML).includes('Blutung für 20 s'));ok(stripMarkup(el('overviewcontent').innerHTML).includes('210 % aktive Waffen-DPS'));console.log('Orebreaker-Basis und verstärkter Red Mist mit 20 s Blutung geprüft.');

// Unlock thresholds count points already allocated before purchasing the new skill.
let unlockPlan=E.fresh();unlockPlan.caps.ASSAULTRIFLES=35;unlockPlan.points.ASSAULTRIFLES={'ASSAULTRIFLES-P1':10,'ASSAULTRIFLES-P2':5};ok(!E.change(unlockPlan,'ASSAULTRIFLES','ASSAULTRIFLES-T2',1).error);unlockPlan.points.ASSAULTRIFLES['ASSAULTRIFLES-P1']=9;ok(!E.change(unlockPlan,'ASSAULTRIFLES','ASSAULTRIFLES-T2',1).error);
for(const tree of D.trees)for(const node of tree.nodes.filter(n=>!n.parent)){if(node.id.endsWith('-T2'))ok(node.gate===10);if(node.id.endsWith('-T3'))ok(node.gate===25);if(node.kind==='Ultimate')ok(node.gate===45);}
console.log('T2/T3: 10/25 vergebene Punkte, Ultimate 45 Punkte geprüft.');

// Passive summaries show current-rank bonuses and respect the selected armor pieces.
vm.runInContext('state=E.fresh();state.points.MECHANICS={"MECHANICS-P1":3,"MECHANICS-T1":1};render()',context);ok(el('overviewcontent').innerHTML.includes('passive-list'));ok(el('overviewcontent').innerHTML.includes('passive-bonuses'));ok(el('overviewcontent').innerHTML.includes('overview-skill-grid'));const passiveExpected=D.trees.find(t=>t.id==='MECHANICS').levels.find(v=>v.skillId==='MECHANICS-P1'&&v.rank===3);ok(stripMarkup(el('overviewcontent').innerHTML).includes(passiveExpected.metric+': '+new Intl.NumberFormat('de').format(passiveExpected.value)));
vm.runInContext('state=E.fresh();state.points.FLEXIBLEARMOR={"FLEXIBLEARMOR-P1":2};state.armorPieces=7;render()',context);const passiveArmor7=stripMarkup(el('overviewcontent').innerHTML);vm.runInContext('state.armorPieces=1;render()',context);ok(passiveArmor7!==stripMarkup(el('overviewcontent').innerHTML));ok(!el('overviewcontent').innerHTML.includes('undefined'));console.log('Passiv-Bonilisten, aktueller Rang, Rüstungsszenario und Skill-Raster geprüft.');

vm.runInContext('state=E.fresh();state.points.MECHANICS={"MECHANICS-P1":1};state.points.FISH={"FISH-P1":1};render()',context);ok(el('overviewcontent').innerHTML.includes('overview-tree-grid'));ok((el('overviewcontent').innerHTML.match(/class="card overview-tree-card"/g)||[]).length===2);console.log('Build-Übersicht: zwei Skillbaum-Boxen im gemeinsamen Raster geprüft.');

// 0.7.0.8: badges alone never unlock gated skills. All trees can reach every tier.
function invested(tree,amount){let state=E.fresh();state.caps[tree.id]=50;for(let loop=0;loop<60&&E.sum(state.points[tree.id]||{})<amount;loop++){let changed=false;for(const node of tree.nodes){if(node.kind==='Way'||node.kind==='Ultimate'||E.sum(state.points[tree.id]||{})>=amount)continue;const res=E.change(state,tree.id,node.id,1);if(!res.error){state=res.state;changed=true;}}if(!changed)break;}assert(E.sum(state.points[tree.id])===amount);return state;}
for(const tree of D.trees){
 const empty=E.fresh();empty.caps[tree.id]=50;ok(!E.validate(empty));
 for(const node of tree.nodes.filter(n=>!n.parent&&n.gate>0))ok(!!E.change(empty,tree.id,node.id,1).error);
 const full=invested(tree,45),ultimate=tree.nodes.find(n=>n.kind==='Ultimate');
 full.caps[tree.id]=45;const result=E.change(full,tree.id,ultimate.id,1);ok(!result.error);ok(result.state.caps[tree.id]===50);ok(result.badge.kind==='ultimate');
 const locked=structuredClone(full);locked.levelLocked=true;locked.characterLevel=44;ok(!!E.change(locked,tree.id,ultimate.id,1).error);locked.characterLevel=45;ok(!E.change(locked,tree.id,ultimate.id,1).error);
 const refund=E.change(result.state,tree.id,ultimate.id,-1);ok(!refund.error);ok(refund.state.caps[tree.id]===45);
 context.lockTreeId=tree.id;vm.runInContext('state=E.fresh();current=lockTreeId;state.caps[current]=50;render()',context);
 for(const passive of tree.nodes.filter(n=>n.kind==='Passiv'&&n.gate>0)){
  context.lockPassiveId=passive.id;ok(vm.runInContext('node(tree().nodes.find(n=>n.id===lockPassiveId)).includes("class=\\"skill-lock\\"")',context));
 }
}
let loss=E.fresh();loss.caps.MINING=15;loss.points.MINING={'MINING-P1':9,'MINING-T1':1,'MINING-T2':1};ok(!E.validate(loss));
loss=E.change(loss,'MINING','MINING-P1',-1).state;ok(E.invalidSkills(loss,'MINING').includes('MINING-T2'));ok(!!E.validate(loss));ok(!E.validate(E.parse(loss),true));
ok(!E.change(loss,'MINING','MINING-P1',1).error);
vm.runInContext('state=E.fresh();current="MINING";editNode("MINING-ULT",1)',context);ok(!vm.runInContext('state.points.MINING?.["MINING-ULT"]',context));
ok(html.includes('data-i18n="NoteTreeLevelUnlock"'));console.log('0.7.0.8: alle Bäume, Punkteschwellen, Ultimates, Badge-Budget, Schlösser und Rücknahme geprüft.');

// Removed recoil perk must not invalidate existing builds or consume their budget.
const legacyRecoil=E.fresh();legacyRecoil.characterLevel=10;legacyRecoil.levelLocked=true;legacyRecoil.perks={'PERK-15':3,'PERK-1':1};
const migratedRecoil=E.parse(legacyRecoil);ok(!Object.hasOwn(migratedRecoil.perks,'PERK-15'));ok(migratedRecoil.perks['PERK-1']===1);ok(legacyRecoil.perks['PERK-15']===3);ok(!E.validate(migratedRecoil));ok(E.perkRequired(migratedRecoil)===10);
legacyRecoil.perks['PERK-15']=4;assert.throws(()=>E.parse(legacyRecoil));
ok(!JSON.stringify(D).includes('recoilReductionPercent'));ok(!JSON.stringify(D).includes('MetricRecoil'));
const patchLabels=JSON.parse(fs.readFileSync(__dirname+'/locales/de.json')).texts;ok(patchLabels.PatchCombatRules.includes('Momentum'));ok(patchLabels.PatchCombatRules.includes('Charaktermenü'));
console.log('0.7.0.0: alter Perk-Import, freie Punkte, ungültige Ränge, entfernte Rückstoßwerte und getrennte Waffenspecials geprüft.');

// Run inside the existing planner test context after test.cjs initializes its DOM.
for(const code of ['de','en']){
 context.helpLanguage=code;
 vm.runInContext('switchLanguage(helpLanguage);state=E.fresh();current="MINING";showTip({getBoundingClientRect:()=>({right:100,top:100})},"MINING-T3")',context);
 const standardTip=el('skilltooltip').innerHTML;
 ok(standardTip.includes(code==='de'?'Strg':'Ctrl'));
 const stateBefore=vm.runInContext('JSON.stringify(state)',context);
 tooltipEvents.keydown({key:'Control',ctrlKey:true});
 ok(el('skilltooltip').innerHTML.includes('status-help'));
 ok(el('skilltooltip').innerHTML.includes(code==='de'?'Blutung':'Bleeding'));
 ok(el('skilltooltip').innerHTML.includes('2 %'));
 ok(vm.runInContext('JSON.stringify(state)',context)===stateBefore);
 tooltipEvents.keyup({key:'Control',ctrlKey:false});
 ok(el('skilltooltip').innerHTML===standardTip);
 tooltipEvents.keydown({key:'Control',ctrlKey:true});
 tooltipEvents['window-blur']();ok(el('skilltooltip').hidden);
 ok(vm.runInContext('!controlHeld&&activeTooltip===null',context));
 vm.runInContext('showTip({getBoundingClientRect:()=>({right:100,top:100})},"MINING-P1")',context);
 tooltipEvents.keydown({key:'Control',ctrlKey:true});
 ok(!el('skilltooltip').innerHTML.includes('class="status-help"'));
 tooltipEvents.keyup({key:'Control',ctrlKey:false});
}
ok(vm.runInContext('relevantStatusHelp("Verkrüppelt Crippled Verkrüppelt").filter(x=>x[0]==="crippled").length',context)===1);
ok(vm.runInContext('relevantStatusHelp("Heilen").length',context)===0);
ok(vm.runInContext('relevantStatusHelp("Unterdrückt, Angewidert, Abgelenkt").filter(x=>["suppressed","disgusted","distracted"].includes(x[0])).length',context)===3);
// Hostile text from an imported language pack is displayed as text, never markup.
vm.runInContext('I.install({schemaVersion:2,code:"fr",label:"Test",texts:{GlossaryHasteName:"<img src=x onerror=alert(1)>",GlossaryHasteDesc:"<script>alert(1)</script>"}})',context);
const safeHelp=vm.runInContext('statusHelpContent(STATUS_HELP.filter(x=>x[0]==="haste"))',context);
ok(!safeHelp.includes('<img'));ok(!safeHelp.includes('<script>'));ok(safeHelp.includes('&lt;img'));
vm.runInContext('switchLanguage("de");hideTip();controlHeld=false',context);
console.log('Strg/Ctrl-Tooltips: DE/EN, passende Effekte, Loslassen, Fokusverlust, keine Skilländerung, Wortgrenzen und sichere Textausgabe geprüft.');
for(const code of ['de','en']){
 context.helpLanguage=code;
 vm.runInContext('switchLanguage(helpLanguage);state=E.fresh();current="MECHANICS";showTip({getBoundingClientRect:()=>({right:100,top:100})},"MECHANICS-T2");setControlHelp(true)',context);
 for(const term of (code==='de'?['Spott','Befriedet','Aggro','Nicht-Spieler']:['Taunt','Pacified','Aggro','Non-player']))ok(el('skilltooltip').innerHTML.includes(term));
 vm.runInContext('setControlHelp(false);current="CONSTR";showTip({getBoundingClientRect:()=>({right:100,top:100})},"CONSTR-T2-WAY-UNBOUND");setControlHelp(true)',context);
 for(const term of (code==='de'?['Verkrüppelt','Gelähmt','Unterdrückt','−60']:['Crippled','Slowed','Suppressed','−60']))ok(el('skilltooltip').innerHTML.includes(term));
 vm.runInContext('setControlHelp(false);hideTip()',context);
}
ok(vm.runInContext('relevantStatusHelp("Paralysiert Paralysis Paralyzed Rooted").length',context)===0);
const glossaryDe=JSON.parse(fs.readFileSync(__dirname+'/locales/de.json')).texts;
ok(glossaryDe.EffectParalyzed==='Paralysiert');ok(!glossaryDe.SkillRevolverT3Way1Desc.includes('Mausachsen invertiert'));ok(glossaryDe.EffectTraumatized.includes('Mausachsen invertiert'));
ok(!glossaryDe.SkillAssaultRifleT3Desc.includes('kritischen Schaden'));ok(glossaryDe.TreeVulnerableDesc.includes('Schaden durch alle Angriffe'));
ok(glossaryDe.GlossaryStunnedDesc.includes('keine Gegenstände'));ok(glossaryDe.GlossaryDisarmedDesc.includes('keine Waffen'));
vm.runInContext('switchLanguage("de")',context);
console.log('Screenshot-Abgleich: Spott, Befriedung, Aggro, Nicht-Spieler, Unbound, Traumatisiert und getrennte Paralysiert-Bezeichnung geprüft.');
// Generic definitions belong only to Ctrl help; durations and skill bonuses remain.
for(const code of ['de','en']){
 context.helpLanguage=code;
 const cases=[['ASSAULTRIFLES','ASSAULTRIFLES-T1','−40'],['ASSAULTRIFLES','ASSAULTRIFLES-T3','+25'],['REVOLVERS','REVOLVERS-T3-WAY-1','axes'],['FISH','FISH-T2','+35'],['FISH','FISH-T3-WAY-TRAPPER','−60'],['BOTANY','BOTANY-T2','do not attack'],['CONSTR','CONSTR-T2-WAY-UNBOUND','Crippled']];
 for(const [treeId,nodeId,englishDefinition] of cases){
  const t=D.trees.find(t=>t.id===treeId),node=t.nodes.find(n=>n.id===nodeId);
  // Some Way IDs use their names; locate those through their translation keys.
  const fallback=node||t.nodes.find(n=>n.descriptionKey===({REVOLVERS:'SkillRevolverT3Way1Desc',FISH:nodeId.includes('FUGITIVE')?'SkillFishingT2WayFUGITIVEDesc':'SkillFishingT3WayTRAPPERDesc',CONSTR:'SkillConstructionT2WayUNBOUNDDesc'})[treeId]);
  assert(fallback,nodeId);context.cleanTreeId=treeId;context.cleanNodeId=fallback.id;
  vm.runInContext('switchLanguage(helpLanguage);state=E.fresh();current=cleanTreeId;showTip({getBoundingClientRect:()=>({right:100,top:100})},cleanNodeId)',context);
  const normal=el('skilltooltip').innerHTML.replace(/<[^>]*>/g,'');
  const detail=code==='de'?({'axes':'Mausachsen','do not attack':'greifen nicht an','Crippled':'Verkrüppelt'})[englishDefinition]||englishDefinition:englishDefinition;
  ok(!normal.includes(detail));
  tooltipEvents.keydown({key:'Control',ctrlKey:true});
  ok(el('skilltooltip').innerHTML.replace(/<[^>]*>/g,'').includes(detail));
  tooltipEvents.keyup({key:'Control',ctrlKey:false});ok(el('skilltooltip').innerHTML.replace(/<[^>]*>/g,'')===normal);
 }
}
vm.runInContext('switchLanguage("de");hideTip()',context);
console.log('Aufgeräumte DE/EN-Tooltips: allgemeine Wirkungen nur unter Strg, einschließlich Detailfelder und verschachtelter Begriffserklärungen.');
// Enhancers change current values, while the separately labelled base facts stay fixed.
for(const code of ['de','en']){
 context.baseFactLanguage=code;
 for(const tree of D.trees)for(const node of tree.nodes.filter(n=>n.kind==='Aktiv'&&n.details?.baseCooldownSeconds!==undefined&&n.details?.baseStaminaCost!==undefined)){
  context.baseFactTree=tree.id;context.baseFactNode=node.id;
  vm.runInContext('switchLanguage(baseFactLanguage);state=E.fresh();current=baseFactTree;state.caps[current]=50;state.points[current]={[baseFactNode]:1}',context);
  for(const rank of [0,1,5]){
   context.baseFactRank=rank;
   const result=vm.runInContext(`(()=>{const t=tree(),n=t.nodes.find(n=>n.id===baseFactNode);for(const suffix of ['CD','STA']){const child=t.nodes.find(x=>x.parent===n.id&&x.id.endsWith('-'+suffix));if(child)state.points[current][child.id]=baseFactRank;}return {facts:skillFacts(t,n),values:E.effectiveSkill(state,current,n.id).values,base:n.details};})()`,context);
   const cdLabel=code==='de'?'Grund-Abklingzeit (s)':'Base cooldown (s)',staLabel=code==='de'?'Grundkosten Ausdauer':'Base stamina cost';
   ok(result.facts.includes(cdLabel+': '+result.base.baseCooldownSeconds));ok(result.facts.includes(staLabel+': '+result.base.baseStaminaCost));
   for(const metric of ['MetricCooldown','MetricStaminaCost']){
    const value=result.values.find(v=>v.metricKey===metric);assert(value);
    if(rank>0){const child=tree.nodes.find(x=>x.parent===node.id&&x.id.endsWith(metric==='MetricCooldown'?'-CD':'-STA'));const row=tree.levels.find(x=>x.skillId===child?.id&&x.rank===rank);if(row)ok(value.value===row.value);}
   }
  }
 }
}
vm.runInContext('switchLanguage("de");hideTip()',context);
console.log('Grundkosten und Grund-Abklingzeit aller aktiven Skills bleiben bei Enhancer-Rang 0/1/5 unverändert; aktuelle Werte werden weiterhin reduziert (DE/EN).');
// Patch bounds and changed stat categories must reach the live calculations.
for(const [id,base,maximum] of [
 ['AXES-T1',80,180],['HAMMERS-T1',60,160],['HAMMERS-T2',70,140],['KNIVES-T1',40,80],
 ['SWORDS-T1',70,170],['ASSAULTRIFLES-T1',30,60],['ASSAULTRIFLES-T2',150,275],
 ['MACHINEGUNS-T1',20,50],['MACHINEGUNS-T2',10,50],['PISTOLS-T3',50,100],
 ['REVOLVERS-T1',25,50],['REVOLVERS-T3',130,280],['RIFLES-T1',30,60],
 ['SHOTGUNS-T1',20,40],['SHOTGUNS-T3',60,120]
]){
 const treeId=id.split('-')[0],plan=E.fresh();
 ok(E.effectiveSkill(plan,treeId,id).params.effect0===base);
 plan.points[treeId]={[id+'-IMP']:1};
 ok(E.effectiveSkill(plan,treeId,id).values[0].noteKey===(["RIFLES-T1","RIFLES-T2","RIFLES-T3","SHOTGUNS-T1","SHOTGUNS-T2","SHOTGUNS-T3","ASSAULTRIFLES-T1","ASSAULTRIFLES-T2","ASSAULTRIFLES-T3","REVOLVERS-T1","REVOLVERS-T2","REVOLVERS-T3","PISTOLS-T1","PISTOLS-T2","PISTOLS-T3","SUBMACHINEGUNS-T1","SUBMACHINEGUNS-T2","SUBMACHINEGUNS-T3","MACHINEGUNS-T1","MACHINEGUNS-T2","MACHINEGUNS-T3"].includes(id)||["MACHINEGUNS-T3", "RIFLES-T1", "RIFLES-T2", "HAMMERS-T2", "CONSTR-T1", "HUNTING-T1", "ASSAULTRIFLES-T2", "PISTOLS-T2", "REVOLVERS-T3", "RIFLES-T3", "SHOTGUNS-T2", "AXES-T1", "HAMMERS-T1", "HAMMERS-T3", "KNIVES-T3", "SWORDS-T1", "BOTANY-T3", "ELECTRONICS-T1", "FISH-T3", "MINING-T1", "STREETSMARTS-T3", "WOODWORKING-T1"].includes(id)?undefined:'NoteEstimatedPatchRank'));
 plan.points[treeId][id+'-IMP']=5;
 const result=E.effectiveSkill(plan,treeId,id);
 ok(result.params.effect0===maximum);ok(!result.values[0].noteKey);ok(!result.missingImpact);
}
const zeroed=E.effectiveSkill(E.fresh(),'MACHINEGUNS','MACHINEGUNS-T2').values;
ok(zeroed.some(v=>v.metricKey==='MetricCriticalHitChance'&&v.value===10));
ok(zeroed.some(v=>v.metricKey==='MetricCritDamage'&&v.value===30));
ok(zeroed.some(v=>v.metricKey==='MetricAccuracy'&&v.value===30));
ok(!zeroed.some(v=>v.metricKey==='MetricDamageBonus'));
ok(E.effectiveSkill(E.fresh(),'RIFLES','RIFLES-ULT').values.some(v=>v.metricKey==='MetricHeadshotDamage'&&v.value===20));
ok(D.gamePatch==='0.7.0.10');
console.log('0.7.0.5: neue Grund- und Endwerte, gekennzeichnete Zwischenränge und geänderte Schadensarten geprüft.');
// Fixed melee geometry must be displayed for ordinary skills, including professions.
for(const id of ['AXES-T1','AXES-T2','HAMMERS-T1','HAMMERS-T3','KNIVES-T2','KNIVES-T3','SWORDS-T1','SWORDS-T3','FISH-T1','MINING-T1','BOTANY-T3','THIEVERY-T3','WOODWORKING-T1','STREETSMARTS-T1','STREETSMARTS-T3']){
 const tree=D.trees.find(t=>t.nodes.some(n=>n.id===id)),node=tree.nodes.find(n=>n.id===id);
 ok(node.details.rangeMeters===3.5);ok(node.details.attackConeDegrees===90);
 for(const code of ['de','en']){
  context.geometryLanguage=code;context.geometryTree=tree.id;context.geometryNode=id;
  vm.runInContext('switchLanguage(geometryLanguage);state=E.fresh();current=geometryTree;showTip({getBoundingClientRect:()=>({right:100,top:100})},geometryNode)',context);
  const text=el('skilltooltip').innerHTML.replace(/<[^>]*>/g,'');
  ok(text.includes((code==='de'?'Reichweite (m)':'Range (m)')+': 3.5'));
  ok(text.includes((code==='de'?'Angriffswinkel (°)':'Attack arc (°)')+': 90'));
 }
}
for(const [id,angle] of [['SWORDS-ULT',180],['AXES-ULT',120],['HAMMERS-ULT',360]]){
 const node=D.trees.flatMap(t=>t.nodes).find(n=>n.id===id);ok(node.details.attackConeDegrees===angle);
 ok(node.details.rangeMeters===(id==='SWORDS-ULT'?5:undefined));
}
const curare=D.trees.find(t=>t.id==='FISH').nodes.find(n=>n.id==='FISH-ULT');
ok(curare.details.meleeAttackConeDegrees===360);ok(curare.details.attackConeDegrees===undefined);
for(const id of ['FIRSTAID-ULT','MACHINEGUNS-T3'])ok(D.trees.flatMap(t=>t.nodes).find(n=>n.id===id).details.rangeMeters===3.5);
ok(D.trees.find(t=>t.id==='MECHANICS').nodes.find(n=>n.id==='MECHANICS-ULT').details.vulnerableDamageBonusPercent===25);
ok(D.trees.find(t=>t.id==='HUNTING').nodes.find(n=>n.id==='HUNTING-T3').details.radiusMeters===5);
for(const id of ['AXES','HAMMERS','KNIVES','SWORDS'])ok(D.trees.find(t=>t.id===id).weaponAttackConeDegrees===90);
vm.runInContext('switchLanguage("de");hideTip()',context);
console.log('0.7.0.6/7: feste Nahkampfgeometrie, berufliche Angriffe, Ultimate-Winkel, bedingter Curare-Winkel, 3,5-m-Reichweiten und Titan-Turret-Bugfix geprüft.');
// Share links are versioned, language independent and exclude personal names.
const packURL=value=>btoa(JSON.stringify(value)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
vm.runInContext('state=E.fresh();state.characterLevel=85;state.levelLocked=true;state.characterName="Private name";state.familyName="Private family";state.armorPieces=4;state.iconMode="unlocked";state.caps.MINING=50;state.points.MINING={"MINING-ULT":3,"MINING-T1":1};state.perks={"PERK-1":2}',context);
const shareState=JSON.parse(vm.runInContext('JSON.stringify(state)',context));
const encodedBuild=vm.runInContext('encodeBuildLink(state)',context);context.linkPayload=encodedBuild;
ok(!atob(encodedBuild.replace(/-/g,'+').replace(/_/g,'/')).includes('Private'));
const decodedBuild=JSON.parse(vm.runInContext('JSON.stringify(decodeBuildLink(linkPayload))',context));
ok(decodedBuild.characterName===''&&decodedBuild.familyName==='');ok(decodedBuild.caps.MINING===50);ok(decodedBuild.points.MINING['MINING-ULT']===3);ok(decodedBuild.perks['PERK-1']===2);ok(decodedBuild.armorPieces===4&&decodedBuild.iconMode==='unlocked');ok(decodedBuild.characterLevel===85&&decodedBuild.levelLocked);
vm.runInContext('switchLanguage("en")',context);ok(vm.runInContext('encodeBuildLink(state)',context)===encodedBuild);vm.runInContext('switchLanguage("de")',context);
for(const bad of ['', '!', 'A'.repeat(32769),packURL([2,1,false,7,'rank',[],[]]),packURL([1,1,false,7,'rank',[['__proto__',50,[]]],[]]),packURL([1,1,false,7,'rank',[['MINING',50,[['__proto__',1]]]],[]]),packURL([1,1,false,7,'rank',[['MINING',50,[]],['MINING',50,[]]],[]]),packURL([1,1,false,7,'rank',[['MINING',50,[['T1',999]]]],[]]),packURL([1,1,false,7,'rank',[],[['PERK-1',4]]]),packURL([1,1,true,7,'rank',[['MINING',50,[]]],[]])]){context.linkPayload=bad;assert.throws(()=>vm.runInContext('decodeBuildLink(linkPayload)',context));n++;}
context.linkPayload=encodedBuild;
// Browser history updates replace the current URL rather than creating new entries.
const localWrites=[];context.location={protocol:'https:',origin:'https://persistplanner.com',pathname:'/',href:'https://persistplanner.com/',hash:''};
context.history={replaceState(a,b,url){const u=new URL(url);context.location.href=u.href;context.location.hash=u.hash;}};
const savedStorage=context.localStorage;context.localStorage={getItem:()=>null,setItem:(key,value)=>localWrites.push([key,value])};
vm.runInContext('remember()',context);ok(context.location.hash.startsWith('#build='));ok(!context.location.href.includes('Private'));ok(localWrites.length===1);
const beforeBad=vm.runInContext('JSON.stringify(state)',context),writesBeforeBad=localWrites.length;
context.location.hash='#build=bad!';tooltipEvents['window-hashchange']();ok(vm.runInContext('JSON.stringify(state)',context)===beforeBad);ok(localWrites.length===writesBeforeBad);ok(el('feedback').textContent.includes('Ungültiger'));
context.location.hash='#build='+encodedBuild;tooltipEvents['window-hashchange']();ok(vm.runInContext('state.characterName',context)==='');ok(vm.runInContext('state.points.MINING["MINING-ULT"]',context)===3);ok(el('feedback').textContent.includes('URL geladen'));
vm.runInContext('state=E.fresh();remember()',context);ok(context.location.hash!=='#build='+encodedBuild);
// Empty, manually levelled and wide builds also round-trip within the URL limit.
vm.runInContext('state=E.fresh();state.caps.CONSTR=50',context);const emptyLevel=vm.runInContext('decodeBuildLink(encodeBuildLink(state)).caps.CONSTR',context);ok(emptyLevel===50);
vm.runInContext('state=E.fresh();for(const t of D.trees){state.caps[t.id]=50;state.points[t.id]=Object.fromEntries(t.nodes.filter(n=>n.kind!=="Way").map(n=>[n.id,1]));}',context);
ok(vm.runInContext('encodeBuildLink(state).length<32768',context));ok(vm.runInContext('JSON.stringify(decodeBuildLink(encodeBuildLink(state)).points)===JSON.stringify(state.points)',context));
context.localStorage=savedStorage;delete context.location;delete context.history;
ok(vm.runInContext('buildShareURL().startsWith("https://persistplanner.com/#build=")',context));
ok(html.indexOf('id="copyurl"')>html.indexOf('id="load"'));ok(html.includes('data-i18n="RuleBuildLinks"'));
// 0.7.0.8 regressions: capped-rank migration, old links, exact patch bounds and reworks.
for(const tree of D.trees.slice(0,11)){
 const legacy=E.fresh();legacy.caps[tree.id]=50;legacy.points[tree.id]={[tree.id+'-P1']:15};
 const migrated=E.parse(legacy);ok(migrated.points[tree.id][tree.id+'-P1']===10);ok(legacy.points[tree.id][tree.id+'-P1']===15);ok(migrated.caps[tree.id]===50);ok(E.adjustedRanks(legacy).length===1);
 legacy.points[tree.id][tree.id+'-P1']=16;assert.throws(()=>E.parse(legacy));
 ok(tree.nodes.find(n=>n.id===tree.id+'-P2').max===10);
 ok(tree.levels.find(r=>r.skillId===tree.id+'-P1'&&r.rank===10).value===35);
 const reload=tree.levels.filter(r=>r.skillId===tree.id+'-P2');ok(reload.find(r=>r.rank===10).value===(tree.category==='Fernkampf'?35:25));
}
const oldAid=E.fresh();oldAid.caps.FIRSTAID=20;oldAid.points.FIRSTAID={'FIRSTAID-P3':10};ok(E.parse(oldAid).points.FIRSTAID['FIRSTAID-P3']===5);
for(const perk of ['PERK-2','PERK-10'])for(const [rank,total] of [[1,8],[2,13],[3,16]])ok(E.perkTotal(perk,rank)===total);
vm.runInContext('state=E.fresh();state.perks={"PERK-2":3,"PERK-10":3};render()',context);ok(!el('overviewcontent').innerHTML.includes('teilweise geschätzt'));
function patchNode(id){return D.trees.flatMap(t=>t.nodes).find(n=>n.id===id);}
function patchRow(id,rank){return D.trees.find(t=>t.nodes.some(n=>n.id===id)).levels.find(r=>r.skillId===id&&r.rank===rank);}
for(const [id,base,max] of [['ELECTRONICS-T2',2,4],['MINING-T2',20,60],['FIRSTAID-T1',5,20],['FIRSTAID-T2',10,25],['FIRSTAID-T3',10,60]]){
 const plan=E.fresh(),tree=id.split('-')[0];ok(E.effectiveSkill(plan,tree,id).params.effect0===base);plan.points[tree]={[id+'-IMP']:5};ok(E.effectiveSkill(plan,tree,id).params.effect0===max);
}
ok(patchNode('FIRSTAID-P5').gate===10&&patchNode('FIRSTAID-P5').max===5);ok(patchRow('FIRSTAID-P5',5).value===5);
ok(patchNode('FIRSTAID-T3').details.rangeMeters===8);ok(patchNode('FIRSTAID-T3').details.buffDurationSeconds===6);ok(!('baseHealingPercent' in patchNode('FIRSTAID-T3').details));
ok(patchNode('FIRSTAID-T1').details.buffDurationSeconds===45);ok(patchNode('FIRSTAID-T2').details.buffDurationSeconds===10);
ok(patchNode('BOTANY-T1').details.blockedMentalDebuffs===2);ok(patchNode('ELECTRONICS-T2').details.radiusMeters===8);
for(const [id,metric,min,max] of [
 ['CONSTR-P3','MetricDamageReductionRating',3,20],['ELECTRONICS-P3','MetricShieldHpRatio',3,20],['HUNTING-P3','MetricEvasion',5,50],['HUNTING-P4','MetricCreatureCritDamage',3,15],
 ['MECHANICS-P3','MetricSkillCooldownPercent',1,7],['MINING-P3','MetricSkillStaminaReduction',1,7],['STREETSMARTS-P3','MetricTriggerCooldown',300,60],['STREETSMARTS-P4','MetricStaminaRegen',10,50],
 ['WOODWORKING-P3','MetricCritChance',1,10],['WOODWORKING-P4','MetricEvasion',4,20],['ENDURANCE-P4','MetricSprintStaminaReduction',8,40],['FIRSTAID-P2','MetricMedicalUseTimeReduction',5,25]
]){ok(patchRow(id,1).metricKey===metric);ok(patchRow(id,1).value===min);ok(patchRow(id,5).value===max);}
ok(patchNode('FISH-P5').gate===10);ok(patchNode('FISH-P4').gate===20);ok(patchRow('FISH-P5',5).value===30);ok(patchRow('FISH-P4',5).metricKey==='MetricSwimSpeed');
for(const id of ['FLEXIBLEARMOR-T2','STURDYARMOR-T2']){ok(patchNode(id).details.baseStaminaCost===50);ok(patchNode(id).details.refundStaminaIfNoTrigger);ok(patchRow(id+'-STA',1).value===43);ok(patchRow(id+'-STA',5).value===25);}
for(const tree of D.trees)for(const node of tree.nodes.filter(n=>n.kind==='Aktiv'&&[80,120].includes(n.details.baseCooldownSeconds))){const tier=node.tier;ok(patchRow(node.id+'-CD',1).value===(tier==='T2'?70:106));ok(patchRow(node.id+'-CD',5).value===(tier==='T2'?40:60));}
// Version 1 share links from the previous release migrate safely and report the released points.
const legacyUrl=btoa(JSON.stringify([1,85,false,7,'rank',[['ASSAULTRIFLES',50,[['P1',15]]]],[]])).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
context.legacyPatchUrl=legacyUrl;ok(vm.runInContext('decodeBuildLink(legacyPatchUrl).points.ASSAULTRIFLES["ASSAULTRIFLES-P1"]',context)===10);
context.location={hash:''};vm.runInContext('location.hash="#build="+legacyPatchUrl;loadSharedBuild(true)',context);ok(el('feedback').textContent.includes('reduziert'));delete context.location;
for(const code of ['de','en']){
 context.patchLanguage=code;vm.runInContext('switchLanguage(patchLanguage);state=E.fresh();current="FIRSTAID";showTip({getBoundingClientRect:()=>({right:100,top:100})},"FIRSTAID-T3")',context);
 const tip=stripMarkup(el('skilltooltip').innerHTML);ok(tip.includes('8 m'));ok(tip.includes('6 s'));ok(!tip.includes('20 %'));ok(!tip.includes('3.5'));
}
console.log('0.7.0.8: Rangmigration/alte URLs, Perks, alle geänderten Passiva, Cooldowns, Heil-/Schild-Reworks und DE/EN-Tooltips geprüft.');
vm.runInContext('switchLanguage("de");hideTip()',context);
// Maintenance keeps tool durability reduction alongside the new 0.7.0.8 effects.
for(const id of ['FISH-P3','CONSTR-P3','MINING-P3','BOTANY-P3','THIEVERY-P3','ELECTRONICS-P3','WOODWORKING-P3','HUNTING-P3','MECHANICS-P3','STREETSMARTS-P3']){
 const tree=D.trees.find(t=>t.nodes.some(n=>n.id===id)),node=tree.nodes.find(n=>n.id===id);
 const durability=tree.levels.filter(r=>r.skillId===id&&r.metricKey.includes('Durability'));
 ok(durability.length===5);for(let rank=1;rank<=5;rank++)ok(Math.abs(durability.find(r=>r.rank===rank).value)===rank*5);
 for(const code of ['de','en']){context.maintenanceTree=tree.id;context.maintenanceSkill=id;context.maintenanceLanguage=code;vm.runInContext('switchLanguage(maintenanceLanguage);state=E.fresh();current=maintenanceTree;state.points[current]={[maintenanceSkill]:3};render();showTip({getBoundingClientRect:()=>({right:100,top:100})},maintenanceSkill)',context);const tip=stripMarkup(el('skilltooltip').innerHTML),overview=stripMarkup(el('overviewcontent').innerHTML);ok(tip.toLowerCase().includes(code==='de'?'haltbarkeit':'durability'));ok(overview.toLowerCase().includes(code==='de'?'haltbarkeit':'durability'));ok(overview.includes('15'));if(!['FISH-P3','BOTANY-P3','THIEVERY-P3'].includes(id)){const extra=tree.levels.find(r=>r.skillId===id&&r.rank===3&&!r.metricKey.includes('Durability'));ok(overview.includes(new Intl.NumberFormat(code).format(extra.noteKey==='NoteEstimatedPatchRank'?Math.round(extra.value):extra.value)));ok(!node.details.requirementKey);}}
}
vm.runInContext('switchLanguage("de");hideTip()',context);console.log('Wartungs-Passiva: Haltbarkeit in allen zehn Bäumen und zusätzliche Boni im DE/EN-Tooltip sowie der Build-Übersicht geprüft.');
// A tree reset releases its badges and allocation without changing any other build settings.
for(const resetTree of D.trees){
 const other=D.trees.find(t=>t.id!==resetTree.id),plan=E.fresh();plan.characterLevel=85;plan.levelLocked=true;plan.characterName='Reset tester';plan.familyName='Family';plan.armorPieces=4;plan.iconMode='unlocked';plan.perks={'PERK-1':2};plan.caps[resetTree.id]=50;plan.caps[other.id]=15;plan.points[resetTree.id]=Object.fromEntries(resetTree.nodes.filter(n=>!n.parent).slice(0,2).map(n=>[n.id,1]));plan.points[other.id]={[other.nodes[0].id]:1};plan.completed={[resetTree.id]:true,[other.id]:true};
 context.treeResetPlan=plan;context.treeResetId=resetTree.id;
 vm.runInContext('state=treeResetPlan;current=treeResetId;render()',context);ok(!el('resettree').disabled);
 const beforeReset=JSON.parse(vm.runInContext('JSON.stringify(state)',context));el('resettree').onclick();
 const actual=JSON.parse(vm.runInContext('JSON.stringify(state)',context)),expected=structuredClone(beforeReset);delete expected.points[resetTree.id];delete expected.completed[resetTree.id];expected.caps[resetTree.id]=10;
 ok(JSON.stringify(actual)===JSON.stringify(expected));ok(el('resettree').disabled);ok(el('feedback').textContent.includes(resetTree.name));ok(el('badgepopup').hidden);ok(el('skilltooltip').hidden);ok(E.usage(actual)[1]===0);ok(!E.validate(actual));
 const roundTrip=JSON.parse(vm.runInContext('JSON.stringify(decodeBuildLink(encodeBuildLink(state)))',context));ok(roundTrip.caps[resetTree.id]===10);ok(!roundTrip.points[resetTree.id]);ok(roundTrip.points[other.id][other.nodes[0].id]===1);
}
vm.runInContext('switchLanguage("en");state=E.fresh();state.caps.MINING=50;current="MINING";render()',context);ok(!el('resettree').disabled);el('resettree').onclick();ok(el('feedback').textContent.includes('reset.'));ok(el('resettree').disabled);ok(html.includes('data-i18n="BtnResetTree"'));vm.runInContext('switchLanguage("de")',context);
console.log('Skillbaum-Reset: alle 25 Bäume, Isolation, Badge-Freigabe, reine Baumlevel, DE/EN, leere Bäume und Build-Links geprüft.');
// Patch 0.7.0.9: official base/first/last bounds must reach both displays and effective values.
const patch9Changes=[{"id": "MACHINEGUNS-T3", "metricKey": "MetricDamageBonus", "base": 20, "first": 32, "last": 80}, {"id": "RIFLES-T1", "metricKey": "MetricHeadshotDamage", "base": 30, "first": 36, "last": 60}, {"id": "RIFLES-T2", "metricKey": "MetricDamageBonus", "base": 60, "first": 72, "last": 120}, {"id": "HAMMERS-T2", "metricKey": "MetricDamageBonus", "base": 70, "first": 84, "last": 140}, {"id": "CONSTR-T1", "metricKey": "EffectDamageBonus", "base": 25, "first": 35, "last": 75}, {"id": "HUNTING-T1", "metricKey": "MetricDamageBonus", "base": 25, "first": 35, "last": 75}, {"id": "ASSAULTRIFLES-T2", "metricKey": "MetricExtraActiveWeaponDps", "base": 150, "first": 175, "last": 275}, {"id": "PISTOLS-T2", "metricKey": "MetricExtraActiveWeaponDps", "base": 100, "first": 160, "last": 280}, {"id": "REVOLVERS-T3", "metricKey": "MetricExtraActiveWeaponDps", "base": 130, "first": 160, "last": 280}, {"id": "RIFLES-T3", "metricKey": "MetricExtraActiveWeaponDps", "base": 170, "first": 190, "last": 270}, {"id": "SHOTGUNS-T2", "metricKey": "MetricExtraActiveWeaponDps", "base": 100, "first": 125, "last": 225}, {"id": "AXES-T1", "metricKey": "MetricActiveWeaponDps", "base": 80, "first": 100, "last": 180}, {"id": "HAMMERS-T1", "metricKey": "MetricActiveWeaponDps", "base": 60, "first": 80, "last": 160}, {"id": "HAMMERS-T3", "metricKey": "MetricActiveWeaponDps", "base": 175, "first": 210, "last": 350}, {"id": "KNIVES-T3", "metricKey": "MetricActiveWeaponDps", "base": 100, "first": 135, "last": 275}, {"id": "SWORDS-T1", "metricKey": "MetricActiveWeaponDps", "base": 70, "first": 90, "last": 170}, {"id": "BOTANY-T3", "metricKey": "MetricActiveWeaponDps", "base": 125, "first": 160, "last": 300}, {"id": "ELECTRONICS-T1", "metricKey": "MetricBonusActiveWeaponDamage", "base": 70, "first": 90, "last": 170}, {"id": "FISH-T3", "metricKey": "MetricExtraActiveWeaponDps", "base": 100, "first": 120, "last": 200}, {"id": "MINING-T1", "metricKey": "MetricActiveWeaponDps", "base": 90, "first": 110, "last": 190}, {"id": "STREETSMARTS-T3", "metricKey": "MetricActiveWeaponDamage", "base": 150, "first": 185, "last": 325}, {"id": "WOODWORKING-T1", "metricKey": "MetricActiveWeaponDamage", "base": 80, "first": 100, "last": 180}];
for(const change of patch9Changes){
 const tree=change.id.split('-')[0],plan=E.fresh();ok(E.effectiveSkill(plan,tree,change.id).params.effect0===change.base);
 for(const [rank,value] of [[1,change.first],[5,change.last]]){plan.points[tree]={[change.id+'-IMP']:rank};const result=E.effectiveSkill(plan,tree,change.id);ok(result.params.effect0===value);ok(!result.values[0].noteKey);ok(!result.missingImpact);}
 plan.points[tree]={[change.id+'-IMP']:3};ok(E.effectiveSkill(plan,tree,change.id).values[0].noteKey===('RIFLES-T1|RIFLES-T2|RIFLES-T3|SHOTGUNS-T1|SHOTGUNS-T2|SHOTGUNS-T3|ASSAULTRIFLES-T1|ASSAULTRIFLES-T2|ASSAULTRIFLES-T3|REVOLVERS-T1|REVOLVERS-T2|REVOLVERS-T3|PISTOLS-T1|PISTOLS-T2|PISTOLS-T3|SUBMACHINEGUNS-T1|SUBMACHINEGUNS-T2|SUBMACHINEGUNS-T3|MACHINEGUNS-T1|MACHINEGUNS-T2|MACHINEGUNS-T3'.split('|').includes(change.id)?undefined:'NoteEstimatedPatchRank'));
 for(const code of ['de','en']){context.patch9Language=code;context.patch9Tree=tree;context.patch9Skill=change.id;vm.runInContext('switchLanguage(patch9Language);state=E.fresh();current=patch9Tree;state.points[current]={[patch9Skill]:1,[patch9Skill+"-IMP"]:5};render();showTip({getBoundingClientRect:()=>({right:100,top:100})},patch9Skill)',context);const tooltip=stripMarkup(el('skilltooltip').innerHTML),overview=stripMarkup(el('overviewcontent').innerHTML);ok(tooltip.includes(String(change.last)));ok(overview.includes(String(change.last)));}
}
for(const [id,duration] of [['REVOLVERS-T1',10],['RIFLES-T1',7],['HAMMERS-T2',8],['CONSTR-T1',5],['HUNTING-T1',5],['MINING-T3',5],['STREETSMARTS-T2',10],['WOODWORKING-T3',10]])ok(patchNode(id).details.buffDurationSeconds===duration);
for(const [id,min,max] of [['MINING-T3-IMP',7,15],['STREETSMARTS-T2-IMP',12,20],['HAMMERS-ULT',200,440],['SWORDS-ULT',80,200]]){const metric=id.endsWith('-IMP')?'EffectDuration':'MetricActiveWeaponDps',tree=D.trees.find(t=>t.nodes.some(n=>n.id===id));ok(tree.levels.find(r=>r.skillId===id&&r.rank===1&&r.metricKey===metric).value===min);ok(tree.levels.find(r=>r.skillId===id&&r.rank===5&&r.metricKey===metric).value===max);}
ok(patchNode('SWORDS-ULT').details.rangeMeters===5);ok(patchNode('SWORDS-ULT').details.attackConeDegrees===180);
ok(patchNode('FLEXIBLEARMOR-T3').details.damageBonusPercent===50);ok(patchNode('STREETSMARTS-T2').details.damageBonusPercentPerMissingHpPercent===1);ok(patchNode('STREETSMARTS-P3').details.availabilityIndicatorWhenReady);
// Re-audit 0.7.0.8 cooldowns including fishing's formerly missing base facts and copied root fields.
for(const [id,cd,first,last] of [['FISH-T2',80,70,40],['FISH-T3',120,106,60],['BOTANY-T3',120,106,60]]){ok(patchNode(id).details.baseCooldownSeconds===cd);if(patchNode(id).baseCooldownSeconds!==undefined)ok(patchNode(id).baseCooldownSeconds===cd);ok(patchRow(id+'-CD',1).value===first);ok(patchRow(id+'-CD',5).value===last);}
for(const code of ['de','en']){context.patch9Language=code;vm.runInContext('switchLanguage(patch9Language);state=E.fresh();current="MINING";render()',context);const passive=vm.runInContext('node(tree().nodes.find(n=>n.id==="MINING-P3"))',context);ok(stripMarkup(passive).includes('0/10'));vm.runInContext('state.points.MINING={"MINING-P1":4};render()',context);ok(stripMarkup(vm.runInContext('node(tree().nodes.find(n=>n.id==="MINING-P3"))',context)).includes('4/10'));}
vm.runInContext('switchLanguage("de");hideTip()',context);console.log('0.7.0.9: alle neuen Schadensgrenzen, Dauern, Ultimates, DE/EN-Anzeigen, Passiv-Fortschritt und 0.7.0.8-CD-Nachprüfung geprüft.');
// Changed Ways and exports keep the same values as their rendered skill descriptions.
for(const [id,key,value] of [['MINING-T3-WAY-BERSERKER','additionalDamageBonusPercent',40],['MINING-T3-WAY-ASSASSIN','criticalDamageBonusPercent',40],['ASSAULTRIFLES-T1-WAY-2','additionalDamageBonusPercent',30],['HAMMERS-T2-WAY-2','buffDurationBonusSeconds',4],['CONSTR-T1-WAY-UNFADING','buffDurationBonusSeconds',5],['HUNTING-T1-WAY-2','buffDurationBonusSeconds',5],['WOODWORKING-T3-WAY-1','buffDurationBonusSeconds',5],['FLEXIBLEARMOR-T1-WAY-2','additionalDamageBonusPercent',12],['FLEXIBLEARMOR-T3-WAY-1','additionalDamageBonusPercent',25],['KNIVES-T3-WAY-1','additionalActiveWeaponDpsPercentPerDebuff',50],['MINING-T1-WAY-BERSERKER','additionalActiveWeaponDpsPercent',50],['RIFLES-T3-WAY-1','baseActiveWeaponDpsPercent',170],['STREETSMARTS-T2-WAY-2','criticalDamagePercentPerMissingHpPercent',1]]){
 ok(patchNode(id).details[key]===value);for(const code of ['de','en']){const pack=JSON.parse(fs.readFileSync(__dirname+'/locales/'+code+'.json'));ok(pack.texts[patchNode(id).descriptionKey].includes(String(value)));}
}
for(const id of ['THIEVERY-T1','MECHANICS-T3'])ok(patchNode(id).details.cannotUseDuringOtherSkillsOrSkillLockOrTurret);
function verifyExportTree(value){if(Array.isArray(value)){for(const entry of value)verifyExportTree(entry);return;}if(!value||typeof value!=='object')return;const tree=D.trees.find(t=>t.id===(value.treeId||value.professionId||value.id));if(tree&&(value.skills||value.nodes)){const rawTree=RAW_TREE_DATA.trees.find(t=>t.id===tree.id);ok(JSON.stringify(value.levels)===JSON.stringify(rawTree.levels));for(const skill of value.skills||value.nodes){const root=rawTree.nodes.find(n=>n.id===skill.id);ok(!!root);ok(JSON.stringify(skill.details?.metrics||skill.metrics||[])===JSON.stringify(root.details.metrics||[]));}return;}for(const entry of Object.values(value))verifyExportTree(entry);}
const RAW_TREE_DATA=JSON.parse(fs.readFileSync(__dirname+'/data/planner-daten.json'));for(const name of fs.readdirSync(__dirname+'/data').filter(n=>n.endsWith('.json')&&n!=='planner-daten.json'))verifyExportTree(JSON.parse(fs.readFileSync(__dirname+'/data/'+name)));
console.log('0.7.0.9: Way-Werte, Nutzungssperren und konsistente Skill-/Rangwerte in sämtlichen Exportdaten geprüft.');
// Estimated values use whole numbers and a shared color in both languages.
for(const code of ['de','en']){context.estimateLanguage=code;vm.runInContext('switchLanguage(estimateLanguage)',context);
const output=vm.runInContext('rankValues([{rank:2,metric:"Damage",value:12.75,unit:"%",noteKey:"NoteEstimatedPatchRank"},{rank:1,metric:"Damage",value:2.5,unit:"%"}])',context);
ok(output.includes('estimated-value'));ok(output.includes('13 %'));ok(!output.includes('≈'));ok(!output.includes('12.75'));ok(!output.includes('12,75'));ok(output.includes(code==='de'?'2,5':'2.5'));
ok(vm.runInContext('T("EstimatedValuesLegend")',context)===(code==='de'?'dunkelrote Werte sind geschätzt.':'Dark red values are estimated.'));
}
ok(html.includes('data-i18n="EstimatedValuesLegend"'));ok(!fs.readFileSync(__dirname+'/app.js','utf8').includes('≈'));
console.log(n+' Prüfungen inklusive dunkelroter Schätzwerte bestanden.');

vm.runInContext('switchLanguage("de")',context);


const confirmedPlayerRanks={"RIFLES-T1-IMP": [36, 42, 48, 54, 60], "RIFLES-T2-IMP": [72, 84, 96, 108, 120], "RIFLES-T3-IMP": [190, 210, 230, 250, 270], "SHOTGUNS-T1-IMP": [24, 28, 32, 36, 40], "SHOTGUNS-T2-IMP": [125, 150, 175, 200, 225], "ASSAULTRIFLES-T1-IMP": [36, 42, 48, 54, 60], "ASSAULTRIFLES-T2-IMP": [175, 200, 225, 250, 275], "ASSAULTRIFLES-T3-IMP": [88, 96, 104, 112, 120], "REVOLVERS-T1-IMP": [30, 35, 40, 45, 50], "REVOLVERS-T2-IMP": [160, 170, 180, 190, 200], "REVOLVERS-T3-IMP": [160, 190, 220, 250, 280], "PISTOLS-T1-IMP": [30, 35, 40, 45, 50], "PISTOLS-T2-IMP": [160, 190, 220, 250, 280], "PISTOLS-T3-IMP": [60, 70, 80, 90, 100], "SUBMACHINEGUNS-T1-IMP": [28, 31, 34, 37, 40], "SUBMACHINEGUNS-T2-IMP": [8, 9, 10, 11, 12], "MACHINEGUNS-T1-IMP": [26, 32, 38, 44, 50], "MACHINEGUNS-T2-IMP": [18, 26, 34, 42, 50], "MACHINEGUNS-T3-IMP": [32, 44, 56, 68, 80], "ASSAULTRIFLES-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "ASSAULTRIFLES-T2-CD": [70, 61, 53, 46, 40], "ASSAULTRIFLES-T3-CD": [106, 93, 81, 70, 60], "MACHINEGUNS-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "MACHINEGUNS-T2-CD": [70, 61, 53, 46, 40], "MACHINEGUNS-T3-CD": [106, 93, 81, 70, 60], "PISTOLS-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "PISTOLS-T2-CD": [70, 61, 53, 46, 40], "PISTOLS-T3-CD": [106, 93, 81, 70, 60], "REVOLVERS-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "REVOLVERS-T2-CD": [70, 61, 53, 46, 40], "REVOLVERS-T3-CD": [106, 93, 81, 70, 60], "RIFLES-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "RIFLES-T2-CD": [70, 61, 53, 46, 40], "RIFLES-T3-CD": [106, 93, 81, 70, 60], "SHOTGUNS-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "SHOTGUNS-T2-CD": [70, 61, 53, 46, 40], "SHOTGUNS-T3-CD": [106, 93, 81, 70, 60], "SUBMACHINEGUNS-P2": [5, 10, 14, 18, 22, 25, 28, 31, 33, 35], "SUBMACHINEGUNS-T2-CD": [70, 61, 53, 46, 40], "SUBMACHINEGUNS-T3-CD": [106, 93, 81, 70, 60], "AXES-T2-CD": [70, 61, 53, 46, 40], "AXES-T3-CD": [106, 93, 81, 70, 60], "HAMMERS-T2-CD": [70, 61, 53, 46, 40], "HAMMERS-T3-CD": [106, 93, 81, 70, 60], "KNIVES-T2-CD": [70, 61, 53, 46, 40], "KNIVES-T3-CD": [106, 93, 81, 70, 60], "SWORDS-T2-CD": [70, 61, 53, 46, 40], "SWORDS-T3-CD": [106, 93, 81, 70, 60], "FISH-T2-CD": [70, 61, 53, 46, 40], "FISH-T3-CD": [106, 93, 81, 70, 60], "CONSTR-T2-CD": [70, 61, 53, 46, 40], "CONSTR-T3-CD": [106, 93, 81, 70, 60], "MINING-T2-CD": [70, 61, 53, 46, 40], "MINING-T3-CD": [106, 93, 81, 70, 60], "BOTANY-T2-CD": [70, 61, 53, 46, 40], "BOTANY-T3-CD": [106, 93, 81, 70, 60], "THIEVERY-T3-CD": [106, 93, 81, 70, 60], "ELECTRONICS-T3-CD": [106, 93, 81, 70, 60], "WOODWORKING-T2-CD": [70, 61, 53, 46, 40], "WOODWORKING-T3-CD": [106, 93, 81, 70, 60], "HUNTING-T2-CD": [70, 61, 53, 46, 40], "MECHANICS-T2-CD": [70, 61, 53, 46, 40], "MECHANICS-T3-CD": [106, 93, 81, 70, 60], "STREETSMARTS-T2-CD": [70, 61, 53, 46, 40], "STREETSMARTS-T3-CD": [106, 93, 81, 70, 60], "FLEXIBLEARMOR-T2-CD": [70, 61, 53, 46, 40], "FLEXIBLEARMOR-T3-CD": [106, 93, 81, 70, 60], "STURDYARMOR-T2-CD": [70, 61, 53, 46, 40], "STURDYARMOR-T3-CD": [106, 93, 81, 70, 60], "FIRSTAID-T2-CD": [70, 61, 53, 46, 40], "FIRSTAID-T3-CD": [106, 93, 81, 70, 60]};
for(const [id,values] of Object.entries(confirmedPlayerRanks)){const tree=D.trees.find(t=>t.nodes.some(n=>n.id===id));for(let rank=1;rank<=values.length;rank++){const rows=tree.levels.filter(r=>r.skillId===id&&r.rank===rank);ok(rows.length>0);for(const row of rows){ok(row.value===values[rank-1]);ok(!row.noteKey);}}}

const confirmedMaintenance={"FISH-P3": ["MetricSkillHealingBonus", [1, 2, 3, 4, 5]], "CONSTR-P3": ["MetricDamageReductionRating", [3, 7, 11, 15, 20]], "MINING-P3": ["MetricSkillStaminaReduction", [1, 2, 3, 5, 7]], "BOTANY-P3": ["MetricSecondNodeMailChance", [5, 15, 25, 35, 50]], "THIEVERY-P3": ["MetricDoubleFactionRewardChance", [3, 7, 11, 15, 20]], "ELECTRONICS-P3": ["MetricShieldHpRatio", [3, 7, 11, 15, 20]], "WOODWORKING-P3": ["MetricCritChance", [1, 3, 5, 7, 10]], "HUNTING-P3": ["MetricEvasion", [5, 15, 25, 35, 50]], "MECHANICS-P3": ["MetricSkillCooldownPercent", [1, 2, 3, 5, 7]], "STREETSMARTS-P3": ["MetricTriggerCooldown", [300, 240, 180, 120, 60]]};
for(const [id,[metric,values]] of Object.entries(confirmedMaintenance)){
 const tree=D.trees.find(t=>t.nodes.some(n=>n.id===id));
 for(let rank=1;rank<=5;rank++){const row=tree.levels.find(r=>r.skillId===id&&r.rank===rank&&r.metricKey===metric);ok(row?.value===values[rank-1]);ok(row.noteKey===(id==='FISH-P3'&&rank>1&&rank<5?'NoteEstimatedPatchRank':undefined));ok(tree.levels.some(r=>r.skillId===id&&r.rank===rank&&r.metricKey.includes('Durability')&&Math.abs(r.value)===rank*5));}
 for(const code of ['de','en']){context.maintenanceTree=tree.id;context.maintenanceSkill=id;context.maintenanceLanguage=code;vm.runInContext('switchLanguage(maintenanceLanguage);state=E.fresh();state.points[maintenanceTree]={[maintenanceSkill]:3};render()',context);const summary=el('overviewcontent').innerHTML;ok(summary.includes(String(values[2])));ok(summary.includes('estimated-value')===(id==='FISH-P3'));}
}
vm.runInContext('switchLanguage("de")',context);
// 0.7.0.10: changed attack categories, independent attacks and additional passive metrics.
for(const [id,metric,base,first,last] of [['SHOTGUNS-T3','MetricProjectileActiveWeaponDps',60,72,120],['SUBMACHINEGUNS-T3','MetricDamageBonus',60,72,120],['SWORDS-T2','MetricEvasion',10,12,20]]){
 const tree=id.split('-')[0],plan=E.fresh();ok(E.effectiveSkill(plan,tree,id).params.effect0===base);
 for(const [rank,value] of [[1,first],[5,last]]){plan.points[tree]={[id+'-IMP']:rank};const result=E.effectiveSkill(plan,tree,id);ok(result.params.effect0===value);ok(result.values[0].metricKey===metric);ok(!result.values[0].noteKey);}
 plan.points[tree]={[id+'-IMP']:3};ok(E.effectiveSkill(plan,tree,id).values[0].noteKey==='NoteEstimatedPatchRank');
}
ok(patchNode('ASSAULTRIFLES-T2').details.headshotsAlwaysCritical===false);ok(patchNode('ASSAULTRIFLES-ULT').details.blocksSkillUsageWhileActive);
ok(patchNode('REVOLVERS-ULT').details.reloadAfterSkillAlways);ok(!patchNode('REVOLVERS-ULT').details.reloadAfterSkillOnlyIfEmpty);
ok(patchNode('AXES-ULT').details.attackConeDegrees===120);ok(patchNode('AXES-ULT').details.separateSkillAttacks===5);ok(patchNode('AXES-ULT').details.usesBaseWeaponAttackRate);ok(patchNode('AXES-ULT').details.bleedDurationSeconds===5);
for(const [id,key,min,max] of [['AXES-ULT','MetricActiveWeaponDps',60,120],['AXES-ULT','MetricRange',4,8],['SUBMACHINEGUNS-ULT','MetricDamageBonus',60,160]]){const tree=D.trees.find(t=>t.nodes.some(n=>n.id===id));ok(tree.levels.find(r=>r.skillId===id&&r.rank===1&&r.metricKey===key).value===min);ok(tree.levels.find(r=>r.skillId===id&&r.rank===5&&r.metricKey===key).value===max);}
ok(patchNode('SUBMACHINEGUNS-T3').details.buffDurationSeconds===6);ok(patchNode('SWORDS-T2').details.onEvadeShieldMissingHpPercent===30);ok(patchNode('SWORDS-T2').details.onEvadeShieldDurationSeconds===4);
ok(patchNode('FISH-T2').details.hastePerPhysicalDebuffBlockedSeconds===5);ok(patchNode('FISH-T2-WAY-FUGITIVE').details.removesLatestMentalDebuffOnPhysicalBlock);
ok(!('confusedDurationSeconds' in patchNode('MECHANICS-T3').details));ok(patchNode('MECHANICS-T3').details.buffDurationSeconds===6);ok(patchNode('MECHANICS-T3-WAY-1').details.confusedDurationSeconds===5);
for(const rank of [0,1,5]){const plan=E.fresh();plan.points.MECHANICS={'MECHANICS-T3-IMP':rank};const result=E.effectiveSkill(plan,'MECHANICS','MECHANICS-T3');ok(result.params.effect2===(rank===0?20:rank===1?24:40));ok(result.values.length>=5);}
for(let rank=1;rank<=5;rank++){const rows=D.trees.find(t=>t.id==='FISH').levels.filter(r=>r.skillId==='FISH-P3'&&r.rank===rank);ok(rows.find(r=>r.metricKey==='MetricSkillHealingBonus').value===rank);ok(rows.find(r=>r.metricKey==='MetricConsumableHealingBonus').value===rank*2);ok(rows.find(r=>r.metricKey==='MetricDurabilityLoss').value===-rank*5);ok(!rows.some(r=>r.metricKey==='MetricSkillConsumableHealingBonus'));ok(D.trees.find(t=>t.id==='THIEVERY').levels.find(r=>r.skillId==='THIEVERY-P4'&&r.rank===rank&&r.metricKey==='MetricHarvestHasteDuration').value===rank*2);}
ok(patchNode('FISH-T3').details.skillAttackCanCrit);ok(patchNode('FISH-T3').details.requiresWorkingWeaponAndAmmunition);
for(const code of ['de','en']){
 context.patch10Language=code;vm.runInContext('switchLanguage(patch10Language);state=E.fresh();current="MECHANICS";state.points.MECHANICS={"MECHANICS-T3":1,"MECHANICS-T3-IMP":5};render();showTip({getBoundingClientRect:()=>({right:100,top:100})},"MECHANICS-T3")',context);
 const tip=stripMarkup(el('skilltooltip').innerHTML);ok(tip.includes('40'));ok(tip.includes('6 s'));ok(!tip.includes(code==='de'?'Verwirrt für 3':'Confused for 3'));
 vm.runInContext('current="FISH";state.points.FISH={"FISH-P3":3};render()',context);const summary=stripMarkup(el('overviewcontent').innerHTML);ok(summary.includes(IgnoreLanguageLabel(code)));ok(summary.includes('6'));ok(summary.includes('15'));
 const pack=JSON.parse(fs.readFileSync(__dirname+'/locales/'+code+'.json'));ok(!pack.texts[patchNode('ASSAULTRIFLES-T2').descriptionKey].includes(code==='de'?'sicherer Crit':'always critical'));ok(pack.texts.GlossarySkillAttackDesc.includes('Clean Catch'));
}
function IgnoreLanguageLabel(code){return code==='de'?'Heilung durch Fähigkeiten':'healing from skills';}
vm.runInContext('switchLanguage("de");hideTip()',context);console.log('0.7.0.10: Skill-Angriffe/Crit-Ausnahme, neue Schadensarten, Ultimates, Blackout, getrennte Heilungsboni und DE/EN-Anzeigen geprüft.');
(async()=>{
 let copied='';context.navigator={clipboard:{writeText:async url=>{copied=url;}}};
 await vm.runInContext('copyBuildURL()',context);ok(copied.startsWith('https://persistplanner.com/#build='));ok(el('shareurl').hidden);ok(el('feedback').textContent.includes('kopiert'));
 context.navigator={clipboard:{writeText:async()=>{throw Error('Denied');}}};await vm.runInContext('copyBuildURL()',context);ok(!el('shareurl').hidden);ok(el('shareurl').value===copied);ok(el('feedback').textContent.includes('markierten Link'));
 delete context.navigator;vm.runInContext('state=E.fresh();render()',context);
 console.log('Build-URLs: Rundreise, Namen ausgeschlossen, DE/EN, ungültige Daten, lokale Daten geschützt, History, Hashwechsel, große/leere Builds und Kopier-Fallback geprüft.');
console.log(n+' Prüfungen insgesamt bestanden.');
})().catch(error=>{console.error(error);process.exitCode=1;});
