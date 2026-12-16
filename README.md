# Jaws website: a case study

The new website of **Jaws Co., Ltd.** ([www.jaws.com.tw](https://www.jaws.com.tw/)), a Taiwanese connector maker, designed and built by **Arthur Danzin**.

**Read the case study: https://thraur.github.io/jaws-website/**

![The old Jaws homepage (left, an agency site archived in May 2026) beside the new one Arthur built (right).](assets/og.png)

## What this is

Jaws has made FFC/FPC and wire-to-board connectors in Taiwan since 1975. In 2026 I rebuilt its website from scratch: the design, the code, the catalogue, a film on the homepage, eight languages, the tools that let its staff run it, and the move of the domain to the new site. It has been live on jaws.com.tw since 13 September 2026.

The website's own code is private. This repository holds only the case-study page.

## Before and after

jaws.com.tw has been online since at least 1999. Before my rebuild it ran a PHP site made and hosted by an outside agency. The case study opens on a before/after you can scroll or drag: the agency site as the Internet Archive captured it on 14 May 2026, against the new site. As you scroll on, the new site switches to its dark theme and grows into a screen recording of the homepage film.

## By the numbers

| | |
|---|---|
| **8** | languages, each page with its own address in each |
| **32** | parts online, each photographed for the site |
| **581** | old product and category pages forwarded to the right new page |
| **35 s** | homepage film, drawn in code |
| **390** | commits, 6 Feb – 15 Dec 2026 |

## What is in it

- **Catalogue.** Every part has its own page, a photo taken for the site, and a button that starts a quote with that part already ticked. Parts that differ only in height link to each other.
- **Eight languages.** English, Traditional and Simplified Chinese, Japanese, Italian, French, Spanish and German. Code checks every translation before it is saved: if a placeholder, tag, link or photo does not match the English, the translation is dropped and the English kept.
- **The film.** A 35-second film that plays by itself on the homepage, drawn with the Web Animations API over the real product photos. It reads the live catalogue, so a new product appears in it with no new release. Three chapters: Precision, Production (210 machines, 5–6 million connectors a month), Certified (six certificates, 1998 to 2023, each with what it covers).
- **Staff admin.** Staff manage products, news and quote requests, and switch what the site puts forward: up to 8 families, 5 products and 5 news articles, each cap enforced by the screen and by a database trigger.
- **AI article tool.** Staff drop in photos and notes; the tool writes an English draft (Gemini 3.5 Flash Lite via OpenRouter), a person checks and approves it, and it is translated into seven more languages, each translation checked by code. A 13-photo article cost 1 US cent; spending is capped at US$3 a month.
- **The domain move.** On 13 September 2026 the domain moved from the old agency's DNS to the registrar's own and was pointed at the new site, with the company's Microsoft 365 email kept running. 430 old product pages and 151 old category pages forward to the right new page.

## Stack

| | |
|---|---|
| Framework | Next.js 14.2 (App Router), React 18.3, TypeScript 5.9 |
| Styling | CSS Modules |
| Data | Supabase: Postgres 17, Auth, Storage, row-level security |
| Hosting | Koyeb, Singapore, in a Docker container (Vercel until 15 Dec 2026) |
| Protection | Upstash Redis rate limiting, Cloudflare Turnstile |
| AI | OpenRouter, for the article writer and the translator |

## Timeline

| Date | What landed |
|---|---|
| 6 Feb 2026 | First version: a full rebuild with an admin panel, client accounts and 8 languages from day one |
| 21 Apr 2026 | The whole site moves to the editorial design |
| 12 Sep 2026 | Catalogue rebuilt from a new photo shoot; launch audit (security, search, speed) |
| 13 Sep 2026 | The domain moves; the new site is live on jaws.com.tw |
| 28 Sep 2026 | The homepage film goes live |
| 29 Sep 2026 | Second photo batch: 32 parts live, with links between heights |
| 1 Nov 2026 | The AI article tool |
| 16 Nov 2026 | The company's spelling corrections applied to 24 part names; old addresses keep working |
| 15 Dec 2026 | Hosting moves from Vercel to Koyeb in one afternoon |

## Credit

Designed and built by Arthur Danzin. Claude Code was my pair programmer: 325 of the 390 commits carry its co-author line. I decided what the site does, how it looks and the rules it follows.

## About this page

Static HTML, CSS and vanilla JavaScript: no build step, no libraries, no tracking, no cookies, no third-party requests. The page is scroll-animated: pinned scenes (the before/after hand-off into the film, the eight languages) and drawn diagrams, run by a small script that turns scroll position into CSS variables. Scrolling is controlled: wheel, touch and keys glide to a top speed, lower inside the animated scenes, so the animation plays at the same pace however fast someone flicks. Without JavaScript, or with reduced motion turned on, it is a plain static page with the same content. Fonts: Space Grotesk and JetBrains Mono, both under the SIL Open Font License (see `assets/fonts/`). The "before" screenshots come from the Internet Archive; the "after" screenshots and the film recording were taken from the live site on 15 December 2026, in its light and dark themes.

This is an independent case study, not the website of Jaws Co., Ltd.; the Jaws name and logo belong to the company.

## More by Arthur

- [Folio](https://thraur.github.io/folio-releases/)
- [Vigil](https://thraur.github.io/vigil/)
- [PlumiBot](https://thraur.github.io/plumibot/)
- Jaws website (this page)
