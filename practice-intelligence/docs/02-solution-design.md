# Solution design

KodeKloud Practice Intelligence, Phase 1. An independent concept, not an official KodeKloud product.

How the product works: routes, the flagship challenge, the simulator, scoring, layout, design direction and code structure. The problem, users, flows, edge cases and priorities behind it are in [01-discovery-and-ux-architecture.md](01-discovery-and-ux-architecture.md).

## 1. Routes

| Navigation | Route | Purpose | Screens |
| --- | --- | --- | --- |
| (sign in) | `/login` | Pick a persona | |
| Overview | `/` | What should I do next? | 01 |
| My Learning | `/learning`, `/learning/:moduleId/:lessonId` | Learn, then cross into practice | 02 |
| Practice Labs | `/labs`, `/labs/kubernetes-sandbox` | Free exploration. No score, no timer | |
| Challenges | `/challenges` (For you), `/challenges?view=all`, `/challenges/:id` | Scored scenarios and their briefings | 03, 10 |
| | `/challenges/:id/play` | The playground | 04, 05 |
| | `/challenges/:id/result/:attemptId` | Validation and next step | 07 |
| AI Assistant | `/assistant` | The same conversation, full width | 06 |
| Skill Assessment | `/assessment` | What can I prove I can do? | 08 |
| Learning Analytics | `/analytics` | How am I improving? | 09 |
| Profile & Settings | `/settings` | Preferences, reset progress, sign out | |

The reasoning behind this structure is in section 5 of the discovery document.

## 2. Flagship challenge: "The release that never went live"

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

## 3. How the simulator works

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
- Supported: `kubectl get | describe | apply | diff | rollout status | logs | set image | scale | delete`, and `ls`, `cat`, `pwd`, `curl`, `sed -i`, `nano`, `vi`, `history`, `clear`, `help`. Anything else says it isn't available in the simulation.
- Also: `set env`, `create deployment`, `run`, `rollout history | undo | restart`, pipes into `grep`, `head`, `tail`, `sort` and `wc -l`, and `&&`, `||`, `;`, `>`.
- **Nothing derived is stored.** Pod status, restarts, events and endpoints are worked out from the pods and a clock, so they can't contradict each other. The clock follows the learner's active time; `rollout status` moves it forward instead of making anyone wait.
- **It says when it differs from the real thing.** Lines beginning `(simulation)` are the product speaking: an option it leaves out, a field that has no effect, a wait that was skipped.
- Faults are recognised by the state of the cluster *and* by output that shows them, so help appears when the learner sees the problem, not before. Looking at the evidence while a fault is present is recorded for the diagnosis score.
- The terminal header always reads **Simulated environment**.

## 4. Hints, scoring and skill level

**Hint pacing.** Level 1 is always open. Level 2 unlocks after level 1 has been read and one more command has been run; level 3 works the same way after level 2. This discourages clicking straight through to the answer. Anyone really stuck can choose "Show me anyway" on a locked level, so nobody hits a dead end. Typing mistakes and `clear` don't count as a try.

**Offering a hint.** With the setting on, a hint is offered after two failed commands, or once the same problem has been on screen three times. Declining starts the count again. Nothing opens by itself.

**Score, out of 100.** Shown in full on the briefing, before the learner starts.

| Part | Points | Rule |
| --- | --- | --- |
| Correctness | 50 | Share of success criteria met |
| Independence | 25 | Each fault: −2 for level 1, −3 more for level 2, −7 more for level 3. Never below 0 |
| Diagnosis | 15 | Share of the built-in faults whose evidence (events, logs, endpoints) was looked at before the fix. Full marks when nothing was broken |
| Pace | 10 | Full marks within the target time, falling to 0 at three times the target |

Free of charge: errors, failed validations, resets, concept explanations and questions to the assistant. Penalising mistakes would teach people to avoid the thing we want them to do. Errors are shown in the result as experience gained.

**Leaving early.** Giving up after running at least one command records the attempt as unfinished, with no score. Leaving before that records nothing.

**Validating.** Runs the same checks as the live checklist. A failed check says what it means and gives a command to look into it, never the fix. When everything passes, the learner chooses to finish or keep working. Only finishing ends the session and records the score.

**Concepts.** Each concept is *shown* (a challenge that needs it was solved without the full solution), *needs practice* (tried, but left unfinished or solved with the full solution), *read about*, or *not started*. Skill Assessment lists the gaps that can be worked on in the prototype first.

**Skill level, 0 to 100.** A completed challenge moves the level part of the way towards what it proves:

```
evidence = ceiling(difficulty) × score / 100     ceiling: beginner 60, intermediate 80, advanced 100
new      = current + 0.3 × max(0, evidence − current)
```

With their demo history, Kubernetes levels are 42 for Maya and 68 for Daniel. Example: Maya at 42 completes an intermediate challenge with 90. Evidence is 72, so the new level is 51. A challenge that also practises a second skill raises that one at half the rate (0.15). Easy challenges can't carry anyone to expert, repeats earn less each time, and a level never falls. Lessons do not raise it, since the product's claim is that competence is demonstrated.

**Recommendations.** Challenges with unmet prerequisites are excluded. The rest are ranked:

| Factor | Weight | Example of the reason shown |
| --- | --- | --- |
| Knowledge gap | 35% | "Networking is your lowest skill at 31" |
| Retry (unfinished, or solved with a level 3 hint) | 25% | "You left this one unfinished on Tuesday" |
| Path | 20% | "Follows the Services lesson you completed" |
| Level fit | 20% | "One step above your current level" |

The reasons on screen come from the same numbers as the ranking, so they can't contradict it. Challenges → For you shows those numbers in full. Once everything ready is solved unaided, it offers the challenge that took most help.

**Analytics.** Covers the last 7, 30 or 90 days. Changes against the earlier period appear only when the learner's history covers all of it. A direction for hints or scores needs four solved challenges: it compares the older half with the newer. With fewer, the values are shown without a line, and the page says how many more are needed.

## 5. Playground layout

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
| 768, and at least 480 tall | Terminal on top. Task and Assistant share a tabbed panel below |
| 375, or a phone on its side | One panel at a time: Task, Terminal, Assistant. The input stays above the keyboard with a row of tappable command parts. When a fault appears, an "Explain this error" bar shows over the terminal |

The terminal always gets the most space. Panels never cover it without being asked, and switching tabs or turning the device never clears it.

**With a keyboard open**, the workspace shrinks to the space that is left, so the command line and the command parts stay in view. If that is under 272px, as on a phone on its side, the title and tabs step aside until the keyboard closes. On a tablet that becomes too short for two panels, the one being typed in stays.

## 6. Design direction

Identity comes from the product's own material: terminal text, pod states and checks. Monospace is used for anything that exists in the environment (commands, resources, states), and Inter for everything the product says. That gives the interface a distinct voice without decoration.

The suggested palette was measured against WCAG AA (4.5:1 for text, 3:1 for control edges). Most of it passes comfortably. Three pairings don't, so Phase 2 will use these instead:

| Suggested | Problem | Plan |
| --- | --- | --- |
| White text on teal `#14B8A6` | 2.38:1 | Dark `#0B1120` text on teal, 7.56:1 |
| Blue `#3B82F6` as text on cards | 4.42:1 | Keep for fills and charts. Text uses `#60A5FA`, 6.40:1 |
| Red `#EF4444` as text on cards | 4.32:1 | Keep for fills and icons. Text uses `#F87171`, 5.88:1 |

Also: states always pair colour with an icon or word, control borders use `#64748B` (3.42:1 on cards), terminal output is announced to screen readers, and the terminal does not trap the Tab key.

## 7. Technical architecture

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
- **AI:** the app depends on the `AssistantProvider` interface. The mock streams its replies, so a live model can replace it without UI changes. A live version must go through a backend, because an API key in browser code is public. Hints that haven't been opened are left out of what the assistant is told, so a real model couldn't leak them; a test checks this for every fault. The learner's recent commands and output are included, which a live version would have to tell them.
- **Hints don't depend on AI.** They are written content, opened in the panel, and work when the assistant can't be reached.
- **The mock** answers from a written library (`data/assistantTopics.ts`, `data/commandGuide.ts` and the concepts). It says when it has no answer, and the screen says that answers are prepared. General knowledge is free; anything that points at the cause of the fault in front of the learner is a hint.

## 8. Delivery plan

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
