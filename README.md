# Maya Content Hub

**Content strategy playbook:** [docs/CONTENT-STRATEGY.md](docs/CONTENT-STRATEGY.md) — start here if you are editing, scripting, or planning After-Hours AI.

Mobile-first workspace for Maya Parker's short-form pipeline: Dashboard, Board, Strategy, Outliers, Review, and Trials.

**Review API:** [docs/REVIEW-API.md](docs/REVIEW-API.md) — timeline import, video upload, comments, edit requests, and approvals.

## Local

```bash
npm install
npm run dev
```

Edits persist in a local PGlite database (`.pglite/`). The published app uses Postgres via `DATABASE_URL`.

## Seeded on first run

- A Dashboard with editable platform stats, the Day 1 Intro video log, and four follower milestones
- An empty Board, ready for the current weekly sprint
- 31 verified outlier hooks on the Outliers radar
- A default Week 1 sprint theme and goal on the Strategy tab
- Two labeled sample Review videos, with the sample files kept out of git
