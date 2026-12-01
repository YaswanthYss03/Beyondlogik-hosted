# Insights, Sirpi contest + admin panel: setup

The website now runs as a Node server (not static files): Insights and the Sirpi contest live in MongoDB Atlas and are
managed in the admin panel at **/admin**. One Google sign-in (Firebase) is used everywhere: comments, reactions,
posting and voting in the contest, and the admin. You need three free accounts, then a deploy on Render.

## 1. MongoDB Atlas (the database)
1. cloud.mongodb.com → create a project → **Create cluster** → *M0 (free)*, provider AWS, region **Mumbai (ap-south-1)**.
2. **Database Access** → add a database user (password auth). Use a long generated password.
3. **Network Access** → add `0.0.0.0/0` (Render does not have fixed outgoing addresses on the starter plan; the strong
   password protects the cluster).
4. **Connect → Drivers** → copy the connection string, put your password in it → this is `MONGODB_URI`.

## 2. Firebase (Google sign-in for readers and admins)
Use the same Firebase project as the Sirpi contest, or a new one.
1. console.firebase.google.com → your project → **Authentication → Get started → Sign-in method → Google → Enable**.
2. **Authentication → Settings → Authorized domains** → add `beyondlogik.com` and `www.beyondlogik.com`
   (`localhost` is there already).
3. **Project settings → Your apps → Add app → Web** (no hosting). Copy `apiKey`, `authDomain`, `projectId`, `appId`
   into the four `NEXT_PUBLIC_FIREBASE_*` settings. These are public by design; access is controlled by the
   authorized domains and by our server.

## 3. Cloudinary (images)
cloudinary.com → sign up (free) → **Dashboard** shows *Cloud name*, *API Key*, *API Secret* →
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Images go to the `beyondlogik/insights` folder
and are served resized and compressed for each screen automatically.

## 4. Deploy on Render
1. Push this repository to GitHub.
2. Render → **New → Blueprint** → the repository. `render.yaml` creates **beyondlogik-site** (the website).
   If an older **sirpi-api** service exists from before, delete it: the contest is now part of the website.
3. In **beyondlogik-site → Environment**, fill in the settings marked *sync: false* (list and examples: `.env.example`).
   `ADMIN_EMAILS` = the Google accounts that may use /admin, e.g. `info@beyondlogik.com,you@gmail.com`.
4. **Settings → Custom domains** → add `www.beyondlogik.com` and `beyondlogik.com`; set the DNS records Render shows at
   your domain provider (this replaces the current static hosting).
5. Open **https://www.beyondlogik.com/admin**, sign in with Google, then **Insights → Import existing insights** to copy
   the 28 current insights into the database (or run `npm run insights:seed` with `MONGODB_URI` set).

## Using the admin
- **/admin** dashboard · **/admin/insights** all insights · **New insight** · **Comments** · **Settings**.
- The star in the list (or *Highlight on /insights* in the editor) chooses the big blue card on /insights.
- A publish date in the future schedules an insight. *Preview* shows drafts as they will look.
- **Sirpi contest** in the admin:
  - **/admin/sirpi** dashboard: participants (new and returning), problems, votes and page visitors for 7 / 30 / 90 days,
    12 months or all time against the period before; daily or weekly activity; engagement (active today / this week /
    this month, stickiness, people who come back); visit-to-post funnel; places; weekday × hour heatmap; monthly
    cohorts; top posters and voters; month by month; winners. Every chart has a Table view.
  - **/admin/sirpi/problems**: problems per month; *Details* shows everyone who voted; hide, delete, mark the winner.
  - **/admin/sirpi/users**: every participant with their totals (search, filters, sorting, CSV export); a row opens
    their page: problems with rank, upvotes received, votes cast, prizes won (goody / cash), month by month, history.
  - **/admin/sirpi/prize**: cash or goody, with a live preview of the Sirpi page right under the form (desktop or
    phone) that shows unsaved changes; the rules: problems (20) and votes (5) per person a month, and the extra votes
    for sharing (1).
  - **/admin/sirpi/solutions**: solutions people built for problems. Stage the good ones (they appear on the contest
    page and the problem's page with the builder's credit), decline or delete the rest, email the builder.
  - The calendar (IST): posting closes at **12:00 noon on the last day** of the month; voting runs until midnight, when
    the problem with the most votes becomes the winner by itself (from December 2026; `SIRPI_AUTO_WINNERS_FROM=YYYY-MM`
    changes the first month). In Problems you can change or clear the winner, and *Email the winner* opens a ready email.
  - Votes: 5 a month per person, each on a different problem; a vote taken back can go elsewhere. Sharing: each person
    gets a personal link; once a friend opens it they get 1 extra vote that month (their own visits don't count).
  - The contest terms are at **/studio/terms** (linked from the contest); they show the limits set here.
  - Marking a winner records the prize as it is at that moment, so a person's goody and cash wins stay correct after
    the prize changes. Page visitors are counted without cookies (a daily hash of address and browser, kept 400 days).
- Public: **/studio/problems** lists every problem by month (search, Most votes / Newest, voting), and each problem has
  its own page (**/studio/problems/&lt;id&gt;**) to share. People can make an **avatar** (offered before their first
  post, changeable from the account line on /studio and on Insights comments); it replaces their Google photo
  everywhere they appear.
- Give someone access to Insights only: add `{ email: "name@gmail.com", modules: ["insights"] }` to the `admin_users`
  collection in Atlas. Future admin modules (/admin/<module>) plug into the same sign-in and access list.

## Local development
`cp .env.example .env.local`, fill in the values, `npm run dev` → http://localhost:3100. Without `MONGODB_URI` the site
shows the Markdown files in `content/insights` (read-only, no comments or admin saving).
