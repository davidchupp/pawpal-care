# PawPal Care

A pet care business website built with Next.js (App Router), TypeScript and Tailwind CSS.

**Live demo:** https://pawpal-care.vercel.app

## Features

- **Services & booking** – service cards, booking form with date/time slots, service address with location autofill
- **Pet shop** – product grid with category filters and sorting, cart drawer with quantity controls
- **3-step checkout** – cart → shipping details → payment, with US shipping rules and delivery estimates
- **PayPal checkout** – PayPal and debit/credit card payments; prices are recalculated on the server so they can't be changed in the browser
- **Care guides** – searchable, filterable guide cards
- **Policy pages** – shipping & refunds, terms, privacy

## Tech stack

- Next.js 16 (App Router, Route Handlers)
- React 19, TypeScript
- Tailwind CSS 4
- PayPal Orders v2 REST API
- Deployed on Vercel

## Project structure

```
app/
  page.tsx                         Main site (home, services, guides, shop, cart)
  api/paypal/create-order/         Creates a PayPal order from the server-side catalog
  api/paypal/capture-order/        Captures an approved PayPal payment
  policies/ terms/ privacy/        Policy pages
components/
  PayPalCheckout.tsx               PayPal buttons
  LegalPage.tsx                    Shared layout for policy pages
lib/
  catalog.ts                       Products, services, prices, shipping rules
  paypal.ts                        Server-side PayPal API helper
```

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment variables

Create a `.env.local` file:

```
PAYPAL_ENV=sandbox            # or "live"
NEXT_PUBLIC_PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
NEXT_PUBLIC_LIVE_STORE=       # set to "true" to hide the demo banner
```

Without PayPal credentials the site runs as a demo with checkout disabled.

## Deploy

```bash
npx vercel deploy --prod
```

Add the environment variables in the Vercel project settings.
