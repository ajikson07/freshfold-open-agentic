# FreshFold Laundry, an open agentic website

A Nigerian laundry in Abuja that humans and AI agents can both book.
Built for the Open Agentic Web Challenge (Cognizant, MIT NANDA, Mozilla, AWS).
Deadline 11 January 2027, 5:00pm WAT.

## Proposal in one line
FreshFold Laundry is not a laundry chatbot. It is proof that a Nigerian small
business can become agent ready without losing its normal customer website.
Most small businesses in Nigeria live on phone calls and WhatsApp, invisible to
AI agents. FreshFold publishes a conforming agent network, so a customer's own
agent can discover the laundry, check prices and pickup slots, and book with the
customer confirming, while humans book normally or ask the FreshFold assistant
on the same page. Customers see an assistant, while judges and other AI
systems see the public agent network underneath.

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
  browser, grounded mode with no key, and a real OpenAI compatible model loop
  when a visitor saves a BYOK key. The key stays in the visitor browser and
  is sent only to the chosen router. Irreversible booking asks for browser
  confirmation before the site action runs.
- Interface for users and agents on `public/index.html`, human booking form
  plus a customer facing assistant, a visible agent ready bridge for judges,
  technical agent links in a discreet section, and confirmation before any
  booking write.
- CORS on public JSON via `vercel.json` and API handlers.

## Single source of truth
`public/catalog.js` is the only place services, prices, areas, pickup slots,
hours and delivery rules are defined. The customer price list, booking form,
browser agent, site actions and Vercel API all import it, so they cannot
quote different prices. Tests compare the catalog, agent replies, quote logic
and API handlers for every service.

## Agent API
- `GET /api/catalog`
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

## Photo credit
Hero photo by American Cleaning Institute on Pexels: https://www.pexels.com/photo/happy-woman-doing-laundry-in-bright-home-interior-33784706/

## Live site
https://freshfold-open-agentic.vercel.app

The public GitHub repo is connected to Vercel, so pushes to `main` deploy
the static site in `public` and the serverless functions in `api`.

## Remaining
Run the organisers Stage 1 conformance checker against the live URL after
the model loop fix is deployed, then finish the Devpost description,
screenshots, and the under two minute demo video
narrated by Ajikson himself, then submit before 11 January 5:00pm WAT.
Optional, Otari key for live LLM mode and NANDA Index registration.
