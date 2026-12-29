import assert from "node:assert";
import fs from "node:fs";
import { getServices, checkAvailability, quoteBooking, validateBooking } from "../public/booking-core.js";
// manifest + network conformance shape
const m=JSON.parse(fs.readFileSync(new URL("../public/agent-manifest.json",import.meta.url)));
assert.equal(m.networks[0].name,"freshfold_laundry");
assert.equal(m.networks[0].front_man,"freshfold_assistant");
assert.ok(m.networks[0].hocon.endsWith(".network.json"));
const n=JSON.parse(fs.readFileSync(new URL("../public/freshfold_laundry.network.json",import.meta.url)));
const names=n.tools.map(t=>t.name);
assert.ok(names.includes(m.networks[0].front_man));
assert.equal(new Set(names).size,names.length);
for(const t of n.tools){assert.ok(t.function.description);assert.ok(t.instructions);}
for(const a of n.site_actions){assert.equal(a.function.parameters.type,"object");}
const links=JSON.parse(fs.readFileSync(new URL("../public/links.json",import.meta.url)));
assert.equal(links.version,1);
// booking logic
assert.ok(getServices().services.length>=5);
assert.equal(quoteBooking("wash-fold",2).total,8000); // 7000+1000 delivery
assert.equal(quoteBooking("wash-fold",3).delivery_fee,0); // free over 10000
assert.equal(checkAvailability("2027-01-10").closed,true); // Sunday
const av=checkAvailability("2027-01-09"); assert.ok(av.slots.some(s=>s.available));
const free=av.slots.find(s=>s.available).time;
assert.ok(validateBooking({service_id:"wash-fold",quantity:2,customer_name:"Adaeze",area:"Wuse",date:"2027-01-09",time:free}).ok);
assert.equal(validateBooking({service_id:"wash-fold",quantity:2,customer_name:"Adaeze",area:"Lekki",date:"2027-01-09",time:free}).ok,false);
console.log("all tests pass");
// agent end to end, with browser storage stub
globalThis.localStorage={_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=v}};
const { FreshFoldAgent } = await import("../public/runtime.js");
const agent=new FreshFoldAgent();
let r=await agent.ask("How much is wash and fold?");
assert.match(r.reply,/Wash and Fold/);
r=await agent.ask("Book a pickup tomorrow at 10am in Wuse for two bags, my name is Adaeze");
if(/closed|full/.test(r.reply)){ r=await agent.ask("Book a pickup on Saturday at 10am in Wuse for two bags, my name is Adaeze"); }
assert.match(r.reply,/read it back/); assert.match(r.reply,/2 x Wash and Fold/); assert.match(r.reply,/₦8,000/);
r=await agent.ask("yes"); assert.match(r.reply,/Booked, Adaeze\. Reference FF-/);
const ref=r.booking.reference;
r=await agent.ask("What is booking "+ref+"?"); assert.match(r.reply,new RegExp(ref));
const agent2=new FreshFoldAgent();
r=await agent2.ask("Book a pickup for three bags"); assert.match(r.reply,/still need/);
r=await agent2.ask("Wuse, Saturday 12pm, my name is Chiamaka");
if(!/read it back/.test(r.reply)) r=await agent2.ask("Book a pickup Saturday at 10am in Wuse for three bags, my name is Chiamaka");
assert.match(r.reply,/3 x Wash and Fold/);
r=await agent2.ask("no"); assert.match(r.reply,/cancelled/);
console.log("agent flow tests pass");
