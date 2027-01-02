# KodeKloud Practice Intelligence

From passive learning to practical engineering confidence.

An independent concept prototype inspired by KodeKloud's learning ecosystem. It is not affiliated with, commissioned by or endorsed by KodeKloud. The terminal and the AI assistant are simulated in the browser; nothing connects to real infrastructure.

**Status:** Complete as a prototype. All ten screens work from 320px up. Three challenges and a free-practice lab run in a simulated Kubernetes cluster; the other challenges are readable previews. The assistant answers from a written library, not a live AI model.

- [Discovery and UX architecture](docs/01-discovery-and-ux-architecture.md)
- [Solution design](docs/02-solution-design.md)
- [Design system](docs/03-design-system.md), live at `/design-system`
- Case study, live at `/case-study/`, also as [a PDF](public/case-study/practice-intelligence-case-study.pdf) and [a 90 second video](public/case-study/walkthrough.mp4)
- [Boards and screens for Figma](presentation/README.md)

## Run it

Needs Node 22 or later.

```bash
npm install
```

```bash
npm run dev
```

## Try it

A ten-minute tour that shows the idea:

1. Continue as Maya. The Overview suggests what to do next, from her own history.
2. Open **My Learning → Services**, mark the lesson as complete and choose **Practise now**.
3. Start the challenge. Run `kubectl apply -f .`, then `kubectl get pods`. It fails on purpose.
4. Read the explanation beside the terminal, open a hint if you want one, fix the file and apply it again.
5. Choose **Validate**. A second problem is waiting, and the failed check says where to look.
6. Solve it to see your score explained. Then look at **Learning Analytics** and **Challenges → For you**, which have both moved.

To start over, use **Profile & Settings → Reset progress**.

## Check it

```bash
npm test
```

Unit tests: the simulator, scoring, recommendations, analytics and saved progress.

```bash
npm run test:e2e
```

Browser tests against the production build: the whole journey on desktop and by touch, every page at 375, 768, 1280 and 1440, accessibility, and what happens when something breaks. The first time, run `npx playwright install chromium`.

Both run on GitHub for every push that changes this folder.

## Deploy

It is a static site, with no server, database or keys. On Vercel, import this repository, set **Root Directory** to `practice-intelligence` and deploy. [`vercel.json`](vercel.json) sets the build, sends every address to the app, and adds caching and security headers.

Afterwards, open `/analytics` directly and refresh. If the page appears, routing works.

On another host, run `npm run build`, serve `dist`, and send every address that isn't a file to `index.html`. It has to be at the root of a domain, not in a subfolder.

Search engines are asked not to list the site, so nobody mistakes it for a KodeKloud product. To change that, remove the `robots` line from `index.html`.

## How it is built

| Folder | What is in it |
| --- | --- |
| `src/pages`, `src/components` | What is on screen |
| `src/hooks` | State, and the link between screens and logic |
| `src/services` | Logic without any React: simulator, assistant, scoring, recommendations, analytics |
| `src/data` | Lessons, challenges, hints and the demo learners |
| `e2e` | Browser tests |
| `case-study`, `presentation` | The case study page, and the scripts behind its pictures, PDF, video and Figma files |

Progress is a list of events in the browser's storage. Every number on screen is calculated from that list.

**To use a live AI model,** replace the one line in `src/services/assistant/index.ts` with something that calls your own backend, and allow its address under `connect-src` in `vercel.json` if it is on another domain. Keep the API key on the backend: anything in browser code is public.

## Limits

- Progress stays in one browser. There are no accounts.
- The simulator covers the commands these challenges need, and says so when it meets another.
- Skill levels and scores are this concept's own, not a certification.
- It hasn't been tried with real learners, on physical phones or with a screen reader. [What to test first](docs/01-discovery-and-ux-architecture.md#10-what-to-test-first) lists the riskiest assumptions.
