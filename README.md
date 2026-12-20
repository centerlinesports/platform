# Center Line Sports

**Live site:** https://centerlinesports.app
**Repository:** `centerlinesports/platform` (GitHub Pages, `main` branch, repo root)

Center Line Sports is a free, static website that links to a set of web apps for sports:

| App | Path | What it does |
|---|---|---|
| Hockey Practice Planner | [`/hockey/`](https://centerlinesports.app/hockey/) | Draw, save, and animate drills on an NHL or International (IIHF) rink |
| Soccer Practice Planner & Playbook | [`/soccer/`](https://centerlinesports.app/soccer/) | Practice plans and a playbook (11 v 11, 9 v 9 and 7 v 7 formations, pressing, set pieces, build-out) animated on a soccer field, with 32 starter drills ([`soccer/README.md`](soccer/README.md)) |
| Football Playbook & Practice Planner | [`/football/`](https://centerlinesports.app/football/) | A playbook (plays by formation, flip, wristbands and call sheets) and practice plans that rep the plays, animated on a football field ([`football/README.md`](football/README.md)) |
| Basketball Practice Planner & Playbook | [`/basketball/`](https://centerlinesports.app/basketball/) | Practice plans and a playbook (sets, inbounds, press breaks, defenses) animated on a basketball court with high school, college or NBA lines ([`basketball/README.md`](basketball/README.md)) |
| Lacrosse Practice Planner & Playbook | [`/lacrosse/`](https://centerlinesports.app/lacrosse/) | Practice plans and a playbook (sets, man-up and man-down, clears, rides, faceoffs and draws), animated on a lacrosse field with boys' or girls' markings ([`lacrosse/README.md`](lacrosse/README.md)) |
| Volleyball Practice Planner & Playbook | [`/volleyball/`](https://centerlinesports.app/volleyball/) | Practice plans and a playbook (serve receive for all six 5-1 rotations, offense, free ball, coverage, serving and defense), animated on an indoor or beach court ([`volleyball/README.md`](volleyball/README.md)) |
| Baseball Practice Planner & Playbook | [`/baseball/`](https://centerlinesports.app/baseball/) | Practice plans and a playbook (bunt coverages, first-and-third, pickoffs, rundowns, cutoffs and relays, steals and squeeze), animated on a Little League, 50/70, high school or softball diamond ([`baseball/README.md`](baseball/README.md)) |
| Golf Stats | [`/golf/`](https://centerlinesports.app/golf/) | Track every hole (score, fairways, greens in regulation, putts), scorecards, trends and a handicap estimate, with a shared course list to pick from ([`golf/README.md`](golf/README.md)) |
| Zamboni Race | [`/zamboni-race/`](https://centerlinesports.app/zamboni-race/) | Party race game: an iPad or TV is the rink, phones steer the Zambonis with buttons or by tilting (linked from the homepage under **Games**) |

How the apps compare with other coaching apps, as a feature grid and tables: [section 13](#13-center-line-vs-competitors-all-sports-december-2026) (all sports), with football and hockey in more depth in sections 14 and 15.

The site also has a **[blog](https://centerlinesports.app/blog/)** (`/blog/`) for news, app updates, and tips.

The Mahjong Hand Finder was removed from the site in December 2026 (the `mahjong/` folder, its blog post, screenshot, and test workflow were deleted; `/mahjong/` now shows the 404 page). It's still in the git history if it's ever needed again.

Brand files (business card) live in [`brand/`](brand/README.md). They're mostly print files; the About page shows the card's front image (`brand/business-card/business-card-front.png`).

Every sport listed as coming soon is now live; new ones can be added the same way (see "Adding a coming-soon sport as a live app" below).

There are no servers, databases, or accounts. Everything is static files served by GitHub Pages, and each app keeps its data in the visitor's own browser. Two apps use a free outside service: Zamboni Race phones find the big screen through PeerJS's public matchmaking (the race itself then runs device to device; see [`zamboni-race/README.md`](zamboni-race/README.md#how-phones-find-the-ipad)), and Golf Stats can look up a course in OpenGolfAPI when the player taps the search button (see [`golf/README.md`](golf/README.md#online-search-opengolfapi)).

---

## Contents

- [Where everything lives](#where-everything-lives)
- [1. System overview](#1-system-overview)
- [2. Domain and DNS (GoDaddy)](#2-domain-and-dns-godaddy)
  - [Required records](#required-records)
  - [Rules](#rules)
- [3. Web hosting (GitHub Pages)](#3-web-hosting-github-pages)
  - [HTTPS and the .app domain](#https-and-the-app-domain)
- [4. Email (ImprovMX)](#4-email-improvmx)
  - [Contact form (Web3Forms)](#contact-form-web3forms)
- [5. Repository layout](#5-repository-layout)
- [6. Homepage design (index.html)](#6-homepage-design-indexhtml)
- [7. Blog, About, FAQ, and Contact pages](#7-blog-about-faq-and-contact-pages)
  - [Blog (/blog/)](#blog-blog)
  - [Design](#design)
  - [Blog name (under consideration)](#blog-name-under-consideration)
  - [Adding a post](#adding-a-post)
- [8. App architecture (summary)](#8-app-architecture-summary)
  - [AI drill builder: bring your own key (design decision, 2026-12-18)](#ai-drill-builder-bring-your-own-key-design-decision-2026-12-18)
- [9. Making changes](#9-making-changes)
- [10. Troubleshooting](#10-troubleshooting)
- [11. Planned / optional](#11-planned--optional)
- [12. AI costs and future pricing (to revisit)](#12-ai-costs-and-future-pricing-to-revisit)
- [13. Center Line vs competitors, all sports (December 2026)](#13-center-line-vs-competitors-all-sports-december-2026)
- [14. Football competitors (December 2026)](#14-football-competitors-december-2026)
- [15. Hockey competitors (December 2026)](#15-hockey-competitors-december-2026)
- [License and copyright](#license-and-copyright)
- [Exit plan](#exit-plan)
- [Costs](#costs)

---

## Where everything lives

GitHub is the source of truth. The Mac folders are copies, so pull before you start work.

| GitHub (source of truth) | Mac folder | Notes |
|---|---|---|
| [apexfoundryworks/platform](https://github.com/apexfoundryworks/platform) | `~/Developer/apexfoundryworks/platform` | Main site, https://apexfoundryworks.com |
| [apexfoundryworksapp/platform](https://github.com/apexfoundryworksapp/platform) | none | Apex backup, https://apexfoundryworksapp.github.io/platform/, copied automatically. Don't edit it |
| [centerlinesports/platform](https://github.com/centerlinesports/platform) | `~/Developer/centerlinesports/platform` | Main site, https://centerlinesports.app |
| [centerlinesportsapp/platform](https://github.com/centerlinesportsapp/platform) | none | Centerline backup, https://centerlinesportsapp.github.io/platform/, copied automatically. Don't edit it |

## 1. System overview

```mermaid
flowchart LR
    V["Visitor<br/>iPhone · iPad · Mac"]

    subgraph GD["GoDaddy (domain registrar and DNS)"]
        DNS["DNS zone<br/>centerlinesports.app"]
    end

    subgraph GH["GitHub"]
        REPO["Repo centerlinesports/platform<br/>branch main"]
        PAGES["GitHub Pages<br/>static hosting"]
        LE["Let's Encrypt certificate<br/>(issued by GitHub)"]
        ACT["GitHub Actions<br/>tests and publish retry"]
    end

    subgraph IM["ImprovMX (free plan)"]
        FWD["Email forwarding<br/>hello@centerlinesports.app"]
    end

    INBOX["Owner's Gmail inbox"]

    V -- "1. Look up name" --> DNS
    DNS -- "A records → GitHub" --> PAGES
    DNS -- "MX records → ImprovMX" --> FWD
    V -- "2. HTTPS request" --> PAGES
    LE -. "certificate" .-> PAGES
    REPO -- "push to main publishes" --> PAGES
    REPO --> ACT
    V -- "Email us / Notify me<br/>(visitor's mail app)" --> FWD
    FWD -- "forwards" --> INBOX
```

| Layer | Provider | Role |
|---|---|---|
| Domain | GoDaddy | Owns `centerlinesports.app` and hosts its DNS zone |
| Website hosting | GitHub Pages | Serves the files in this repo |
| HTTPS | GitHub Pages (Let's Encrypt) | Free certificate, renewed automatically |
| Email | ImprovMX (free plan) | Forwards `hello@centerlinesports.app` to the owner's Gmail |
| Contact form | Web3Forms (free plan) | Emails contact-form messages to the owner's Gmail (section 4) |
| Game matchmaking | PeerJS public cloud (free) | Lets Zamboni Race phones find the big screen by room code; the race runs device to device over WebRTC |
| AI drill builder (optional) | The coach's own Claude, OpenAI or Gemini account | ✨ Describe a drill in the planners calls the AI company straight from the coach's browser with the coach's own key; no Center Line Sports server or cost (section 8) |
| Automation | GitHub Actions | App tests (hockey, soccer, football, basketball, lacrosse, volleyball, baseball, golf, Zamboni Race); retries a stalled Pages publish |

---

## 2. Domain and DNS (GoDaddy)

The domain is registered at GoDaddy, and its DNS records are managed there (GoDaddy → My Products → the domain → **DNS**).

### Required records

| Type | Name | Value | Priority | Purpose |
|---|---|---|---|---|
| A | `@` | `185.199.108.153` | | Website (GitHub Pages) |
| A | `@` | `185.199.109.153` | | Website (GitHub Pages) |
| A | `@` | `185.199.110.153` | | Website (GitHub Pages) |
| A | `@` | `185.199.111.153` | | Website (GitHub Pages) |
| CNAME | `www` | `centerlinesports.github.io` | | `www.centerlinesports.app` → site |
| MX | `@` | `mx1.improvmx.com` | 10 | Email (ImprovMX) |
| MX | `@` | `mx2.improvmx.com` | 20 | Email (ImprovMX, backup) |
| TXT | `@` | `v=spf1 include:spf.improvmx.com ~all` | | SPF for forwarded mail |

### Rules

- **No other A records for `@`.** GoDaddy sometimes adds a "Parked" A record or turns on **Forwarding**. Either one sends some visitors to a GoDaddy server that has no certificate for this domain, which shows "This Connection Is Not Private" (see [Troubleshooting](#10-troubleshooting)).
- **No other MX records.** Old GoDaddy mail records (for example `*.secureserver.net`) must be removed, or some mail goes there.
- **Only one SPF (`v=spf1`) TXT record.** If another service needs SPF, merge its `include:` into this one line.
- **CAA records**, if any, must allow `letsencrypt.org`, or GitHub can't issue the certificate.
- Website records (A, CNAME) and email records (MX, TXT) are independent. Changing one doesn't affect the other.

---

## 3. Web hosting (GitHub Pages)

| Setting | Value |
|---|---|
| Source | Deploy from branch `main`, folder `/` (root) |
| Custom domain | `centerlinesports.app` (stored in the [`CNAME`](CNAME) file) |
| Enforce HTTPS | On |

- **Publishing:** every push to `main` triggers GitHub's "pages build and deployment" workflow. Changes are usually live in 1–2 minutes.
- **Backup site:** every push to `main` also updates the copy at https://centerlinesportsapp.github.io/platform/ (repo `centerlinesportsapp/platform`), through [`.github/workflows/copy-to-second-repo.yml`](.github/workflows/copy-to-second-repo.yml). Never edit the copy directly; the next update replaces it.
- **`CNAME` file:** holds the custom domain. Don't delete it. Clearing and re-saving the custom domain in Settings → Pages removes and re-creates it.
- **Old address:** the site used to live in the `kurt-crockett/ai` repo at `https://kurt-crockett.github.io/ai/...`.
- **[`.github/workflows/pages-retry.yml`](.github/workflows/pages-retry.yml):** GitHub's own publish step sometimes stalls and fails. This workflow re-runs a failed publish automatically, up to 2 more times.

### HTTPS and the `.app` domain

Every `.app` domain is on the browsers' HSTS preload list, so Safari, Chrome, and others **only** connect over HTTPS. The site doesn't work at all without a valid certificate.

GitHub issues the certificate (Let's Encrypt) after its DNS check passes, then renews it automatically. If the check fails (usually because of a stray DNS record), no certificate is issued, and **Enforce HTTPS** shows "certificate has not yet been issued". To fix it, see [Troubleshooting](#10-troubleshooting).

---

## 4. Email (ImprovMX)

```mermaid
sequenceDiagram
    participant S as Sender (visitor)
    participant DNS as GoDaddy DNS
    participant IM as ImprovMX
    participant G as Owner's Gmail
    S->>DNS: Where does mail for centerlinesports.app go?
    DNS-->>S: MX → mx1 / mx2.improvmx.com
    S->>IM: Message to hello@centerlinesports.app
    IM->>G: Forward to the owner's Gmail
    Note over G: Replies come from the Gmail address<br/>(sending as hello@ needs a paid plan)
```

| Item | Detail |
|---|---|
| Address | `hello@centerlinesports.app` |
| Plan | ImprovMX Free: 1 domain, up to 25 aliases, 500 forwarded emails per day, 7-day logs |
| Destination | The owner's Gmail inbox (set in the ImprovMX dashboard) |
| Sending as `hello@` | Not on the free plan. Replies go out from the Gmail address. Sending as `hello@` needs a paid ImprovMX plan (SMTP) and Gmail's "Send mail as". |
| Dashboard check | ImprovMX → domain → **Check again** shows a green check when MX and SPF are correct |

**Testing tip:** send the test from a *different* account than the Gmail it forwards to. Gmail often files a message you sent to yourself only under Sent, so the forwarding looks broken when it isn't. Check Spam the first time.

### Contact form (Web3Forms)

The contact form lives on its own page, [`/contact/`](https://centerlinesports.app/contact/) (Name, Email, Topic, Message), instead of a visible email address. **`hello@centerlinesports.app` doesn't appear anywhere in the site's code.**

```mermaid
flowchart LR
    F["Contact form<br/>centerlinesports.app/contact/"] -- "POST (fetch)" --> W["Web3Forms<br/>api.web3forms.com/submit"]
    W -- "email" --> G["Owner's Gmail<br/>(filtered into labels)"]
```

| Item | Detail |
|---|---|
| Service | [Web3Forms](https://web3forms.com), free plan: 250 submissions per month |
| Endpoint | `https://api.web3forms.com/submit` |
| Delivery | The Web3Forms account (and its access key) is registered to the owner's Gmail address, so every form message is emailed straight to that inbox. It doesn't go through ImprovMX or `hello@`. To change where messages land, create a new key on web3forms.com for the new address and replace `access_key` in `contact/index.html`. |
| Access key | `a616cab1-9cc7-42c4-a488-7f4672434845`, in a hidden `access_key` field. The key is public by design: it only routes messages to the inbox it was created for and doesn't reveal the address. |
| Sending | The page's script posts with `fetch`, so visitors stay on the page and see "Thanks! Your message was sent." It gives up after 20 seconds with "Couldn't send just now." If the script can't run, the form posts normally and `redirect` returns to `/contact/?sent=1`. |
| Spam | Hidden honeypot checkbox `botcheck` |
| Email | `subject` (set from the topic), `from_name` "Center Line Sports website"; replies go to the visitor's `email` |
| Checks | Name, a valid email, a topic, and a message are required; errors appear under each field |
| Privacy line | "Any contact info you submit is used only to reply to you. It's never sold and never shared. Messages are delivered by our form service, Web3Forms." |

**Why not FormSubmit:** FormSubmit was tried first, but its activation for the live domain kept timing out, and its replies took over a minute. Web3Forms needs no per-site activation: the key is emailed when you create it on web3forms.com.

**Topic → email values.** The dropdown shows the full name, but the email's **Topic** row shows the option's short *value*, and the subject starts with a tag:

| Dropdown shows | Topic row in the email (value) | Subject |
|---|---|---|
| Hockey Practice Planner | `Hockey` | `[CLS Hockey] New message from centerlinesports.app` |
| Soccer Practice Planner | `Soccer` | `[CLS Soccer] New message from centerlinesports.app` |
| Football Playbook & Practice Planner | `Football` | `[CLS Football] New message from centerlinesports.app` |
| Basketball Practice Planner & Playbook | `Basketball` | `[CLS Basketball] New message from centerlinesports.app` |
| Coming soon: notify me or suggest a sport | `Coming soon` | `[CLS Coming Soon] …`, or `[CLS Coming Soon] Notify me: <Sport>` from a card |
| Website or something else | `General` | `[CLS General] New message from centerlinesports.app` |

The values and tags are set in `contact/index.html` on each `<option>` (`value` and `data-tag`).

**Gmail filters (recommended setup).** Filter on the **subject tag**, not the Topic value. The tag is always at the start of the subject, while a plain word like "Hockey" could also appear in the body of an unrelated message.

| Gmail filter: Subject | Apply label |
|---|---|
| `"CLS Hockey"` | Hockey |
| `"CLS Soccer"` | Soccer |
| `"CLS Football"` | Football |
| `"CLS Basketball"` | Basketball |
| `"CLS Coming Soon"` | Coming Soon |
| `"CLS General"` | General |

To create each one: Gmail search bar → filter icon → put the text (with quotes) in **Subject** → **Create filter** → **Apply the label** (and optionally **Also apply filter to matching conversations**) → **Create filter**.

**Notify me:** each coming-soon card links to `/contact/?topic=Coming%20soon&sport=<Sport>`. The Contact page reads those values, picks the "Coming soon" topic, and fills in the message. This works without any script on the homepage. The page also accepts `?topic=Hockey` (or Soccer, General) to preselect a topic. The Mahjong topic was removed; an old `?topic=Mahjong` link just leaves the dropdown unselected.

**Contact list from Gmail:** [`tools/gmail-contact-list/`](tools/gmail-contact-list/) holds a Google Apps Script that searches Gmail for the `[CLS …]` form messages and builds a private Google Sheet of everyone who wrote (with a "Notify me" list per sport). The list itself lives only in Google Sheets. Never commit names or email addresses to this public repo.

---

## 5. Repository layout

```
/
├── index.html            Homepage (centerlinesports.app)
├── 404.html              "Offside: That page isn't here" page
├── about/index.html      About page (story, at-a-glance facts, tilted business card, values)
├── apps/index.html       App view: an iPhone-style folder of every app, shown instead of the homepage when it is opened from a Home Screen icon (see section 6)
├── faq/index.html        FAQ page (tap-to-open questions)
├── features/index.html   Features page: "What each app does" grid, then features by category, biggest first, with sport badges
├── contact/index.html    Contact page with the Web3Forms form
├── blog/                 Blog (centerlinesports.app/blog/), see section 7
│   ├── index.html        Blog home: "From the bench" with a card per post
│   ├── blog.css          Shared styles for the blog, About, FAQ, and Contact pages (linked as blog.css?v=N; change N on every page whenever the file changes so browsers fetch the new copy. All pages currently link ?v=5)
│   ├── feed.xml          RSS feed
│   └── <slug>/index.html One folder per post (welcome, practice-planners, soccer-practice-planner, golf-stats)
├── CNAME                 Custom domain for GitHub Pages
├── README.md             This file
├── assets/
│   ├── center-line-sports-logo.png   Logo used on the homepage and 404
│   ├── favicon.svg, favicon-32.png   Browser tab icon
│   ├── apple-touch-icon.png          iPhone/iPad Home Screen icon (180×180)
│   ├── share.png                     Link-preview image (1200×630): "Free practice planners for coaches · Hockey · Soccer"
│   ├── hockey-/soccer-/football-/basketball-/lacrosse-/volleyball-/baseball-/golf-preview.jpg   "See the apps" screenshots
│   └── features/                     Features page screenshots (ai, 3d, practice, golf, everywhere .jpg, 1200px wide)
├── brand/                Business card source and print files (see brand/README.md); the About page uses its front PNG
├── hockey/               Hockey Practice Planner (live)
├── soccer/               Soccer Practice Planner & Playbook (live)
├── football/             Football Playbook & Practice Planner (live)
├── basketball/           Basketball Practice Planner & Playbook (live)
├── lacrosse/             Lacrosse Practice Planner & Playbook (live)
├── volleyball/           Volleyball Practice Planner & Playbook (live)
├── baseball/             Baseball Practice Planner & Playbook (live; baseball and softball)
├── exchange/             🌐 Drill exchange lists, one per sport (hockey, basketball and volleyball use theirs; lacrosse.json and baseball.json are ready for when those apps turn it on; backups/ from admin publishes). Written by the Worker and the in-app admin, not by hand
├── workers/drill-exchange/  Cloudflare Worker that adds shared drills to exchange/ (see its README)
├── shared/               Code more than one app uses: planner/ (the practice planner core every sport shares), gist-sync.js (sync between devices) and help-chat.js (💬 Ask a question); see shared/README.md
├── golf/                 Golf Stats tracker (live; plain index.html + golf.js, no app build)
├── zamboni-race/         Zamboni Race party game (live; built web version in app/, see its README)
├── tools/gmail-contact-list/  Google Apps Script: build a private contact list from the form emails in Gmail
├── tools/claude-skill/   💬 Claude skill "Centerline drill links": Claude (app or claude.ai) makes a drill or practice and answers with a #drill= / #plan= link. build.mjs regenerates SKILL.md, make_link.py and the download zip from the sport packs; test.mjs checks the links match the in-app AI import
└── .github/workflows/    hockey-, soccer-, football-, basketball-, lacrosse-, volleyball-, baseball-, golf-, zamboni-race-tests.yml; pages-retry.yml
```

Everything in the repo is public and reachable at `centerlinesports.app/<path>`, including the folders that aren't linked from the homepage.

---

## 6. Homepage design (`index.html`)

One self-contained HTML file with inline CSS and a small inline script. No frameworks, no build step.

| Section | Notes |
|---|---|
| Header | Wordmark plus a menu: Sports · Features · Games · Apps · Blog · About · FAQ · Contact (Sports, Games, and Apps scroll on the page; the rest open their own pages) |
| Hero | Logo, "Find your game" eyebrow, "Play at Center Line.", and the intro line, which ends with a red **FREE** "(full version, no ads)" |
| Free strip | A light-red band under the hero: "Every Center Line Sports app is **FREE**. No ads, no account." (`.free-strip`; the red bold word is `.free`) |
| 📲 Add to Home Screen | A light-blue band under the free strip (`#addHome`), shown only on phones and tablets in the browser. Its button opens a chooser of the seven planners and Golf Stats; each opens with `#add-home` and shows its own install guide (see `shared/README.md`). Each app is added on its own, not the homepage, because each app keeps its own saved plans |
| Sports | Hockey, Soccer, Football, Basketball, Lacrosse, Volleyball, Baseball and Golf cards in two columns, then a navy **See all features →** banner (`.all-features`, links `/features/`). A coming-soon sport goes after the banner as a `soon-card` in a `<section class="soon">` (none right now) |
| App view banner | Right after **See all features**: a light-blue banner (`.app-view`) with a mini 3×3 folder of the real app icons, "App view: every app in one folder", and an **Open app view →** pill to `apps/`. On phones and tablets in the browser, a line under it (`#appViewAdd`) opens the 📲 Home Screen steps for the homepage itself (`ahGuide`) |
| Games | One full-width card, **Zamboni Race** ("09 / Party game", ice-blue "Play now" tag) → `/zamboni-race/` |
| See the apps | Hockey, Soccer, Football, Basketball, Lacrosse, Volleyball, Baseball and Golf screenshots (two columns); each opens its app. |
| Help strip | Two cards: **Read the FAQ** → `/faq/` and **Send us a message** → `/contact/` |
| Footer | © year (filled in automatically) Center Line Sports. All rights reserved., Features, Blog, About, FAQ, Contact, and **App view** (→ `/apps/`) links |

- **Brand colors:** navy `#0b1f3a`, red `#c8102e`, ice blue `#4fa8d8`, ink `#172536`, muted `#627184`, paper `#f4f7fa`.
- **Sport icons** are inline SVG in the page, with no image files, so they stay sharp at any size.
- **Responsive:** one breakpoint at 760px. Below it, cards stack, coming-soon cards show two per row, and the contact panel stacks.
- **`<head>`:** description, favicon and Home Screen icon, `theme-color`, Open Graph and Twitter tags (link previews use `assets/share.png`).
- **App view switch (first script in `<head>`):** when the page was opened from a Home Screen icon (`navigator.standalone` on iOS, `display-mode: standalone` elsewhere), it replaces itself with `/apps/`, unless the coach tapped **Full website** there (`localStorage` `cls.view` = `"site"`). `/?site` always shows the homepage; `/#apps` always opens the app view.
- **Module script (end of page):** shows the 📲 Add to Home Screen band and wires its chooser, from `/shared/install-guide.js`.
- **Script (end of page):** sets the footer year, labels the coming-soon cards (sport, "coming soon", its description, and "Ask to be notified") for screen readers, and redirects old `/#faq` and `/#contact` links to the new pages.

### App view (`apps/index.html`)

An iOS-style app folder for coaches who put the homepage itself on their Home Screen: a frosted "Center | Line Sports" folder, 3 across, with all nine apps (the seven planners, Golf and Zamboni Race) over a blurred rink. One self-contained file, inline CSS and script, relative paths (so branch previews work), no dependencies.

- **Icons** are each app's own `apple-touch-icon.png` (Zamboni uses `zamboni-race/app/icons/icon-180.png`). The glass is `backdrop-filter: blur()`; light and dark mode follow the device.
- **Tap:** the icon springs, then a panel in the icon's own background color (a pixel read near its top-left corner via canvas) grows from the icon to fill the screen while the icon stays its real size in the middle and fades, like iOS; then the app opens. The icon is never scaled up, so it stays sharp. Back restores the folder (`pageshow` clears the zoom layer).
- **First visit:** a one-time glass popup explains "Hold an app to move it"; **Continue** closes it for good (`cls.apps.v1` `tipSeen`).
- **Hold half a second:** icons wiggle; drag one to a new spot (pointer events with pointer capture). **Done** or a tap on the background ends it. The order saves on that device.
- **Blue dot:** each app in the `APPS` list has an `updated` date. The dot shows until the coach opens that app once after the date moves. First visit marks everything as seen, so a new coach sees no dots. **Bump `updated` when an app ships something worth noticing.**
- **Storage:** `localStorage` `cls.apps.v1` = `{ order, seen, started, tipSeen }`; `cls.view` = `"apps"` or `"site"`.
- **Full website** (centered under the folder; **Done** joins it in move mode) opens `/?site` and remembers the choice; the homepage footer's **App view** link switches back.
- **⌂ Apps button (way back):** a Home Screen app has no Safari back button, so every app opened from the Home Screen icon shows a button back: **Apps** (four squares) to `/apps/`, or **Home** (a house) to `/?site` when the icon shows the main page (after **Full website**): at the left of the top bar in the planners (`shared/planner/appshome.js`) and Golf (`golf/appshome.js`), and as a pill at the top left of Zamboni Race's start screen. One shared file decides when it shows and where it goes, `shared/apps-home.js`: Home Screen mode and `cls.view` = `apps` or `site`. The homepage sets `site` whenever it is shown in Home Screen mode. Golf and Zamboni keep copies (`golf/build.mjs` and Zamboni's tests check them).
- **Saved plans:** iOS gives each Home Screen icon its own storage, so planners opened from this folder keep their plans apart from Safari and from a planner added on its own. Export and import moves plans between them.
- **Layout:** 3 columns everywhere (5 on a phone held sideways), icons sized with `clamp()` for 320-wide Display Zoom up to iPad; safe-area padding for the notch and home bar.

---

## 7. Blog, About, FAQ, and Contact pages

These pages share one look (`blog/blog.css`): the same header menu, a navy hero with the red center-line stripe, and the same footer (Home · Blog · RSS · About · FAQ · Contact · Terms · Privacy · License).

| Page | Path | Contents |
|---|---|---|
| About | [`/about/`](https://centerlinesports.app/about/) | The story (retired software architect/engineer, 10 years coaching hockey), at-a-glance facts, the business card (front PNG from `brand/business-card/`, tilted -3.5° with a shadow), values, contact panel |
| Features | [`/features/`](https://centerlinesports.app/features/) | "What each app does" grid (every live app; Practice plans, Playbook, AI (your key: drills, practices, season, photo → drill; same in every planner since they share shared/planner/ai.js and season.js), Field sizes, Starter drills (drills + drawn practices, counted from each sport's STARTER_PACK and STARTER_PLANS), Lineups & rotations, Best for, then an "Every practice planner also has" strip for features every planner shares; no Stats column since only Golf tracks stats, so Golf says so under Best for; turns into cards under 720px), then six sections, biggest first: AI coach (incl. 📅 Plan a whole season), Plan and run practice (incl. 📝 Practice review), See it move, Plan and run practice, Golf stats, Works everywhere, Free. Each feature lists which apps have it (Hockey/Soccer/Football/Basketball/Lacrosse/Volleyball/Baseball/Golf badges). Only list live features; anything being built goes under Coming soon. Page-only styles are inline; header, hero and footer come from `blog/blog.css`. |
| FAQ | [`/faq/`](https://centerlinesports.app/faq/) | Tap-to-open questions (including what happens to plans if an app changes or goes away, and privacy), then "Didn't find your answer?" linking to Contact |
| Contact | [`/contact/`](https://centerlinesports.app/contact/) | Helpful links (FAQ, blog) and the contact form (section 4) |
| Terms of Use | [`/terms/`](https://centerlinesports.app/terms/) | Plain-English terms in Kurt's own name (not a company), with an effective date at the top: free and "as is"; what stays on the device and what leaves it (AI to the provider on the coach's own key, sync to their own Gist, shared drills to the exchange, GoatCounter usage counts only if turned on, PeerJS, OpenGolfAPI, Web3Forms); no ads, no account, no selling data; kids' info (rosters stay on the device, don't share kids' details in the exchange); coaches keep their own backups; may change or end, with a promise of a few weeks' notice in the apps and on the site reminding coaches to Export; drill exchange rules; coaching safety; name and logo; limits on liability; indemnification; Colorado law; severability; changes; contact form for questions and takedowns. Linked from every site footer (homepage, blog, About, FAQ, Contact, Features), not from the app pages. Keep the data section in step with the apps when a feature starts sending anything off the device |
| Privacy | [`/privacy/`](https://centerlinesports.app/privacy/) | What stays on the device (everything coaches make, rosters, AI keys) and what leaves it only when used: AI (straight to the coach's chosen provider), Gist sync (their own GitHub), drill exchange (drill + coach/team name via the Cloudflare Worker, published), share links, Golf "Near me" (rough location to OpenGolfAPI), Zamboni Race (PeerJS matching), contact form (Web3Forms). GitHub Pages logs, GoatCounter usage counts (with the site-wide off switch, `#counts`), children/COPPA, removal. **Update it whenever a feature starts sending data anywhere new.** |
| License | [`/license/`](https://centerlinesports.app/license/) | The `LICENSE` text as a readable page. If `LICENSE` changes, paste the new text into `license/index.html` too (one line per paragraph or list item) |

**Usage counts (GoatCounter, on since 2026-12-20).** Site code `centerlinesports` (dashboard: https://centerlinesports.goatcounter.com). Site pages load `/assets/stats.js` (one image request per page view: path, title, outside referrer, screen size). The planners count through `shared/planner/stats.js` (`/<sport>` per open, `/<sport>/use/<feature>` once per visit per feature), Golf Stats from `golf.js` (`/golf`, `/golf/use/…`), Zamboni Race from `public/stats.js` (`/zamboni-race/page/…`, `/zamboni-race/race/…`). Every counter counts only on https://centerlinesports.app (not previews, the backup mirror or test servers) and skips automated test browsers, Do Not Track, and devices where localStorage `centerlineStats` is `off` (the switch on the Privacy page); the apps also have their own Settings switch. No GoatCounter script, no cookies. The `how-to.html` guides and the redirect pages (`/hockey/` → `hockey.html`) are not counted.

### Blog (`/blog/`)

Plain HTML pages, like the rest of the site, with no blog engine and no build step.

| Page | Path |
|---|---|
| Blog home ("From the bench") | [`/blog/`](https://centerlinesports.app/blog/) |
| Welcome to Center Line Sports | [`/blog/welcome/`](https://centerlinesports.app/blog/welcome/) |
| The Hockey Practice Planner is live | [`/blog/practice-planners/`](https://centerlinesports.app/blog/practice-planners/) |
| Inside the Soccer Practice Planner | [`/blog/soccer-practice-planner/`](https://centerlinesports.app/blog/soccer-practice-planner/) |
| Golf Stats: know where your strokes go | [`/blog/golf-stats/`](https://centerlinesports.app/blog/golf-stats/) |
| The Football Playbook is live | [`/blog/football-playbook/`](https://centerlinesports.app/blog/football-playbook/) |
| Basketball, lacrosse, volleyball, and baseball are live | [`/blog/four-new-sports/`](https://centerlinesports.app/blog/four-new-sports/) |
| New in every planner: levels, a tour, bench mode, and a page for parents | [`/blog/new-in-every-planner/`](https://centerlinesports.app/blog/new-in-every-planner/) |
| RSS feed | [`/blog/feed.xml`](https://centerlinesports.app/blog/feed.xml) |

### Design

- **Blog home:** a navy hero with the red center-line stripe, then a grid of post cards (image, date, title, summary, "Read post →"). Cards fill two or three columns depending on screen width.
- **Post page:** "← All posts", the date, title, and summary in the hero, then the article (about 760px wide) with screenshots and captions, a navy call-to-action box with buttons to the app, and links to the other posts.
- **Shared header and footer:** the same menu as the homepage, Sports · Features · Games · Apps · Blog · About · FAQ · Contact (the first three point back to `/#sports`, `/#games`, and `/#see-apps`), with the current page highlighted. The footer has Home, Blog, RSS, About, FAQ, Contact, Terms, Privacy and License links.
- **Styles:** everything lives in `blog/blog.css`, with the same brand colors as the homepage.
- **Each page's `<head>`:** title, description, canonical URL, site icons, a link to the RSS feed, and link-preview tags using the post's image.

### Blog name (under consideration)

The blog's headline is currently **"From the bench"**. These alternatives are being considered:

| Option | Why it fits |
|---|---|
| Center Ice | Plays on the Center Line name and hockey's center line; reads as the heart of the site |
| The Huddle | Works for every sport; feels like news shared with the team |
| Notes from the Line | Direct nod to Center Line, and less tied to one sport than "the bench" |
| Chalk Talk | The coaching term for drawing plays on a board, which is what the planners do |
| Game Notes | Simple and neutral; fits every sport equally |
| Between Plays | Casual; suggests tips and updates in the moments between games |

Top picks so far: **Notes from the Line** (ties to the brand) and **Chalk Talk** (suits the practice planners).

To change it, update the `<h1>` in `blog/index.html`. Optionally also update the blog home's `<title>` and the feed `<title>` in `blog/feed.xml`.

### Adding a post

1. Pick a short slug, such as `drill-of-the-week-1`, and create `blog/<slug>/index.html`. Copy an existing post as a starting point.
2. In the new file, update the `<title>`, description, canonical URL, and `og:` tags; the date in the hero (`<time datetime="YYYY-MM-DD">`); the title and summary; the article text; and the call-to-action buttons.
3. Put any images in `/assets/` (or in the post's folder) and reference them with full paths like `/assets/my-image.jpg`.
4. Add a card for the post at the **top** of the grid in `blog/index.html` (newest first).
5. Add an `<item>` at the top of `blog/feed.xml` with the title, link, guid, `pubDate`, and summary.
6. Optional: add the new post to the "More posts" links at the bottom of the other posts.
7. Commit and push. The post is live in about 1–2 minutes.

Writing tips: lead with what the reader gets, use short sections with headings, include a screenshot, and end with a link to the app.

---

## 8. App architecture (summary)

Each app is a static web app. Details are in each folder's own README and docs.

| | Hockey / Soccer / Football / Basketball / Lacrosse / Volleyball / Baseball planners | Golf Stats | Zamboni Race |
|---|---|---|---|
| Code | One shared planner core (`shared/planner/`, ES modules) plus a small sport pack in each app's `src/`, joined into one `hockey.html` / `soccer.html` / `football.html` / `basketball.html` / `lacrosse.html` / `volleyball.html` / `baseball.html` by `build.mjs` (Node, no dependencies) | One plain `index.html` (markup and CSS), `golf.js` (logic) and `courselist.js` (shared course list); no app build. `build.mjs` only makes `how-to.html` and copies the shared `gistsync.js` and `helpchat.js` | Shared game logic in `src/`, pages in `public/` (three.js, PeerJS). `npm run build:web app` builds the published copy into `app/`; `server.js` is an optional Node/WebSocket version for a Mac |
| Data | IndexedDB in the visitor's browser; settings in localStorage. Nothing is sent to our servers; optional sync goes to the user's own GitHub (below). | localStorage key `clsGolf.v1` (courses and rounds), settings in `clsGolf.settings`. Nothing is sent to our servers; optional sync goes to the user's own GitHub. The shared course list is the static file `golf/courses.json`, edited in the app and published to this repo with a GitHub token. The optional online course search asks OpenGolfAPI, and only on a tap: it sends the typed name or a location rounded to about a mile. | The race lives in the big screen's page; each device keeps its own settings in localStorage (`zr-*` keys) |
| Moving data | Optional sync between devices through an encrypted secret Gist in the user's own GitHub account (`shared/gist-sync.js`); Export/Import JSON files; drill links pack the drill into the URL after `#drill=` (never sent to a server) | Optional sync between devices (same `shared/gist-sync.js` engine as the planners); Export/Import one JSON backup; import merges by id | Phones join by QR code or 4-letter room code, then connect straight to the big screen over WebRTC |
| Parent & player link | A read-only team page for families (`shared/planner/parents.js`): a snapshot packed into the link, or one season-long link whose data sits encrypted in a second secret gist in the coach's own GitHub (the Sync token), updated after each sync. No server of ours, no accounts; player names only if the coach turns them on | — | — |
| Offline | `sw.js` service worker keeps a copy; shows an **Update ready** popup (Update now / Not now) when a new `hockey.html` / `soccer.html` / `football.html` / `basketball.html` / `lacrosse.html` / `volleyball.html` / `baseball.html` is posted | `sw.js` keeps a copy for use on the course with no signal; same **Update ready** popup, only when `golf.js` `VERSION` changes | Needs a connection (phones talk to the big screen live) |
| Home Screen | `manifest.webmanifest` (`start_url` = the app page, `id`, `display: standalone`, icons 180 / 192 / 512 plus a 512 maskable for Android) | `manifest.webmanifest` (same icon set) | `app/manifest.webmanifest` |
| Claude app | `tools/claude-skill/`: a skill coaches add to their own Claude account. Claude writes drill JSON in the same shape as the in-app ✨ AI and runs the embedded `make_link.py` (a Python port of `aiBuildDrill` + `packDrill`), which returns a `#drill=` / `#plan=` link. No server, no key, no change to the apps | — | — |
| Back button | `shared/planner/back.js`: Android's Back (and a browser's Back) closes the top flyout, window, ⋯ menu, plans drawer or bench mode instead of leaving the app, using one extra history entry while something is open | Same idea inline in `golf.js` for sheets and the ⋯ menu | — |
| Tests | Playwright smoke tests in `tests/`, run by GitHub Actions in Chromium and WebKit at iPhone, iPad and Mac sizes, plus Chrome on Android (`ANDROID=1`: a 360-wide phone, a Pixel 7 and a Galaxy Tab, with Android user agents and pixel density) | Playwright smoke tests in `golf/tests/` (also check the golf math), with the same `ANDROID=1` run | `node --test` unit tests in `test/`; the workflow also fails if `app/` doesn't match the source |
| Version | `APP_VERSION` in each `src/sport.js` (a date, like 2026.12.18), shown in the bottom bar and Settings → Data; tap it for What's new (`CHANGES` in `shared/planner/menu.js`) | `VERSION` in `golf.js`, shown in the ⋯ menu | `src/version.js`, shown in the game with a What's new popup |
| AI | Optional ✨ Describe a drill (`shared/planner/ai.js`), bring your own key (below) | (none) | (none) |
| Docs | `README.md`, `HOW-TO-USE.md` (→ `how-to.html`, which 💬 Ask a question searches) | `README.md`, `HOW-TO-USE.md` (→ `how-to.html`, which 💬 Ask a question searches) | `README.md`, `HOW-TO-USE.md`, and the in-game `help.html` |

### AI drill builder: bring your own key (design decision, 2026-12-18)

**What it does.** In Hockey, Soccer, Football, Basketball, Lacrosse, Volleyball and Baseball, ✨ Describe a drill turns a typed or spoken description ("2 on 0 from opposite corners, pass down the ice, shoot on the goalie") into a drawn, animated drill: players, lines, passes, shots, steps, captions and notes. It opens as a draft the coach can Keep, Change, Try again or Discard. The code is one shared core module, `shared/planner/ai.js`, so every sport gets it; each sport pack adds only `AI_PACK` in `sport.js` (surface size and landmarks).

**Why "bring your own key" (chosen over running our own AI server):**
- **No cost and no server for Center Line Sports.** The site stays static GitHub Pages. Each coach pays the AI company directly, about 1 to 5 cents a drill, from a prepaid balance they control.
- **AI is an optional extra.** The app works fully without a key; devices without one only see how to set it up.
- **Easy setup in the app.** Settings → ✨ AI has **🔑 Get a key** (deep link to the company's API key page), step-by-step instructions including buying $5 of credit, and **📋 Paste key**, which reads the clipboard, detects the company from the key's prefix, and checks it with a tiny request (✓ Ready, or a plain error such as "no credit yet").
- **More than one AI company:** Claude (Anthropic), ChatGPT (OpenAI) and Gemini (Google), so coaches can use an account they already have. Gemini has a free tier, so a coach can try it for nothing.
- **Voice:** 🎤 Speak uses the browser's Web Speech API where present (Safari on Mac, iPhone and iPad; Chrome); the iOS keyboard's dictation mic always works too.
- **Later, a no-key option:** some browsers (Chrome first) are shipping a small built-in AI model. It is free and offline but not in Safari on iPhone/iPad yet, so it can only be a bonus provider later.

**How it works.**
- The browser calls the AI company's public API with `fetch()` straight from the page: Anthropic Messages API (with the `anthropic-dangerous-direct-browser-access` header that allows browser calls), OpenAI Chat Completions (JSON mode), Gemini `generateContent` (JSON response type). No SDK, so the planners stay one file with no build dependencies.
- The prompt is built from the sport pack: surface size and landmarks (`AI_PACK`), line kinds (`KIND`), object types (`OBJ_NAMES`), roles and views. The model returns compact JSON (objects with ids, lines with `by`/`to`, steps, captions).
- The app never trusts the numbers blindly: `aiBuildDrill()` drops unknown types, clamps coordinates to the surface, links each movement line to its player, snaps each line's start to where that player is at that step, snaps pass ends to the receiver, times a pass to arrive with a moving receiver, and adds a puck/ball if the drill needs one. The result goes through the normal `normDrill()`, so it saves, syncs, prints and animates like any hand-drawn drill.
- "Change…" sends the current drill (as the same JSON) plus the coach's change request, so edits build on the draft.

**More AI tools (2026-12-19), same key, same module.** Kurt picked four follow-ups:
- **Change any drill by talking.** Sends the open drill's JSON plus the instruction. The answer is applied *in place* (same drill id, library link, stations), with `pushUndo()` so Undo works and a saved copy so **↶ Put back** restores it exactly. Objects the AI keeps (same id) keep fields the AI never sees, such as roster names, so changes don't wipe a roster; roster names are still never sent.
- **Easier / Harder / Age group.** One-tap canned change instructions (`aiQuick`), with one age guide (U8 to adults) shared with practice planning.
- **Plan a practice.** One planning call returns names, minutes, coaching points and a short "draw" description per drill; then each drill is drawn by the normal drill call, three at a time, so the coach sees progress and one failed drawing doesn't lose the plan (that drill keeps its setup in its notes). Chosen over one giant call: faster, more reliable JSON, and it reuses `aiBuildDrill()` unchanged. The result is a new plan held as a draft (Keep plan / Discard plan).
- **Photo or screenshot → drill + written description.** The image is shrunk on the device to 1568 px JPEG (the size the models read best; also converts iPhone HEIC) and sent as an image in the same request (Anthropic image block, OpenAI `image_url` data URL, Gemini `inlineData`). The prompt asks for the drawing plus notes that say what the drill does, then coaching points. Each pack adds `AI_PACK.sketch`, how coaches draw that sport. Photos are not stored.

**Practice review (2026-12-20).** After Finish 🏁 the coach rates the practice and each drill (👍/👎, too easy/too hard) and adds notes; it is stored on the plan (`plan.review`, `shared/planner/review.js`). The next practice adjusts two ways: a no-AI copy that keeps 👍 drills, swaps 👎 drills for the best-matching library drill and adds easier/harder notes, or ✨ Plan a practice with a short text summary of the last 3 reviews added to the request (one extra paragraph, so no real cost change). Chosen so it works without a key and stays on the device like every other plan field.

**Short line menu (2026-12-20, `renderCtx` / `renderPop` in `shared/planner/render.js`).** The selected-line options bar (`#ctx`) used to be one row of every line type, color, End, Moves, timing and Copy/Duplicate/Delete: about 1,550 to 1,750 px, so it scrolled about 5 screens on a 320-point iPhone and cut off Delete on a Mac. Now it shows one button per setting (`data-act=ctxPop`: Type ▾, Color ▾, Step, End ▾, ⋯ More). Each opens a popover (`#ctxPop`, appended to `<body>` so the scrolling bar doesn't clip it, `G.ctxPop` holds which one). The popover reuses the same `data-act` buttons as before (`kind`, `color`, `endMode`, `lspeed`, `delayInc`, `laneFade`…), so actions.js only gained `ctxPop` and the Esc and `change` wiring. A pick closes Type, Color and End. ⋯ More stays open until an outside tap or Esc. Sport packs and extras can add rows to ⋯ More with `G.hooks.lineCtx.push(line => html)`. The selected player/object bar works the same way (`objPopH`: Position ▾ `role`, Team ▾ `pteam`, Number ▾ `numDigit`, Color ▾ `oColor`/`tColor`, ⋯ More with the roster Name `rid`). The sport's `objCtxTopH`/`objCtxEndH` extras (football Route/Blocking, goal direction) sit in the bar on screens wider than 400 px and move into ⋯ More below that. The player's Team A/B buttons used `data-act=team`, which the 👥 Team window's `team` action silently overrode (a duplicate key in `ACT`), so tapping Team B opened the Team window. They now use `pteam`.

**🟣 AI with your Claude app, no key (2026-12-20, `shared/planner/ai.js`, Pro level).** Kurt asked whether the planners could use the Claude app he already pays for. A Claude subscription can't be called from a web page (no API, URL scheme or browser bridge), so this mode moves the request by hand: a fourth "AI service", `provider:'app'`, makes `aiCall()` show a sheet (`#aiRelay`) with the exact prompt the API would get (system prompt and request in one message), 📋 Copy request and Open Claude ↗ (claude.ai/new, which opens the app on iPhone and iPad), then 📋 Paste answer (`clipboard.readText`, with a paste box as the fallback). The pasted text resolves the same promise an API reply would, so aiParse/aiBuildDrill and every tool (describe, change, easier/harder, photo, plan, season, review-aware plans) work unchanged. Calls that fan out are folded into one answer: ✨ Plan a practice asks for each drill drawn inside the plan JSON (`aiAppPlanHead/Tail`), and season drawing asks for up to 6 drills per answer (`aiAppMany`). There are no give-up timers in this mode (`aiTimer`), Cancel or Esc stops it like Stop. It is a 🟣 Pro feature (`level.js` feature `aiapp`; `aiKey()` returns '' below Pro, so the key setup shows instead). Trade-off: a few more taps per drill, but no key, no billing and no cost beyond the coach's own subscription.

**📅 Plan a season (2026-12-20, `shared/planner/season.js`).** Kurt picked it from the next-features list. Same bring-your-own key, no server.
- **One outline call for the whole season.** Practices (6 to 20) come back in one JSON answer: title, focus, and per drill a name, minutes, view and a one or two sentence "what". Seeing the whole season at once is what lets the model build skills up in order and keep every drill different; the prompt forbids repeats and the app still checks names (a repeat is copied from the first drawing instead of drawn again). The outline skips notes and full drawing text to stay around 5k output tokens, so it returns in a minute or two even for 20 practices.
- **Draw on demand.** Practice 1 is drawn right away by the normal drill call, three at a time. Each later drill waits with its setup in `d.todo` and its notes, and the coach taps ✨ Draw on that practice (or Draw all). A 20-practice season would otherwise be ~100 drawing calls up front, most for practices weeks away that may be re-planned.
- **Reuse before drawing.** The coach's library and the sport's ⭐ starter pack are listed in the prompt by name; a drill the AI picks from them (`"lib"`) is copied already drawn, at no cost.
- **Plain plans.** Each practice is a normal plan with `p.season = {id, name, i, n, focus, age, len, arc}`, so storage, sync, export, backups, Run practice and links need no change. The Plans panel groups a season under one foldable heading (render.js), and a 📅 bar steps ‹ › through it.
- **Re-plan the rest** keeps every practice up to the last one run or reviewed and re-plans the rest in place (same plan ids and dates), sending what was done, the drills used so far, and practice reviews. Reviews come from the practice review module through `G.review` when it is loaded, or straight from `plan.review` otherwise, so the two features ship in either order.

**Trade-offs we accepted.**
- **The key lives in the browser** (localStorage `<sport>Planner.ai.v1`). It is never exported, synced, shared in drill links or sent anywhere except the chosen AI company. Anyone with access to that device's app could use it, so the guide tells coaches to set a spend limit. There is no way to hide a key in a static web app without a server.
- **Each device needs the key pasted once** (iOS Home Screen apps keep separate storage from Safari).
- **Model names drift.** Defaults are set in `AI_PROVIDERS` in `ai.js` (Claude Opus 5.5, GPT-6.1 Terra, Gemini 3.6 Flash as of 2026-12-18); coaches can pick another listed model or type any model id, so a renamed model never strands them. Update the defaults when a company retires one.
- **Quality varies by model.** Drafts are a head start; the coach can Change, Try again, or edit by hand.
- **Needs internet** (everything else in the planners works offline).
- **Privacy:** the description and drill go to the AI company the coach picked under that company's terms; roster names are never sent. Gemini's free tier may be used by Google to improve its products, which the in-app guide says.

---

**Stations and the practice PDF (planners).** Station layout lives in the core (`stnLayout`, `stnMarkup` in `shared/planner/draw.js`): each pack only gives its full-surface split (`STN_REGIONS`), and on a half or end view the core splits what is on screen. The rotation rule is simple and printed everywhere the same way: group *g* is at station *(g + rotation) mod stations*. **📄 Practice as PDF** (`planPDFCanvases` in `video.js`) draws the plan onto 1700×2200 canvases (US Letter at 200 dpi) and `pdfFromCanvases` in `files.js` writes the PDF by hand (one JPEG per page, no library), so it works offline and on iPhone without the print dialog.

## 9. Making changes

1. Work in the clone at `~/Developer/centerlinesports/platform`. Start from `main`: `git switch main && git pull`, then `git switch -c hockey/short-description`.
2. Preview with `python3 -m http.server 8000` and open `http://localhost:8000`.
3. Commit, push the branch, and merge it with a pull request. Never push to `main` directly. Merging publishes in about 1–2 minutes.
4. For the planners, edit the sport's `src/` or the shared core in `shared/planner/`, run `node hockey/build.mjs`, `node soccer/build.mjs`, `node football/build.mjs`, `node basketball/build.mjs`, `node lacrosse/build.mjs`, `node volleyball/build.mjs` and `node baseball/build.mjs`, and commit the source and the built HTML. A core change reaches every planner.
   For Golf Stats, edit `golf/index.html`, `golf/golf.js` and `golf/courselist.js` directly; after changing `golf/HOW-TO-USE.md` or anything in `shared/`, run `node golf/build.mjs`.
5. For Zamboni Race, edit `src/` and `public/`, run `npm run build:web app` in `zamboni-race/`, and commit `app/` too. Bump the version and add a What's new entry as its README describes.

**Adding a coming-soon sport as a live app:** add its folder (for example `/field-hockey/` or `/rugby/`; softball is already inside Baseball) with a sport pack copied from one of the planners (Basketball, Lacrosse, Volleyball and Baseball, December 2026, are the most recent examples to follow; Lacrosse and Volleyball show a sport with two sets of court or field markings, Baseball one with several field sizes) (see `shared/README.md`), then in `index.html` replace its `soon-card` with a full `sport` card linking to it, and add a screenshot under "See the apps".

**Releases:** tag each app separately, for example `hockey-v1.2.0`. Zamboni Race also carries its version in `zamboni-race/src/version.js` and `package.json`.

---

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "This Connection Is Not Private" on some devices, while the Mac works | A stray GoDaddy A record or Forwarding sends some lookups to GoDaddy; no valid certificate | Keep only the four GitHub A records, turn off Forwarding, then fix HTTPS below |
| Settings → Pages: "certificate has not yet been issued" | GitHub's DNS check failed | Fix DNS, wait 10–15 min, clear the custom domain and Save, re-enter `centerlinesports.app` and Save, wait for the green check, then tick **Enforce HTTPS** |
| Email to `hello@` doesn't arrive | MX/SPF records wrong, an old MX record remains, or Gmail's self-send quirk | ImprovMX → **Check again**; test from a different account; check Spam |
| Contact form says "Couldn't send just now" | Web3Forms is down, the monthly limit was reached, or the access key changed | Try again later; check the Web3Forms dashboard and the Gmail inbox it delivers to (and Spam) |
| A change isn't showing | Publish still running or stalled, or the browser cache | Check the repo's Actions tab (the retry workflow re-runs a stalled publish); hard-refresh |
| A Home Screen icon opens partway down the page | The icon saved an address with `#section`, or iOS resumed the last scroll position | Delete the icon, open the page at the top in Safari, then Add to Home Screen again |
| New icon or link preview not showing | Browsers and messaging apps cache them | Usually clears within a day |

---

## 11. Planned / optional

- **Launch posts on the blog** for the newer planners (football, basketball, lacrosse, volleyball, baseball); the blog so far has hockey, soccer and golf posts.
- **🌐 Drill exchange for the other planners:** lacrosse and baseball need only the `exchange.js` import (their list files and Worker entry exist); soccer and football also need a list file and a Worker `SPORTS` entry (the Worker already lists them).
- **A "Latest from the blog" strip** on the homepage showing the newest 2–3 posts.

---

## 12. AI costs and future pricing (to revisit)

Notes from a December 2026 discussion, kept here to come back to before any paid plan. The numbers are rough estimates, not current price quotes; check the AI companies' price pages before deciding anything.

**Today the apps cost Center Line Sports nothing to run, however many coaches use them:**
- **Hosting** is GitHub Pages (free).
- **AI** is bring-your-own-key (section 8): each coach pays their own AI company directly.
- **Sync** goes to the coach's own private GitHub Gist, so there is no server or database of ours.

Giving the apps away free does not lose money as long as that stays true. Money is only lost if we pay for AI ourselves and give it away.

**What competitors do.** Planners that include AI typically charge about $76–80 a year and pay for the AI out of that subscription.

**Cost per use.** One AI drill or practice plan is a few thousand tokens, roughly a cent to a few cents depending on the model. A photo costs a bit more. A typical coach making a few plans a week would cost a few dollars a year.

**The risk is heavy use.** A heavy user could run up more AI cost than a $76–80 subscription brings in. The bigger danger is abuse: scripts, shared logins, or someone using it as a free chatbot. That's why apps with included AI almost always cap it.

**If we ever include AI (a paid "Pro" tier), it would need:**
- A **small server** that holds our AI key (a key can't be hidden in a static web app).
- **Per-user limits**, such as a monthly number of AI requests and a cap on photo uploads.
- A **cheap default model**, with bigger models only where they matter.
- Bring-your-own-key kept as the option for the free tier, so free users still cost nothing.

**How a usage cap would work (Pro tier with included AI).** Example numbers to tune later, not decisions:
- **Monthly AI allowance per user**, such as 100 AI requests a month (drill, plan, change, easier/harder). The app shows "42 of 100 left this month"; when it hits zero, AI pauses until the next month, or the coach can switch to their own key.
- **A smaller, separate photo allowance**, such as 20 photo-to-drill requests a month, because photos cost the most.
- **A per-request size limit**: cap the answer length and shrink photos on the device first (the apps already shrink to 1568 px).
- **A daily and per-minute rate limit**, such as 20 requests a day and a few a minute, so a script or a shared login can't burn a month's budget in an hour.
- **One account per coach**: sign-in required for included AI, with signs of shared logins (many devices or places at once) flagged.
- **A hard monthly spending limit set at the AI company** on our key, so the total bill can never pass a set amount even if something goes wrong.
- **A cheap default model**, with a bigger model only for the hard jobs (photo reading, whole practice plans).
- **The server keeps the count**, not the browser, since a count in the browser can be reset by clearing site data.

With caps like these, the worst case per user is known in advance: the allowance times the cost per request stays well under the subscription price.

Today, with bring-your-own-key, the cap is the coach's own: the in-app guide tells coaches to set a spend limit at their AI company and to buy a small prepaid balance.

## 13. Center Line vs competitors, all sports (December 2026)

A one-page view of what Center Line Sports has next to the best-known coaching apps for each of its seven planners. Sections 14 (football) and 15 (hockey) go deeper for those two sports. Prices are from each maker's site or App Store listing in December 2026 and will change; nothing was installed or signed up for, so features behind a login are as the makers describe them.

**Where Center Line stands.** No other app found covers seven sports in one place with AI that draws a new animated drill from a sentence or a whiteboard photo, a playbook, timed practice plans, run-from-the-bench mode and a parent link, all free, offline and with no account. Rivals are usually one sport, a paid subscription, and either a drawing board (TacticalPad, FastDraw, Rotaboard) or a drill library and planner (Sportplan, USA Lacrosse, Practice Planner Baseball), not both. The gaps are the same everywhere: smaller drill libraries, the bring-your-own AI key, and no App Store listing.

<img src="docs/competitors/all-sports-feature-matrix.png" width="800" alt="Feature grid: Center Line against 10 coaching apps across seven sports. Bright green is yes, dark green is partly, near-black is no or not mentioned.">

*Feature grid (December 2026). Bright green: yes. Dark green: partly, only some sports, limited or unclear. Near-black: no, or not mentioned. Center Line is the outlined first column. Its "partly" cells: 3D is hockey only, the drill exchange is hockey, basketball and volleyball, and the drill library is a starter pack per sport.*

**What Center Line has, sport by sport.** Every planner runs on the same shared core, so a feature added there reaches every sport.

| Feature | Hockey | Soccer | Football | Basketball | Lacrosse | Volleyball | Baseball |
|---|---|---|---|---|---|---|---|
| Animated drills, captions, video (MP4) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| ✨ AI: describe a drill, plan a practice, photo to drill (coach's own key) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Playbook of set plays (flip, wristbands, call sheet) | Yes | Yes (11 v 11, 9 v 9, 7 v 7) | Yes (first tab) | Yes | Yes | Yes (5-1 rotations) | Yes |
| 🧊 3D view | Yes | No | No | No | No | No | No |
| 🌐 Drill exchange | Yes | No | No | Yes | No | Yes | No |
| Starter drills and practices by age | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Run practice, 🏟 bench mode, stations | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| 👥 Team roster and lines, 👪 parent and player link | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Plan and drill share links, Practice as PDF, print | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| 🟢 Rookie / 🔵 Coach / 🟣 Pro levels, 🎓 guided tour | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Sync (private Gist), weekly and automatic backups, export/import | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| 💬 Ask a question (offline help chat, optional ✨ AI answers) | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Works offline, no account, Mac, iPad, iPhone and Android | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

**The apps in the grid.**

| App | Sport | Price (Dec 2026) | Platforms | What it is | AI | Animation | Account |
|---|---|---|---|---|---|---|---|
| **Center Line Sports** | 7 planners | Free (coach's own AI key) | Web: Mac, iPad, iPhone, Android | Practice plans, playbook, run and bench mode, parent link | Draws drills and practices, photo to drill | 2D, plus 3D in hockey | None |
| TacticalPad | Soccer, lacrosse, rugby and more (separate apps per sport) | Free; $24.99/yr subscription | iPhone, iPad | 2D/3D tactics board, sessions, playbooks | None | 2D and 3D, video export | No separate account |
| Sportplan | Many sports | Free sign-up; about £45/yr (soccer) | Web, iPhone, iPad | 500+ drill library, session plans | None | Separate animator tool | Yes |
| Hudl FastDraw | Basketball | Paid (price not shown) | Desktop, mobile viewer | Play diagramming for coaches | None (AI is in FastScout) | Yes | Yes (Hudl) |
| DrillFlow | Hockey | Free (5 drills); CA$90/yr | Web | 300+ animated drills, plan auto-builder, family link | "Auto-generate" by age | 2D | Only to save |
| Endzone Engine | Football | $109.99/yr Pro | iPhone, iPad | Plays plus practice schedules | Text to play, image or PDF import | Yes | Yes |
| Football Play Card | Football | $36 to $948/yr | Web, iPhone, iPad | Playbook, game plans, practice scripts, player quizzes | Quizzes only | Yes | Yes |
| Touchline Studio | Soccer | Free | iPhone, iPad, Mac | Sessions, drill library, team assistant | AI drills, sessions, reports | Simple animated board | Not stated |
| USA Lacrosse Mobile Coach | Lacrosse | Needs USA Lacrosse membership | iPhone, Android (whiteboard iPad only) | 500+ drills with video, practice plans | None | No | Membership login |
| Rotaboard | Volleyball | Free; $9.99 once for Pro | iPhone, iPad, Mac | Rotation lineups (5-1, 6-2, 4-2) | None | No | Not stated |
| Practice Planner – Baseball | Baseball | $9.99 | iPhone, Mac, Apple Watch | 100+ drills, practice blocks, timer, team messages | None | No | Not stated |

**Where Center Line is still behind, across sports.**
- **Library depth:** a starter pack per sport plus the drill exchange, against 300 to 500+ drills in DrillFlow, Sportplan and USA Lacrosse.
- **3D** is hockey only; TacticalPad has 3D for soccer and lacrosse.
- **Drill exchange** is live for hockey, basketball and volleyball only (lacrosse and baseball lists exist and wait on the Worker redeploy).
- **Bring-your-own AI key** is a hurdle next to apps with AI included (see section 12).
- **Not in the App Store**, where nine of the ten rivals are found.

Also looked at, not charted: Lacrosse ClipPad ($1.99 iPad whiteboard and practice plans), SoloCoach Volleyball ($9.99/mo practice timeline), easy2coach (soccer drills) and the TacticalPad Basketball app.

## 14. Football competitors (December 2026)

A summary of the football comparison chart (December 2026, updated after the Football Playbook shipped in PR 84). Prices are from each maker's site or App Store listing in December 2026 and will change; nothing was installed or signed up for, so features behind a login are as the makers describe them.

**Where Center Line stands.** Football apps mostly draw plays for game day (playbooks, wristbands, call sheets). Practice planners mostly write text or list drills. Center Line is the only one found that does all of this, free, offline and with no account: a playbook with formations, one-tap Flip, wristband cards and call sheets; timed practice plans with plays linked into team periods; a sideline run mode; AI that draws a drill or a whole practice, or reads a whiteboard photo; animation with TV-style camera angles; and field styles with a midfield logo.

<img src="docs/competitors/football-feature-matrix.png" width="800" alt="Feature grid: Center Line against 12 football apps. Bright green is yes, dark green is partly, near-black is no or not mentioned.">

*Feature grid (December 2026). Bright green: yes. Dark green: partly, limited or unclear. Near-black: no, or not mentioned. Center Line is the outlined first column.*

| App | Price (Dec 2026) | Platforms | What it is | AI | Animation | Wristbands | Account |
|---|---|---|---|---|---|---|---|
| **Center Line Football Playbook** | Free (coach's own AI key) | Web: Mac, iPad, iPhone, Android | Playbook and practice plans, run mode | Draws drills and practices, photo to drill | Yes, TV camera angles | Yes, plus call sheets | None |
| Endzone Engine | $109.99/yr Pro, $174.99/yr Elite | iPhone, iPad | Plays plus practice schedules | Text to play, image or PDF import | Yes | No | Yes |
| RC Football | Free tier (10 AI actions/mo); $49 or $99/yr | Web | Plays, drill library, practice planner | Text to play, photo of a paper play | Not mentioned | Yes (top plan) | To save |
| Wylie's Play Maker | Free | Web | Plays only | Text to play (Claude) | No | Yes | None |
| Playwrist | $6.99 to $19.99/mo | Web | Flag football plays only | Text to play, critique, game-day calls | Yes | Yes | Yes |
| Football Play Card | $36 to $948/yr; teams $192 to $768/yr | Web, iPhone, iPad | Playbook, game plans, practice scripts | Player quizzes only | Yes | Yes | Yes |
| Pocket Coach Board | $17.99/yr | iPhone, iPad | Plays, practice scripts, drill cards | AI chat, drill generation | Yes | No | Sign in with Apple |
| Tackle Football Playmaker X | $10.99 to $15.99/mo | iPhone, iPad | Plays only | No | Yes | Yes | Yes |
| FirstDown PlayBook | Not shown (trial) | Web, phone, tablet | 35,000+ plays, practice scripts, scouting | Play search | No | Yes | Yes |
| Football Blueprint | $19.99 once | iPhone, iPad, Mac | Drills on video, 94+ plays, practice plans | No | No | No | Not stated |
| Coach Planner: USA Football | Free | iPhone, iPad | Expert drills, practice plans, team chat | No | No | No | Likely |
| SnapCount AI | Free (3 plans/mo); $10/mo | Web | Text practice plans and game plans | Writes plans | No field | No | Yes |

**Closest rivals.** Endzone Engine is closest on features (AI plays, photo import, animation, offline, practice schedules) but costs $110 a year with an account. Wylie's Play Maker is closest in spirit (free, browser-only, no account, AI on Claude) but has no animation or practice plans. Football Play Card is the best-known name (USA Football partner) and has the deepest formation set.

**Where Center Line is still behind.**
- **Library depth:** 8 formation presets plus your own, against Football Play Card's 36 formations with auto-aligned defenses and FirstDown's 35,000+ plays.
- **Player accounts and quizzes** (Football Play Card); Center Line shares by drill link, video or print.
- **Flag football** (5v5 to 9v9): Playwrist, RC Football and Wylie's support it. Center Line now has a real flag field (70 × 30 yards with no-run zones), 5v5 and 7v7 formations, plays and playbooks, plus 8-man and college/NFL hash marks, but no 6v6, 8v8 or 9v9 formations yet.
- **Bring-your-own key** is a hurdle next to RC Football's free AI actions (see section 12).
- **Not in the App Store**, where eight of these are found.

**Ideas from the comparison.** More formations and defensive fronts (Wing-T, Pro, Twins, 3-4, 4-2-5); a flag football field option (done December 2026: Settings → Look → Field size); a whole-plan share link that plays every drill in a browser.

Also looked at, not charted: TacticalPad (multi-sport 3D whiteboard, no American football; a rival for soccer), PlaySheet (a simple play-picture viewer), GoRout (wrist devices for play calls) and Pro Quick Draw (college and high school standard).

## 15. Hockey competitors (December 2026)

A summary of the hockey comparison chart (December 2026, updated for the hockey features in PRs 75 to 87: Playbook, plan share links, age-group presets, starter drill pack, station rotations, Practice as PDF, team roster and lines, parent and player link, drill exchange, 3D). Prices are from each maker's site or App Store listing in December 2026 and will change; nothing was installed or signed up for, so features behind a login are as the makers describe them.

**Where Center Line stands.** Six hockey planners now advertise AI or auto-built practices, and their AI picks drills from a library and sets the timing. Center Line is the only one found whose AI draws a new animated drill from a sentence or a whiteboard photo, and it adds a 3D view, a set-play playbook, station rotations and a parent link, free, offline and with no account. Its gaps are a smaller drill library, no game stats, the bring-your-own AI key and no App Store listing.

<img src="docs/competitors/hockey-feature-matrix.png" width="612" alt="Feature grid: Center Line against 7 hockey apps. Bright green is yes, dark green is partly, near-black is no or not mentioned.">

*Feature grid (December 2026). Bright green: yes. Dark green: partly, limited or unclear. Near-black: no, or not mentioned. Center Line is the outlined first column.*

| App | Price (Dec 2026) | Platforms | What it is | AI | Animation | Team and parents | Account |
|---|---|---|---|---|---|---|---|
| **Center Line Hockey Planner** | Free (coach's own AI key) | Web: Mac, iPad, iPhone, Android | Practice plans, playbook, stations, run mode, drill exchange | Draws drills and practices (age presets), photo to drill | 2D plus 3D view | Roster and lines, parent and player link | None |
| HockeyShare | Free tier (no AI); $75.99/yr Premium; $20 to $60 per coach per year for associations | Web | Big drill site, practice plans, ice scheduler | Plan from your own drills, 10 a month (beta) | 2D | Teams, admin dashboard | Yes |
| Rinkflow | Free (3 AI plans); CA$79.99/yr Pro | iPhone, iPad, Android | AI practice plans | Plan in under 60 s, refine by typing, season memory | Diagrams, no animation mentioned | Association seats and admin | Likely |
| DrillFlow | Free (5 saved drills); CA$90/yr Coach; CA$490/yr Association | Web (apps coming) | 300+ animated drills, plan auto-builder | "Auto-generate" by age, ice and attendance (not called AI) | 2D | Calendars, attendance, lineups, family team link | Only to save |
| HockeyPilot | Free; Pro coming | Web on iPad, phone, laptop | Game tracking and recaps, practice planning | AI plans from games, coming | Not mentioned | Roster, staff, parent recaps | Yes |
| Coach2Coach | $4.99/mo or $59.99/yr | iPhone, iPad, Mac | Practice planner | Plan from its drill library | Not mentioned | Share with assistants and players | Likely |
| Puck It Coaching | Free tier; $15/mo Coach; $39/mo Team Bundle | Web | Coach and hockey-family app | AI chat, beta plan builder | Not mentioned | Lineups, tournament hub, team chat, Family Mode | Yes |
| Hockey Coach Vision | Free player app; $129/yr Coach | iPad | 2D/3D drill animator, 550+ drills, drill store | None | 2D and 3D | Roster and lineup, calendar | Yes |

**Closest rivals.** DrillFlow is closest in look and scope (animated drills, auto-built plans, share links, team and family pages) and leads on library size and team life. Rinkflow is the most direct AI rival, with native apps and AI included in the subscription. Hockey Coach Vision is the only other 3D drill app, iPad only and $129 a year, with no AI.

**Where Center Line is still behind.**
- **Library depth:** a 21-drill starter pack plus the drill exchange, against DrillFlow's 300+ and Coach Vision's 550+.
- **Game stats into practice:** HockeyPilot plans from tracked games and Rinkflow remembers the season; Center Line plans from what the coach types.
- **Team calendar and chat:** DrillFlow and Puck It merge schedules and run team chat; Center Line's parent link shows practices only.
- **Bring-your-own key** is a hurdle next to subscriptions that include the AI (see section 12).
- **Not in the App Store**, where Rinkflow, Coach2Coach and Coach Vision are found.

**Ideas from the comparison.** A "last game" box in Plan a practice (type what went wrong Saturday, get Tuesday's plan); grow the starter pack and seed the exchange; a short get-a-key guide per AI company.

Also looked at, not charted: DrillDeck (free iPad planner, no AI), SnapHockey and Hockey AI-Analyzer (AI shot analysis, not planners) and USA Hockey Mobile Coach (practice analyzer, no AI).

---


## License and copyright

The site and every app are **proprietary, all rights reserved** (see [`LICENSE`](LICENSE)). The legal owner named there is Kurt Crockett, doing business as Center Line Sports (not a registered business); the visible notices just say Center Line Sports. The repository is public only so GitHub Pages can serve it; that does not let anyone copy, re-host, modify or sell the apps. Coaches may use the apps on centerlinesports.app for their own teams, and the plans they make are theirs. Third-party code in `vendor/` and `node_modules/` folders (three.js and others) keeps its own open-source license.

Where the notice appears:

| Place | What it says |
|---|---|
| Footer of every site page (home, features, blog, about, FAQ, contact) | © year Center Line Sports. All rights reserved. |
| Each built planner (`<sport>.html`) | An HTML comment at the top and a comment at the top of the inlined script, both stamped by `shared/planner/build.mjs` (`COPYRIGHT`), plus a line under the version in Settings → Data (`shared/planner/menu.js`) |
| Golf Stats | Header comment in `golf/golf.js` and `golf/index.html`, and a line at the bottom of the ⋯ menu |
| Zamboni Race | HTML comment in each page of `zamboni-race/public/` and a line on the start screen under the version |
| `apps/index.html`, `404.html` | HTML comment at the top |

Terms, Privacy and License pages: see section 7. They're linked from every site footer, and Terms · Privacy sit next to the © line in planner Settings → Data, the Golf ⋯ menu and the Zamboni Race start screen.

To change the year or wording, edit `COPYRIGHT` in `shared/planner/build.mjs` and rebuild the planners, then search the repo for "All rights reserved" for the other spots. Copying can't be stopped technically (anything a browser runs can be saved); the license is what gives legal footing to ask a copy to be taken down (for example with a DMCA notice to its host).

## Exit plan

What to do if Kurt ever stops supporting the site. Coaches' plans live on their own devices (and in their own exports and GitHub Gists), so none of these options deletes anyone's work. The [Terms](https://centerlinesports.app/terms/) promise a notice a few weeks before any shutdown, so give one for options 2 and 3.

### What runs where

| Piece | Where | What stopping it means |
|---|---|---|
| Website and every app | GitHub Pages from this repo (`main`) | Site goes offline; Home Screen apps keep opening from their offline cache for a while |
| Backup copy | `centerlinesportsapp/platform` (Pages), fed by `copy-to-second-repo.yml` | Disable that workflow, then archive or delete the repo |
| Domain `centerlinesports.app` | GoDaddy (annual renewal, the only real cost) | If it lapses, **anyone can buy it** and serve their own pages at the old links |
| Email `hello@` | ImprovMX free plan (MX records at GoDaddy) | Mail to `hello@` bounces |
| Contact form | Web3Forms free plan | Form stops sending |
| Drill exchange relay | Cloudflare Worker `drill-exchange` (free), with a `GITHUB_TOKEN` secret | Sharing and reporting stop; the shared list in `exchange/*.json` stays readable |
| Zamboni Race matching | PeerJS public cloud (not ours) | Nothing to do |
| AI, Gist sync | The coach's own accounts | Nothing to do |
| Golf course list admin | Kurt's GitHub token in his browser | Revoke the token |

### Option 1: Freeze it (cheapest, recommended)

Stop adding features but leave everything running. Cost stays at the domain renewal.

1. **Say so.** Add a line to the homepage hero and a What's new entry in each app: "No longer updated, still free to use. Export your plans now and then."
2. **Turn off the drill exchange** (the one part that needs moderating): set `"api": ""` in every `exchange/<sport>.json`. The apps then answer Share and Report with "not switched on yet", while already-shared drills stay browsable and copyable. Then delete the Worker in Cloudflare (Workers & Pages → `drill-exchange` → Settings → Delete) and revoke its `GITHUB_TOKEN` in GitHub → Settings → Developer settings → Fine-grained tokens.
3. **Lock the domain in:** GoDaddy → the domain → turn on **Auto-renew** with a card that won't expire, or prepay several years.
4. **Keep GitHub tidy:** leave Pages on; optionally disable the test workflows (Actions → each workflow → Disable). Nothing needs patching to keep static pages working.

### Option 2: Hand it off or sell it

1. Agree the terms in writing, including a **license or copyright assignment** (the LICENSE reserves all rights to Kurt Crockett, doing business as Center Line Sports, so a written grant is what gives the new owner rights).
2. **GitHub:** add the new owner as an owner of the `centerlinesports` organization (or transfer `platform` to their org: Settings → Danger zone → Transfer). Pages, the custom domain and history move with it. Do the same for `centerlinesportsapp`.
3. **Domain:** GoDaddy → the domain → Transfer to another GoDaddy account (or unlock it and send the auth code for a transfer out). Keep the DNS records in section 2 unchanged so nothing breaks.
4. **Services:** hand over or re-create the Cloudflare Worker (new owner's account, new `GITHUB_TOKEN`, then update `"api"` in `exchange/*.json`), ImprovMX and Web3Forms (new key in `contact/index.html`). Revoke Kurt's own tokens afterward.
5. **Update the owner name** in `LICENSE`, `license/index.html`, the Terms and Privacy pages, the `COPYRIGHT` constant in `shared/planner/build.mjs` (then rebuild the planners), and the About page.

### Option 3: Shut it down

1. **At least 30 days ahead:** post the notice on the homepage and in every app (What's new entry plus a homepage banner): the date, and "Export your plans now; your plans on this device are not deleted."
2. **On the date:** turn off the drill exchange as in option 1, step 2, and revoke every token (Worker, golf admin, any sync tokens of Kurt's own).
3. **Leave a final page up for a few months:** replace `index.html` (and `404.html`) with a short goodbye that explains how to open an exported file elsewhere, keep Pages on, and leave the app files in place so Home Screen installs and offline caches keep working as long as browsers keep them.
4. **Then wind down:** turn off Pages (Settings → Pages → Unpublish), disable `copy-to-second-repo.yml`, archive both repos (Settings → Archive), cancel ImprovMX and Web3Forms, and delete the Worker.
5. **The domain:** either keep renewing it and point it at the goodbye page (cheap, and stops anyone squatting on the old links), or let it lapse knowing someone else may take it. Keeping it at least a year is safer.

### A one-time "end of life" build (optional)

If a lot of coaches use the apps, a small release can make option 1 or 3 smoother: a banner flag in `shared/planner/` (and Golf, Zamboni Race) that shows the notice and an **Export now** button on launch, the exchange hidden when `"api"` is empty, and the service workers left in place so the apps keep working offline.

## Costs

| Item | Cost |
|---|---|
| `centerlinesports.app` domain | GoDaddy annual renewal |
| GitHub Pages hosting and HTTPS | Free |
| ImprovMX forwarding | Free plan |
| Web3Forms contact form | Free plan (250 submissions per month) |
| Drill exchange relay (Cloudflare Worker) | Free plan (100,000 requests a day) |
| PeerJS matchmaking (Zamboni Race) | Free public service |
| AI drill tools | Free to us: each coach uses their own AI key (see section 12 for future pricing ideas) |
