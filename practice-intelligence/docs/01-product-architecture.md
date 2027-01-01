# Product architecture and UX plan

Phase 1 of KodeKloud Practice Intelligence. An independent concept, not an official KodeKloud product.

## 1. The problem

**How might we help learners move from understanding a technical concept to independently applying it in a real engineering environment?**

The important word is *independently*. KodeKloud already has labs, playgrounds and an AI Tutor, so "add hands-on practice" is not a gap. What public feedback suggests is missing is the space between being walked through a lab and being left alone with it:

| Signal | Source | What it means for this product |
| --- | --- | --- |
| A reviewer finds the labs practical but "overly guided" | [G2](https://www.g2.com/products/kodekloud/reviews) | Describe the problem, not the steps |
| A learner found only a hint, no solution, and was stuck | [Community](https://kodekloud.com/community/t/no-solution-or-hint-given-for-lab-questions/462762) | Help must always lead somewhere |
| A check returned an error though the learner believed the step was right | [Community](https://kodekloud.com/community/t/a-question-check-returns-an-error-even-though-i-did-the-step-correctly/460526) | Validate the result, accept any route, explain a failure |
| Unproductive hint use goes with lower learning gains, most of all for learners with less prior knowledge | [An et al., LAK 2026](https://www.cs.cmu.edu/afs/cs.cmu.edu/Web/People/bmclaren/pubs/AnEtAl-RevisitingTheHintButton-LAK2026.pdf) | Hints need pacing, and hint use is worth measuring |
| A full solution can still teach, if studied as a worked example | [Shih et al., 2008](https://www.cmu.edu/dietrich/philosophy/docs/scheines/Shih_Koedinger_Scheines_2008_EDM.pdf) | Never block the answer; follow it with an unaided retry |

KodeKloud's [home page](https://kodekloud.com/) (read January 2027) lists courses, paths, hands-on labs, playgrounds, practice tests and KodeKloud Engineer's real-world tasks as separate destinations. That makes the opportunity the connection between them: which practice fits the lesson just finished, what happens when it breaks, and what the result proves. This concept is that connecting layer, not another catalogue.

These are a handful of public posts and papers mostly read through search summaries, not user research. They are good enough to shape a prototype. Interviews with 5 to 8 learners should test them before anything is built for real.

**Product bet:** if learners diagnose realistic failures, with help that arrives in small steps, they will need less help over time. So the number that matters most is the **unaided completion rate**: the share of completed challenges where the learner never opened a level 3 hint.

## 2. Who it is for

| | Beginner DevOps learner | Intermediate cloud engineer |
| --- | --- | --- |
| Demo persona | Maya Okafor, IT support, moving into DevOps | Daniel Reyes, cloud engineer, preparing for an on-call role |
| Comes to | Get past "I followed the video but can't do it alone" | Find out what they can really handle |
| Gets stuck on | The command line; error text they can't read | Failures with more than one cause |
| Product response | Hints offered after two failed commands; concept links in place | Hints only on request; harder recommendations |
| Starting Kubernetes level | 42 | 68 |

Both use the same screens. The sign-in page lets a reviewer pick either one, and each has their own history and progress. It asks for no password, because there is no account system behind it.

## 3. Information architecture

| Navigation | Route | Purpose | Screens |
| --- | --- | --- | --- |
| (sign in) | `/login` | Pick a persona | |
| Overview | `/` | What should I do next? | 01 |
| My Learning | `/learning`, `/learning/:moduleId/:lessonId` | Learn, then cross into practice | 02 |
| Practice Labs | `/labs`, `/labs/:labId` | Free exploration. No score, no timer | |
| Challenges | `/challenges`, `/challenges/:id` | Scored scenarios and their briefings | 03, 10 |
| | `/challenges/:id/play` | The playground | 04, 05 |
| | `/challenges/:id/result/:attemptId` | Validation and next step | 07 |
| AI Assistant | `/assistant` | The same conversation, full width | 06 |
| Skill Assessment | `/assessment` | What can I prove I can do? | 08 |
| Learning Analytics | `/analytics` | How am I improving? | 09 |
| Profile & Settings | `/settings` | Preferences, reset progress, sign out | |

Decisions worth knowing:

- **Labs and Challenges are different things.** A lab is a sandbox to try commands in. A challenge has a goal, validation and a score. Without that line the two pages would look like duplicates.
- **Error recovery is not a page.** Sending a stuck learner away from their terminal breaks their concentration, so it takes over the right-hand panel instead.
- **Next challenge (screen 10) is the "For you" tab on Challenges**, and its top pick also appears on the Overview and every result page. One recommendation engine, three places.
- **Skill Assessment and Analytics answer different questions.** Assessment is about competence, analytics about behaviour. No chart appears on both.

## 4. The core journey

```mermaid
flowchart TD
  A[Sign in] --> B[Overview: next action]
  B --> C[Kubernetes lesson]
  C -->|Mark complete| D[Practice offer, same page]
  D --> E[Challenge briefing]
  E -->|Start| F[Playground]
  F --> G{Run command}
  G -->|Fault shown| H[Error recovery panel]
  H -->|Hint 1, 2, 3| G
  G --> I[Checklist updates from environment state]
  I --> J[Validate]
  J -->|Something missing| K[Say which check failed and how to inspect it]
  K --> G
  J -->|All pass| L[Result: score, skills, feedback]
  L --> M[Next challenge, with reasons]
  L --> B
```

Less happy paths:

| Situation | Behaviour |
| --- | --- |
| Refresh or close mid-challenge | Session is restored, and the Overview's main action becomes "Resume" |
| Leave the playground | Saved automatically. No warning needed, since nothing is lost |
| Reset environment | Confirm first. Files and cluster restart; time and hints used are kept |
| Give up | Confirm first. Recorded as abandoned, which later raises a "try again" recommendation |
| Unknown command | Realistic shell error plus a pointer to `help` |
| Validate too early | Shows what passes and what doesn't. Costs nothing |
| New learner with no history | Each page explains what will appear and links to the action that fills it |

## 5. Flagship challenge: "The release that never went live"

Ticket: *The storefront release was handed over half finished. The manifests are in your working directory. Get `web-frontend` running with 3 replicas and reachable through its Service.*

There are two independent faults. This is deliberate: fixing the first makes the rollout succeed, and the learner then discovers that **a green rollout does not mean a working application**.

| | Fault 1 | Fault 2 |
| --- | --- | --- |
| Where | `deployment.yaml`: image `nginx:1.27-alpnie` | `service.yaml`: selector `app: web`, pods are labelled `app: web-frontend` |
| Visible as | `ErrImagePull`, then `ImagePullBackOff` | Service has no endpoints; `curl` is refused |
| Found with | `kubectl describe pod` → Events | `kubectl get endpoints`, `kubectl describe service` |
| Classified as | Image | Networking |
| Hint 1, directional | The pod exists, so scheduling worked. What must a node do before a container can start? | The pods are healthy. How does a Service decide which pods get traffic? |
| Hint 2, technical | The registry has no image with that tag. Compare the tag in Events with the one you meant | A Service matches pods by label. Compare its selector with `kubectl get pods --show-labels` |
| Hint 3, solution | Change the tag to `1.27-alpine` and apply again | Set the selector to `app: web-frontend` and apply again |

**Success criteria** (these are also the checklist):

1. `web-frontend` exists with 3 desired replicas.
2. All 3 pods are running and ready.
3. The Service routes to all 3 pods.
4. `deployment.yaml` and `service.yaml` match what is running. A quick `kubectl set image` passes check 2 but fails this one, because the next apply would undo it.

## 6. How the simulator works

**The terminal is a small model of a cluster, not a list of canned replies.** A lookup table would break the moment a learner did something in an unexpected order.

```mermaid
flowchart LR
  A[Typed line] --> B[Parser]
  B --> C[Command handler]
  C --> D[New environment state]
  C --> E[Output text]
  D --> F[Task checks]
  D --> G[Fault detection]
  F --> H[Checklist and validation]
  G --> I[Error recovery and assistant context]
```

- `execute(environment, line)` is pure: same input, same output, no React. It can be fully unit tested.
- Files are real state. `kubectl apply -f` parses the learner's edited YAML, so a new mistake produces a new, believable error.
- Files are edited with `nano` or `vi`, which open an editor over the terminal, or with a simple `sed -i`.
- Supported: `kubectl get | describe | apply | rollout status | logs | set image | scale | delete`, and `ls`, `cat`, `pwd`, `curl`, `sed -i`, `nano`, `vi`, `history`, `clear`, `help`. Anything else says it isn't available in the simulation.
- The terminal header always reads **Simulated environment**.

## 7. Hints, scoring and skill level

**Hint pacing.** Level 1 is always open. Level 2 unlocks after level 1 has been read and one more command has been run; level 3 works the same way after level 2. This discourages clicking straight through to the answer. Anyone really stuck can choose "Show me anyway" on a locked level, so nobody hits a dead end.

**Score, out of 100.** Shown in full on the briefing, before the learner starts.

| Part | Points | Rule |
| --- | --- | --- |
| Correctness | 50 | Share of success criteria met |
| Independence | 25 | Each fault: −2 for level 1, −3 more for level 2, −7 more for level 3. Never below 0 |
| Diagnosis | 15 | Gathered the evidence (events, endpoints) before the fix |
| Pace | 10 | Full marks within the target time, falling to 0 at three times the target |

Free of charge: errors, failed validations, resets, concept explanations and questions to the assistant. Penalising mistakes would teach people to avoid the thing we want them to do. Errors are shown in the result as experience gained.

**Skill level, 0 to 100.** A completed challenge moves the level part of the way towards what it proves:

```
evidence = ceiling(difficulty) × score / 100     ceiling: beginner 60, intermediate 80, advanced 100
new      = current + 0.3 × max(0, evidence − current)
```

Example: Maya at 42 completes an intermediate challenge with 90. Evidence is 72, so the new level is 51. Easy challenges can't carry anyone to expert, repeats earn less each time, and a level never falls. Lessons do not raise it, since the product's claim is that competence is demonstrated.

**Recommendations.** Challenges with unmet prerequisites are excluded. The rest are ranked:

| Factor | Weight | Example of the reason shown |
| --- | --- | --- |
| Knowledge gap | 35% | "Networking is your lowest skill at 31" |
| Retry | 25% | "You left this one unfinished on Tuesday" |
| Path | 20% | "Follows the Services lesson you completed" |
| Level fit | 20% | "One step above your current level" |

The reasons on screen come from the same numbers as the ranking, so they can't contradict it.

## 8. Playground layout

Desktop, 1280px and up:

```
┌ The release that never went live ── 04:12 ── 2 of 4 ────── [Validate] [⋯] ┐
├───────────────┬───────────────────────────────────────┬────────────────────┤
│ TASK          │ TERMINAL   Simulated environment      │ ASSISTANT          │
│ Scenario      │ $ kubectl apply -f deployment.yaml    │ ┌ ImagePullBackOff │
│ Checklist     │ deployment.apps/web-frontend created  │ │ Why it happened  │
│  ✓ Deployment │ $ kubectl get pods                    │ │ Possible causes  │
│  ○ Pods ready │ web-frontend-… 0/1 ImagePullBackOff   │ │ ● ○ ○ Hint 1     │
│ ▸ Objectives  │                                       │ │ How to verify    │
│ ▸ Expected    │                                       │ └                  │
│   output      │ $ _                                   │ [Ask a question  ] │
└───────────────┴───────────────────────────────────────┴────────────────────┘
```

| Width | Layout |
| --- | --- |
| 1440 and up | 300 / flexible / 360 |
| 1280 | 264 / flexible / 320, app sidebar reduced to icons |
| 768 | Terminal on top. Task and Assistant share a tabbed panel below |
| 375 | One panel at a time: Task, Terminal, Assistant. The input stays above the keyboard with a row of tappable command parts. When a fault appears, an "Explain this error" bar shows over the terminal |

The terminal always gets the most space. Panels never cover it without being asked, and switching tabs never clears it.

## 9. Design direction

Identity comes from the product's own material: terminal text, pod states and checks. Monospace is used for anything that exists in the environment (commands, resources, states), and Inter for everything the product says. That gives the interface a distinct voice without decoration.

The suggested palette was measured against WCAG AA (4.5:1 for text, 3:1 for control edges). Most of it passes comfortably. Three pairings don't, so Phase 2 will use these instead:

| Suggested | Problem | Plan |
| --- | --- | --- |
| White text on teal `#14B8A6` | 2.38:1 | Dark `#0B1120` text on teal, 7.56:1 |
| Blue `#3B82F6` as text on cards | 4.42:1 | Keep for fills and charts. Text uses `#60A5FA`, 6.40:1 |
| Red `#EF4444` as text on cards | 4.32:1 | Keep for fills and icons. Text uses `#F87171`, 5.88:1 |

Also: states always pair colour with an icon or word, control borders use `#64748B` (3.42:1 on cards), terminal output is announced to screen readers, and the terminal does not trap the Tab key.

## 10. Technical architecture

```
src/
  types/        Domain contracts (done in this phase)
  data/         Personas, lessons, challenges, labs, seeded history
  services/     Pure logic, no React: simulator/, scoring, skills, recommendations,
                analytics, storage, assistant/
  hooks/        Connect services to React: progress store, challenge session, assistant
  components/   layout, dashboard, terminal, assistant, challenges, analytics, ui
  pages/        One per route; compose components, hold no rules
  utils/        Formatting and dates
  styles/       Design tokens
```

Imports only go downwards: pages → components → hooks → services → data and types.

- **State:** React context and a reducer. There is one store, so a state library would add little.
- **One source of truth:** lessons, finished challenges and lab use are saved as events. The Overview, Assessment and Analytics pages are calculated from that list, so finishing a challenge updates all of them without extra code. Seeded history uses the same events, dated relative to today, so it never looks stale.
- **Persistence:** one versioned `localStorage` document. Unreadable or outdated data falls back to the seed rather than crashing.
- **AI:** the app depends on the `AssistantProvider` interface. The mock streams its replies, so a live model can replace it without UI changes. A live version must go through a backend, because an API key in browser code is public. Level 3 content is left out of the context until it is unlocked, so a real model could not leak it.

## 11. Delivery plan

| Phase | Done when |
| --- | --- |
| 2. Design system and shell | Every route opens from the navigation at all four widths; sign-in works |
| 3. Dashboard and learning | Completing a lesson updates the Overview, survives refresh and offers practice |
| 4. Challenge briefing | Catalogue filters work; a briefing starts or resumes a session |
| 5. Playground | The flagship challenge can be solved by more than one route, checked by unit tests |
| 6. Assistant | Both faults have working three-level hints; the conversation lasts the session |
| 7. Validation and assessment | Result, score and skill level match the rules above |
| 8. Analytics and recommendations | Every chart comes from events; reasons match the ranking |
| 9. Responsive | The full journey can be completed at 375px |
| 10. Testing and deployment | The journey passes in an automated browser with no console errors |

**Scope for content:** the flagship is fully playable, plus two smaller challenges so a recommendation leads somewhere real: a crash-looping container (beginner) and a deployment scaling task (beginner). Other catalogue entries are labelled "Preview" with a readable briefing and no start button, rather than a button that goes nowhere.

**Not included:** real accounts, real clusters, a live model, and content authoring.
