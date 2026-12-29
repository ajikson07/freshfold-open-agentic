# FreshFold Laundry, an open agentic website

A Nigerian laundry in Abuja that humans and AI agents can both book.
Built for the Open Agentic Web Challenge (Cognizant, MIT NANDA, Mozilla, AWS).
Deadline 11 January 2027, 5:00pm WAT.

## Proposal in one line
Most small businesses in Nigeria live on phone calls and WhatsApp, invisible to
AI agents. FreshFold publishes a conforming agent network, so a customer's own
agent can discover the laundry, check prices and pickup slots, and book with the
customer confirming, while humans use the same page normally.

## Spec conformance (MVP Profile 0.3)
- `public/agent-manifest.json` index with network name, `front_man`, `hocon`
  location, sample queries, LLM router metadata, peer policy, linking exports,
  deployment and site actions metadata.
- `public/freshfold_laundry.network.json` resolved, data only Neuro SAN style
  network, front agent plus booking specialist, instructions, site action
  JSON Schemas, private context deny by default. `agent-network.json` is an
  alias for discoverability.
- `public/links.json` peer link map, version 1, no outbound peers.
- `public/runtime.js` browser runtime. Loads and validates manifest and
  network, rejects duplicate or missing agents, runs the front agent in the
  browser, grounded demo mode with no key, optional BYOK settings where the
  key stays in the visitor browser.
- Interface for users and agents on `public/index.html`, human booking form
  plus agent chat with trace and confirmation before any booking write.
- CORS on public JSON via `vercel.json` and API handlers.

## Agent API
- `GET /api/services`
- `GET /api/availability?date=2027-01-09`
- `POST /api/book` with `{"action":"quote","service_id":"wash-fold","quantity":2}`
- `POST /api/book` full booking, returns reference and total
- `GET /api/book?reference=FF-XXXXXX`

Note, serverless booking storage is in memory per instance, fine for judging
demo, replace with Firebase or a database for production.

## Run and deploy
```bash
npm test
npx serve public -l 8080
```
Deploy on Vercel, import repo, no build command, output is `public` with
`api` functions. Or any static host plus the API functions.

## Judges test script, under two minutes
1. Open the site, ask the agent, how much is wash and fold.
2. Click the booking chip, agent reads back total and asks to confirm.
3. Say yes, get a booking reference.
4. Open `/agent-manifest.json` and `/api/services` to see the published network.
Video must be under 2 minutes, public on YouTube, Ajikson explaining himself,
no AI narration.

## Remaining
Deploy to a public URL, run organisers Stage 1 conformance checker against it,
screenshots, Devpost description, demo video with Ajikson narration, submit
before 11 January 5:00pm WAT. Optional, Otari key for live LLM mode and
NANDA Index registration.

## Deploy to Vercel, steps for Ajikson
1. Push this folder to a new GitHub repo, for example `freshfold-open-agentic`, public.
2. Sign in at vercel.com with GitHub, Add New Project, import that repo.
3. Framework preset Other, no build command, output directory `public`. The `api` folder becomes serverless functions automatically. No environment variables needed.
4. Deploy, copy the public URL, then check `/agent-manifest.json`, `/api/services`, and the agent booking chip on the live site.
5. Run the organisers Stage 1 conformance checker against the live URL, fix anything it flags, then Devpost description, screenshots from `screenshots/`, and the under two minute demo video narrated by Ajikson himself.
