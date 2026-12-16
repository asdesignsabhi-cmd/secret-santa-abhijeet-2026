# ❄️ Find Your Snowflake: a free Secret Santa for your office

A festive, 3D Secret Santa web app any team can run for free. People sign in, join the list, write a wish, and on draw day they each "catch a snowflake" that reveals who they're buying for. Nobody, including the organiser, sees the pairings unless they choose to reveal them.

<p align="center"><img src="docs/assets/demo.gif" alt="Entering the village, shaking the snow globe and revealing your snowflake" width="600"></p>

<p align="center"><a href="https://asdesignsabhi-cmd.github.io/secret-santa-abhijeet-2026/"><strong>See the project page →</strong></a></p>

| The village | The reveal | Organiser setup |
| --- | --- | --- |
| <img src="docs/assets/village.jpg" alt="The 3D Christmas village" width="260"> | <img src="docs/assets/reveal.jpg" alt="Your snowflake reveal card" width="260"> | <img src="docs/assets/setup-wizard.jpg" alt="Organiser setup wizard" width="260"> |

- 🎄 An animated 3D Christmas village (React Three Fiber) with music, a post office and a gift workshop
- 🔐 Sign in with **Microsoft**, **Google**, **GitHub**, or a **join code / personal invite link** (no account needed)
- 🏢 Optionally restricted to your company's email domains
- 🧑‍🎄 An **Organiser page** to upload a CSV/Excel list (or paste one from a spreadsheet or an email's To line), hand out invite links, open the draw and handle late joiners
- 🎲 A fair draw: one single gift loop, so nobody draws themselves and everybody gives exactly one gift
- 💞 **Keep apart** rules, so couples or housemates never draw each other
- 💸 Runs on the **free tier** of Azure Static Web Apps + Azure Table Storage (pennies a year)

**Run it for your office:** follow the [10-minute deploy guide](#deploy-to-azure-free-tier). It runs in your browser, with nothing to install.

---

## Try it locally (2 minutes)

You need Node.js 22.18 or newer (the scripts are plain TypeScript run by Node).

```bash
npm install
npm run dev
```

Open http://localhost:5173. The local server uses an in-memory database with a few sample people (`demo/sample-people.csv`) and a fake sign-in page, so you can try every role:

| Sign in as | What you'll see |
| --- | --- |
| `organiser@example.com` | Everything, plus the **Organiser** page |
| any other `@example.com` person | A normal participant |
| the **join code** form | Self-registration without an account (generate a code on the Organiser page first) |

Useful switches:
- `DEV_EMPTY=1 npm run dev` starts like a brand-new deployment, with nobody on the list and setup not done. Sign in as the organiser to walk through the setup wizard.
- `DEV_DRAW_OPEN=1 npm run dev` opens the draw straight away.
- `DEV_EMAIL=jane.doe@example.com npm run dev` skips sign-in.

## Make it yours

**The easy way:** deploy, then sign in as an organiser. On a fresh site you land on a 3-step **setup wizard**:
1. **Your event:** company name, event name, draw dates, time zone, currency and budget, gift-exchange date, venue, dress code, and offices.
2. **Add people:** upload a CSV/Excel sheet, paste a list, or type names in. Optionally, pick pairs to **keep apart**.
3. **Invite & open:** copy the site link, create a join code, and open the draw when you're ready.

Everything from step 1 can be changed later under **Your event → Edit details** on the Organiser page.

### `santa.config.json`

The same event details can be set in this file, which acts as the defaults. Anything saved in the wizard overrides it. Sign-in options, allowed email domains, organisers and the Azure settings can **only** be set here, so they can't be changed from the website. Edit it and redeploy.

```jsonc
{
  "event": {
    "name": "Secret Santa 2026",         // page title and headings
    "shortName": "Secret Santa",          // logo text
    "tagline": "Find Your Snowflake",
    "timeZone": "Europe/London",          // IANA zone; all dates and times below are in it
    "currency": "GBP",                    // ISO 4217
    "locale": "en-GB",                    // number/date formatting
    "budget": 25,                         // or null
    "drawOpens": "2026-12-15T14:00",      // shown to people; you still open the draw yourself
    "drawCloses": "2026-12-18",
    "exchange": { "date": "2026-12-22", "time": "16:00", "endTime": "18:00",
                  "venue": "The big meeting room", "dressCode": "Festive jumpers" },
    "schedule": [{ "time": "16:00", "title": "Gift exchange", "detail": "Bring your gift!" }],
    "locations": ["London", "Manchester", "Remote"]   // office suggestions at sign-up
  },
  "messages": [{ "from": "The organisers", "message": "Merry Christmas everyone!" }],
  "auth": {
    "providers": ["microsoft", "google", "github", "invite"],
    "allowedDomains": ["yourcompany.com"],       // [] = anyone who can sign in
    "selfRegistration": true,             // signed-in people can add themselves before the draw
    "admins": ["you@yourcompany.com"]            // organisers (emails, or "github:username")
  },
  "azure": {
    "name": "secret-santa",               // Static Web App name
    "resourceGroup": "rg-secret-santa",
    "location": "westeurope",
    "sku": "Free",
    "subscriptionId": "",                 // filled in on first deploy
    "storageAccount": "",                 // generated on first deploy
    "tenantId": ""                        // optional
  }
}
```

Leave out anything you don't know yet; it shows as "to be announced".

## Deploy to Azure (free tier)

You need a free [GitHub account](https://github.com/signup) and an Azure subscription (a [free Azure account](https://azure.microsoft.com/free) works). Hosting fits in Azure's free tier; storage costs pennies a year.

### The easy way: in your browser, nothing to install (about 10 minutes)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/asdesignsabhi-cmd/secret-santa-abhijeet-2026?quickstart=1)

1. Click **Open in GitHub Codespaces** above, then **Create codespace**. A code editor opens in your browser with everything already installed. Wait until the terminal at the bottom says it has finished installing (a minute or two).
2. In that terminal, type this and press Enter:

   ```bash
   npm run deploy:azure
   ```

3. **Answer a few questions:** the event name, your email (you'll be the organiser), your company's email domain, sign-in options and the nearest Azure region. Press Enter to accept a suggestion.
4. **Sign in to Azure** when asked: open the link shown, enter the code, and sign in with the account that has your Azure subscription.
5. After a few minutes you'll see **✓ Deployed** and your site's address. Open it, sign in with the email you gave in step 3, and the **setup wizard** walks you through dates, budget, venue and adding people.

To change something later, open the codespace again (github.com/codespaces) and run `npm run deploy:azure` again. Your people, wishes and draws are kept. Codespaces' free monthly hours easily cover this; stop the codespace when you're done.

> Want your settings saved in your own GitHub copy? Click **Use this template** (or **Fork**) at the top of the repo page first, then open the codespace from your copy (**Code → Codespaces**).

### From your own computer

1. Install [Node.js](https://nodejs.org) 22.18 or newer and the [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli).
2. Download this repo and run `npm install`.
3. Run `npm run deploy:azure`. It asks the same questions (or run `npm run setup` any time to change the answers), signs you in to Azure if needed, creates the resource group, Static Web App and storage account, deploys the site and prints its URL.

Prefer editing files? Everything the questions ask lives in `santa.config.json` (see above). Use `npm run deploy:azure -- --login` to switch Azure accounts.

## Sign-in providers

| Provider | Setup |
| --- | --- |
| **Microsoft** (work or personal accounts) | Nothing. Built into Azure Static Web Apps. Use `allowedDomains` to keep it to your company. |
| **GitHub** | Nothing. Built in. GitHub doesn't share emails, so add GitHub users through the Organiser page or invite links, and list organisers as `github:username`. |
| **Google** | Create an OAuth client (Google Cloud Console → APIs & Services → Credentials → *Web application*). Add the redirect URI `https://<your-site>/api/auth/google/callback`, then put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in a `.env` file (see `.env.example`) and redeploy. |
| **Invite** | Nothing. Gives you join codes and personal invite links on the Organiser page. |

Remove any provider you don't want from `auth.providers`; its button disappears and its sign-in route is blocked.

## Running the event (Organiser page)

Sign in with an address listed in `auth.admins` and open **Organiser** in the menu.

1. **Add people.** Upload a CSV or Excel sheet with a `Name` column (optional: `Email`, `Location`, `Wish`; **Example sheet** downloads a starter), or **Paste a list**: rows copied from Excel or Google Sheets, one `Name, email` per line, or an Outlook-style `Jane Doe <jane@yourcompany.com>; …` line. You see a preview before anything is saved. People whose sign-in email matches are recognised automatically.
   **Keep apart:** pick two names (a couple, housemates, people who already swap gifts) and neither will draw the other. If the rules leave no possible draw, the page says so. The rules are fixed once the draw opens.
2. **Invite people without a matching account.** Copy each person's **Invite link**, or **Generate** one shared **join code** for a team chat.
3. **Open the draw** on the day. The list locks so the loop can't change, and everyone can catch their snowflake.
4. **Late joiners / mistakes.** You can pause and reopen the draw, unlink a wrong sign-in, and remove people until the draw opens.
5. **Pairings stay secret.** **Reveal pairings** is behind a confirmation, for when you really need it (e.g. someone is off sick).

## Privacy

- Data (names, optional emails, wishes, draw results) lives only in **your** Azure storage account.
- No analytics or third-party trackers. Fonts are bundled and the music is generated in the browser.
- Delete the resource group when the season's over: `az group delete -n rg-secret-santa`.

## Development

```bash
npm run lint      # ESLint
npm test          # Vitest (frontend + API)
npm run build     # type-check, build the site into dist/ and the API into dist-api/
```

- `src/`: the React + Three.js front end
- `api/src/`: the API (one Azure Function plus a local dev server); `core.ts` holds the rules
- `scripts/`: build and deploy scripts

Contributions are welcome. Open an issue or a pull request.

## License

[MIT](./LICENSE). Free for any company, team or family to use.
