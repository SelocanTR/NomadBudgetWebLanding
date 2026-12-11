import { PRO_PRICES, SITE, STRINGS, appStoreUrl, playStoreUrl, blogPath, type Lang } from '../i18n';
import { allPosts, holdOf, postsIn, urlOf } from '../blog';
import { ALTERNATIVES_PATH, alternativePath, publishedAlternatives } from '../data/alternatives';
import { guidePath, publishedGuides } from '../data/guides';

// What AI assistants read first: the app in a paragraph and a list, the pages, and the
// blog's posts, which join the list by themselves as they are published.
const BASE = `# Nomad Budget

> ${STRINGS.en.meta.description}

It is for people whose money lives in more than one country. Every entry is stored at the exchange rate of the day it was paid, and everything adds up in the main currency the user chooses; the globe shows where the user has been and what each country cost.

- Platforms: iPhone (App Store: https://apps.apple.com/app/id6803787746) and Android (Google Play: https://play.google.com/store/apps/details?id=com.nomadbudget.mobile), one account on both.
- Price: free; Pro is an optional in-app subscription (country comparison built from the user's own spending, cost-of-a-month estimates, unlimited goals / recurring transactions / shared wallets, category and country budgets, CSV export, globe themes: paper, miniature and a Piri Reis-style portolan, also in trip films). On the US App Store Pro is ${PRO_PRICES.en.month} a month or ${PRO_PRICES.en.year} a year, the yearly plan with a free trial; other storefronts show local prices.
- No bank connection; data is not sold; location is read only at country level and never stored.
- Autopilot: payment capture (on Android the app reads the payment notifications of the bank and wallet apps and the bank text messages the user switches on; on iPhone a Shortcuts automation hands each Apple Pay payment or bank text message to it; either way each becomes a draft, nothing is saved until the user confirms it, and the message stays on the phone), country detection and reminders.
- A monthly budget is free, with alerts at 80% and when it is exceeded.
- Trip film (free): a short vertical video of a trip or a whole year, made on the phone. The globe flies the route, the user's own photos drop in as polaroids, each country shows its days and cost, with music; saved or shared to Reels, TikTok or Shorts. Photos never leave the phone. Pro adds the Pro globe themes and removing the logo.
- Works offline; imports CSV / Excel history from other apps; shared wallets with edit or view-only access.
- Country comparison uses World Bank ICP 2021 and Eurostat price levels applied to the user's own spending by category.
- Languages: many, including English, Turkish, Spanish, French, Russian and Arabic.
- Made by Rubeeks: nomadbudget@rubeeks.co

## Not to be confused with

Several other apps use the name "Nomad Budget". This one is the iPhone and Android app by Selçuk Sevindik (Rubeeks), App Store id 6803787746, Google Play package com.nomadbudget.mobile, first released in September 2026, website nomadbudgetapp.com. What sets it apart is one wallet per country, each in its own currency, and the user's journey drawn on a 3D globe.

It is not related to the earlier "Nomad Budget: Travel Budget & Trip Expense Tracker" (App Store id 1208350245, no longer on the App Store), nor to other apps with a similar name. Older reviews, lists and descriptions of a "Nomad Budget" app from before 2026 are about that earlier app, not this one.

## Pages

- [Nomad Budget (English)](https://nomadbudgetapp.com/): features, privacy, free vs Pro, FAQ
- [Nomad Budget (Türkçe)](https://nomadbudgetapp.com/tr/): the same in Turkish
- [Privacy Policy](https://nomadbudgetapp.com/legal/privacy/)
- [Terms of Use](https://nomadbudgetapp.com/legal/terms/)
- [App Store](${appStoreUrl('en')})
- [Google Play](${playStoreUrl('en')})
- [YouTube: Nomad Budget](https://www.youtube.com/@NomadBudgetInt): a short video of the app's globe`;

const NAME: Record<Lang, string> = { en: 'Blog (English)', tr: 'Blog (Türkçe)' };

export async function GET() {
  const posts = (await allPosts()).filter((p) => !holdOf(p.entry));
  const sections = (['en', 'tr'] as Lang[])
    .map((l) => postsIn(l, posts))
    .filter((own) => own.length)
    .map((own) =>
      [`## ${NAME[own[0].lang]}`, '', `All posts: ${SITE}${blogPath(own[0].lang)} · RSS: ${SITE}${blogPath(own[0].lang)}rss.xml`, '', ...own.map((p) => `- [${p.entry.data.title}](${SITE}${urlOf(p)}): ${p.entry.data.description}`)].join('\n'),
    );
  const items = [
    ...publishedGuides().map((g) => ({ title: g.title, path: guidePath(g), description: g.description, checked: g.checked })),
    ...publishedAlternatives().map((a) => ({ title: a.title, path: alternativePath(a), description: a.description, checked: a.checked })),
  ];
  if (items.length) {
    sections.push(
      [`## Comparisons with other apps`, '', `All comparisons: ${SITE}${ALTERNATIVES_PATH}`, '', ...items.map((p) => `- [${p.title}](${SITE}${p.path}): ${p.description} (checked ${p.checked})`)].join('\n'),
    );
  }
  const body = [BASE, ...sections].join('\n\n') + '\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
