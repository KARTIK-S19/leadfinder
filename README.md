# LeadFinder (Next.js)

Find LinkedIn leads by job title and location. Dark SaaS UI, electric-blue accents,
CSV export, 3-minute request timeout.

## Getting started

```bash
npm install
cp .env.example .env.local   # set your n8n webhook URL
npm run dev
```

Open http://localhost:3000

## Configuration

`NEXT_PUBLIC_WEBHOOK_URL` — n8n webhook that receives:

```json
{ "position": "Marketing Manager", "city": "London", "country": "United Kingdom", "no_of_leads": 10 }
```

Expected response: `{ "success": true, "count": 10, "leads": [...] }`

## Stack

Next.js 15 (App Router) · React 19 · Tailwind CSS v4 · lucide-react
