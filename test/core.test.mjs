import assert from "node:assert";
import fs from "node:fs";
import { CATALOG, SERVICES, AREAS, SLOTS, DELIVERY_FEE, FREE_DELIVERY_OVER, catalogPayload, naira } from "../public/catalog.js";
import { getServices, checkAvailability, quoteBooking, validateBooking } from "../public/booking-core.js";
import { SERVICES as API_SERVICES, AREAS as API_AREAS, SLOTS as API_SLOTS, catalogPayload as apiCatalogPayload, getServices as apiGetServices, quoteBooking as apiQuoteBooking } from "../api/_core.js";
import servicesHandler from "../api/services.js";
import catalogHandler from "../api/catalog.js";
// manifest + network conformance shape
const m=JSON.parse(fs.readFileSync(new URL("../public/agent-manifest.json",import.meta.url)));
assert.equal(m.networks[0].name,"freshfold_laundry");
assert.equal(m.networks[0].front_man,"freshfold_assistant");
assert.ok(m.networks[0].hocon.endsWith(".network.json"));
const n=JSON.parse(fs.readFileSync(new URL("../public/freshfold_laundry.network.json",import.meta.url)));
const names=n.tools.map(t=>t.name);
assert.ok(names.includes(m.networks[0].front_man));
assert.equal(new Set(names).size,names.length);
const agents=n.tools.filter(t=>t.instructions);
assert.equal(agents.length,2);
for(const t of agents){assert.ok(t.function.description);assert.ok(t.function.parameters);assert.deepEqual(t.allow.to_downstream.sly_data,[]);}
for(const name of m.actions.agentTools){assert.ok(names.includes(`website_${name}`),name);assert.ok(m.actions.effects[name],name);}
assert.equal(m.actions.effects.create_booking,"irreversible");
assert.equal(m.llm_router.mock,false);
const links=JSON.parse(fs.readFileSync(new URL("../public/links.json",import.meta.url)));
assert.equal(links.version,1);
// booking logic
assert.ok(getServices().services.length>=5);
assert.equal(quoteBooking("wash-fold",2).total,8000); // 7000+1000 delivery
assert.equal(quoteBooking("wash-fold",3).delivery_fee,0);
assert.equal(checkAvailability("2027-01-10").closed,true); // Sunday
const av=checkAvailability("2027-01-09"); assert.ok(av.slots.some(s=>s.available));
const free=av.slots.find(s=>s.available).time;
assert.ok(validateBooking({service_id:"wash-fold",quantity:2,customer_name:"Adaeze",area:"Wuse",date:"2027-01-09",time:free}).ok);
assert.equal(validateBooking({service_id:"wash-fold",quantity:2,customer_name:"Adaeze",area:"Lekki",date:"2027-01-09",time:free}).ok,false);

// Single source of truth: catalog, booking logic and API must be identical.
assert.equal(API_SERVICES, SERVICES);
assert.equal(API_AREAS, AREAS);
assert.equal(API_SLOTS, SLOTS);
assert.deepEqual(apiCatalogPayload(), catalogPayload());
assert.deepEqual(apiGetServices(), getServices());
assert.deepEqual(getServices().services, CATALOG.services);
assert.equal(getServices().delivery_fee, DELIVERY_FEE);
assert.equal(getServices().free_delivery_over, FREE_DELIVERY_OVER);
for (const service of SERVICES) {
  for (const quantity of [1, 2, 3]) {
    assert.deepEqual(apiQuoteBooking(service.id, quantity), quoteBooking(service.id, quantity));
  }
}
function callHandler(handler) {
  let status = 200; let payload;
  const res = { setHeader() {}, status(code) { status = code; return this; }, json(value) { payload = value; return this; }, end() { return this; } };
  handler({ method: "GET", query: {} }, res);
  return { status, payload };
}
assert.deepEqual(callHandler(servicesHandler).payload, catalogPayload());
assert.deepEqual(callHandler(catalogHandler).payload, catalogPayload());
assert.equal(fs.existsSync(new URL("../public/data.json", import.meta.url)), false, "data.json duplicate catalog must not return");
const indexHtml = fs.readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
assert.match(indexHtml, /from "\.\/catalog\.js"/);
assert.doesNotMatch(indexHtml, /agent-manifest\.json[\s\S]{0,300}hero|GET \/api\//);
for (const service of SERVICES) assert.ok(!indexHtml.includes(naira(service.price)), `formatted price ${naira(service.price)} must not be hard-coded in index.html`);
console.log("catalog sync tests pass");
// agent end to end, with browser storage stub
globalThis.localStorage={_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=v}};
const { FreshFoldAgent } = await import("../public/runtime.js");
const agent=new FreshFoldAgent();
let r=await agent.ask("How much is wash and fold?");
assert.match(r.reply,new RegExp(`Wash and Fold is ${naira(SERVICES[0].price).replace("₦","₦")} ${SERVICES[0].unit}`));
for (const service of SERVICES) {
  const priceReply = await new FreshFoldAgent().ask(`How much is ${service.name}?`);
  assert.ok(priceReply.reply.includes(`${service.name} is ${naira(service.price)} ${service.unit}`), priceReply.reply);
  const quoteReply = await new FreshFoldAgent().ask(`How much for 2 ${service.unit.replace("per ","")}s of ${service.name}?`);
  assert.ok(quoteReply.reply.includes(naira(quoteBooking(service.id, 2).total)), quoteReply.reply);
}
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

// BYOK model loop: published instructions go to the chosen router, tools run
// in the browser, and irreversible booking asks before saving.
const { ACTION_DEFINITIONS } = await import("../public/action-definitions.js");
assert.equal(ACTION_DEFINITIONS.find((a) => a.name === "create_booking").effect, "irreversible");
const networkData = { manifest: m, entry: m.networks[0], network: n };
const modelRequests = [];
let modelStep = 0;
const mockFetch = async (url, options) => {
  modelRequests.push({ url, options, body: JSON.parse(options.body) });
  modelStep += 1;
  const message = modelStep === 1
    ? { role: "assistant", content: "", tool_calls: [{ id: "call-1", type: "function", function: { name: "website_get_services", arguments: "{}" } }] }
    : { role: "assistant", content: "Wash and Fold is available from the grounded catalog." };
  return { ok: true, status: 200, json: async () => ({ choices: [{ message }] }) };
};
const modelAgent = new FreshFoldAgent({
  networkData,
  fetchImpl: mockFetch,
  settingsProvider: () => ({ url: "https://api.otari.ai/api/v1", model: "alibaba/qwen3.8-flash", key: "test-key" }),
});
r = await modelAgent.ask("Please use one of your tools to help me.");
assert.match(r.reply, /grounded catalog/);
assert.equal(modelRequests[0].url, "https://api.otari.ai/api/v1/chat/completions");
assert.equal(modelRequests[0].options.headers.Authorization, "Bearer test-key");
assert.equal(modelRequests[0].body.messages[0].content, agents[0].instructions);
assert.ok(modelRequests[0].body.tools.some((tool) => tool.function.name === "website_create_booking"));
assert.equal(modelRequests[1].body.messages.at(-1).role, "tool");
assert.match(modelRequests[1].body.messages.at(-1).content, /Wash and Fold/);

let confirmations = 0;
const refusingAgent = new FreshFoldAgent({
  networkData,
  settingsProvider: () => ({ key: "test-key" }),
  confirmImpl: async () => { confirmations += 1; return false; },
});
const bookingArgs = { service_id: "wash-fold", quantity: 1, customer_name: "Stage 1 check", area: "Wuse", date: "2027-02-15", time: "08:00" };
const beforeBookings = JSON.parse(localStorage.getItem("freshfold-bookings") || "[]").length;
const refused = await refusingAgent.executeModelTool("website_create_booking", bookingArgs);
assert.equal(confirmations, 1);
assert.equal(refused.status, "cancelled");
assert.equal(JSON.parse(localStorage.getItem("freshfold-bookings") || "[]").length, beforeBookings);
console.log("BYOK model loop and confirmation tests pass");
