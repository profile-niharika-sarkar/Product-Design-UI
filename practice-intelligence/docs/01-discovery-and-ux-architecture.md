# Product discovery and UX architecture

KodeKloud Practice Intelligence, Phase 1. An independent concept, not an official KodeKloud product.

This document covers who the product is for, what they need and how they move through it. How it works underneath (simulator, scoring, design direction, code structure) is in [02-solution-design.md](02-solution-design.md).

**How sure are we?** Claims marked *evidence* come from public sources linked in section 1. Everything marked *assumption* is a judgement, including the personas and the feelings in the journey map. No learners have been interviewed. Section 10 lists what to test first.

## 1. Problem statement

> **Learners who finish technical lessons can follow a solution but can't yet find one.** When something breaks outside the lesson, they don't know where to look, the help on offer is either too little or the whole answer, and they finish with no proof of what they can do alone.

**How might we help learners move from understanding a technical concept to independently applying it in a real engineering environment?**

The problem has three parts, and each needs its own answer:

| Gap | What happens today | What the product must do |
| --- | --- | --- |
| **Transfer** | The lesson ends and the learner has to work out what to practise | Offer one fitting challenge at the moment the lesson ends |
| **Recovery** | An error appears and the learner guesses, copies an answer or quits | Help them diagnose it in small steps, without leaving the terminal |
| **Proof** | "Course completed" shows what was watched | Show what was done, and how much help it took |

Evidence behind this:

| Signal | Source | Lesson for the design |
| --- | --- | --- |
| A reviewer finds the labs practical but "overly guided" | [G2](https://www.g2.com/products/kodekloud/reviews) | Describe the problem, not the steps |
| A learner found only a hint, no solution, and was stuck | [Community](https://kodekloud.com/community/t/no-solution-or-hint-given-for-lab-questions/462762) | Help must always lead somewhere |
| A check returned an error though the learner believed the step was right | [Community](https://kodekloud.com/community/t/a-question-check-returns-an-error-even-though-i-did-the-step-correctly/460526) | Check the result, accept any route, explain a failure |
| Unproductive hint use goes with lower learning gains, most of all for learners with less prior knowledge | [An et al., LAK 2026](https://www.cs.cmu.edu/afs/cs.cmu.edu/Web/People/bmclaren/pubs/AnEtAl-RevisitingTheHintButton-LAK2026.pdf) | Pace the hints, and measure their use |
| A full solution can still teach, if studied as a worked example | [Shih et al., 2008](https://www.cmu.edu/dietrich/philosophy/docs/scheines/Shih_Koedinger_Scheines_2008_EDM.pdf) | Never block the answer; follow it with an unaided retry |

Individual reviews and posts show that a problem exists, not how common it is. Most of these were read as search summaries.

**Where this fits.** KodeKloud's [home page](https://kodekloud.com/) (read January 2027) lists courses, paths, labs, playgrounds, practice tests and real-world tasks as separate destinations. It also offers an AI Tutor. So practice itself is not the gap. This concept is the layer that connects those things: which practice fits the lesson just finished, what happens when it breaks, and what the result proves.

**Success measure: unaided completion rate.** The share of completed challenges where the learner never opened a level 3 hint. It should rise over a learner's first ten challenges. Two measures guard it: completion rate must not fall (the product got too hard), and the share of errors recovered after a hint must not fall (hints got too vague).

## 2. User personas

*Assumption: built from the brief and the evidence above, not from interviews.*

### Maya Okafor, beginner DevOps learner (primary)

*"I understood the video. Then I opened a terminal and didn't know what to type."*

| | |
| --- | --- |
| **Situation** | IT support, moving into DevOps. Studies 30 to 45 minutes on weekday evenings |
| **Goal** | Get a first DevOps role, and not freeze when asked to do something live |
| **Can do** | Explain what a pod or Deployment is; copy commands accurately |
| **Struggles with** | Reading error output, choosing the next command, trusting their own fix |
| **Today's workaround** | Rewatches the lesson, searches the error text, copies an answer |
| **Gives up when** | The same error appears three times with no sense of progress |
| **Needs from us** | A clear next step, plain-language errors, help before frustration sets in |

### Daniel Reyes, intermediate cloud engineer (secondary)

*"I don't need another walkthrough. Give me something broken and get out of my way."*

| | |
| --- | --- |
| **Situation** | Three years in cloud operations, about to join an on-call rota. Practises in bursts |
| **Goal** | Know which kinds of failure they can handle alone, before production asks |
| **Can do** | Work the command line comfortably; fix single-cause problems |
| **Struggles with** | Problems with more than one cause; areas avoided at work, such as networking |
| **Today's workaround** | Breaks things in a personal cluster, which takes longer to set up than to use |
| **Gives up when** | The task is obvious, or a checker rejects a valid solution |
| **Needs from us** | Realistic faults, no interruptions, an honest measure |

**Where they conflict:** Maya wants help offered; Daniel wants it hidden. The same screen serves both. A beginner is offered a hint after two failed commands, while an intermediate learner only sees the request button. Either can change this in Settings.

**Designing for Maya first.** If a beginner can recover from an error alone, the experience also works for Daniel with the prompts turned off. The reverse is not true.

**Not designed for now:** team managers, instructors and hiring companies. Each would want different reporting and trust rules.

## 3. Jobs-to-be-done

**Main job:** *When I've just learned a technical concept, I want to use it on something realistic that can go wrong, so I can trust myself to do it at work.*

| # | When… | I want to… | So I can… | Matters most to | Served by |
| --- | --- | --- | --- | --- | --- |
| J1 | I finish a lesson | be given one fitting thing to practise | start while it's fresh | Maya | Practice offer |
| J2 | a command fails and I don't understand why | learn where to look, not what to type | solve the next one myself | Maya | Error recovery |
| J3 | I've tried and I'm truly stuck | get an answer without feeling I've failed | keep going instead of quitting | Maya | Level 3 hint, retry |
| J4 | I think I've fixed it | have the result checked fairly | trust that it really works | Both | Validation |
| J5 | I finish a challenge | see what I proved and how much help I needed | know where I stand | Daniel | Result, Assessment |
| J6 | I have 30 minutes | know the most useful thing to do | not waste it choosing | Both | Overview, recommendations |
| J7 | I'm curious or unsure | try things with nothing at stake | explore without a score | Daniel | Practice Labs |

**Feelings that matter as much as the function:** capable rather than tested; safe to break things; not judged for asking.

**What we compete with:** rewatching the video, searching the error, asking a general AI chatbot, and quitting. The chatbot is the strongest rival because it answers at once. We win only where it can't: it doesn't see the environment, doesn't hold back the answer for the learner's benefit, and doesn't record what they proved.

## 4. User journey map

Maya, one evening, about 40 minutes. *Feelings are assumptions to test.*

| Stage | 1. Return | 2. Learn | 3. Cross over | 4. Attempt | 5. Get stuck | 6. Recover | 7. Prove | 8. Continue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Does** | Opens the Overview | Reads the Services lesson | Accepts the challenge, reads the briefing | Applies the manifest, checks pods | Sees `ImagePullBackOff` | Reads Events, opens a hint, fixes the tag | Validates, finds the Service fault, fixes that too | Reads the result, sees the next challenge |
| **Thinks** | "Where was I?" | "This makes sense" | "Am I ready for this?" | "So far so good" | "What did I do wrong?" | "Oh, the tag" | "It said successful. Why isn't it working?" | "I did that" |
| **Feels** | Neutral | Confident | Hesitant | Focused | **Anxious: lowest point** | Relieved | Surprised, then sure | **Proud: highest point** |
| **Risk** | Too many choices | Passive reading | **Leaves here** | Doesn't know the first command | **Quits here** | Skips to the answer | Feels tricked by the checker | Closes the tab |
| **Design response** | One main action | Short lesson, clear end | Offer on the same page, with time and what it builds on | First useful command shown in the instructions | Plain explanation beside the terminal | Paced hints, one step at a time | Name the failed check and how to inspect it | Show the change in skill, one next step |

Two moments decide whether the product works:

- **Crossing over (stage 3)** decides whether practice begins.
- **Getting stuck (stage 5)** decides whether it ends well. This is the lowest point, and the one where the product can do most.

**How Daniel's journey differs:** starts from Challenges instead of a lesson, skips hints, and hits the low point at stage 7, when the rollout is green but the app is still unreachable.

## 5. Information architecture

```mermaid
flowchart LR
  L["Sign in"] --> O["Overview"]
  O --> ML["My Learning"]
  O --> PL["Practice Labs"]
  O --> CH["Challenges"]
  O --> AI["AI Assistant"]
  O --> SA["Skill Assessment"]
  O --> LA["Learning Analytics"]
  O --> PS["Profile & Settings"]
  ML --> LS["Lesson"]
  PL --> LB["Lab sandbox"]
  CH --> FY["For you"]
  CH --> ALL["All challenges"]
  CH --> BR["Briefing"]
  BR --> PG["Playground"]
  PG --> RS["Result"]
```

Routes are listed in section 1 of the solution design. The sidebar follows the eight items in the brief, in three groups:

| Group | Items | The learner's question |
| --- | --- | --- |
| **Learn and practise** | Overview, My Learning, Practice Labs, Challenges, AI Assistant | What do I do? |
| **Progress** | Skill Assessment, Learning Analytics | How am I doing? |
| **Account** | Profile & Settings | How is this set up? |

| Structural decision | Reason |
| --- | --- |
| **Labs and Challenges are separate.** Labs have no goal or score; challenges have both | Without this line they would look like the same page twice |
| **Error recovery is a state of the playground, not a page** | Leaving the terminal at the lowest point of the journey is the worst possible moment to navigate |
| **The AI Assistant page and the playground panel share one conversation** | Two histories would make it seem to forget |
| **"Next challenge" is the For you tab**, and its top pick repeats on the Overview and the result | One recommendation, wherever the learner is |
| **Assessment shows competence; Analytics shows habits** | Different questions. No chart appears on both |
| **On mobile:** Overview, Learning, Challenges, Assistant and More in a bottom bar. Hidden in the playground | Eight items don't fit, and the terminal needs the height |

## 6. Complete user flows

### Flow 1. Sign in and return

```mermaid
flowchart TD
  A["Open app"] --> B{"Signed in?"}
  B -->|No| C["Choose a persona"]
  B -->|Yes| D{"Challenge in progress?"}
  C --> D
  D -->|Yes| E["Overview: Resume challenge"]
  D -->|No| F{"Lesson unfinished?"}
  F -->|Yes| G["Overview: Continue lesson"]
  F -->|No| H["Overview: Recommended challenge"]
```

The Overview always has exactly one main action, chosen in that order.

### Flow 2. From lesson to practice

```mermaid
flowchart TD
  A["My Learning"] --> B["Open lesson"]
  B --> C["Mark as complete"]
  C --> D{"Linked challenge?"}
  D -->|No| E["Offer next lesson"]
  D -->|Yes| F["Offer challenge on the same page"]
  F -->|Practise now| G["Briefing"]
  F -->|Later| H["Saved as pending on the Overview"]
  H --> E
  G --> I{"Prerequisites done?"}
  I -->|Yes| J["Start"]
  I -->|No| K["Show what's missing. Start anyway stays available"]
  K --> J
```

### Flow 3. Attempt, get stuck, recover, prove (the core flow)

```mermaid
flowchart TD
  A["Start challenge"] --> B["Run a command"]
  B --> C{"What does it show?"}
  C -->|Progress| D["Checklist updates"]
  C -->|Known fault| E["Assistant panel: what it means, why, possible causes"]
  C -->|Typing mistake| F["Realistic shell error"]
  F --> B
  E --> G{"Need a hint?"}
  G -->|No| B
  G -->|Yes| H["Hint flow"]
  H --> B
  D --> I{"Ready to validate?"}
  I -->|No| B
  I -->|Yes| J["Validate"]
  J --> K{"All checks pass?"}
  K -->|No| L["Name the failed check and how to inspect it"]
  L --> B
  K -->|Yes| M["Result"]
```

Side exits, available throughout: reset environment, leave and resume later, give up. Reset and give up ask for confirmation.

### Flow 4. Progressive hints

```mermaid
flowchart TD
  A["Request hint"] --> B["Level 1: where to look"]
  B --> C["Learner runs a command"]
  C --> D{"Solved?"}
  D -->|Yes| Z["Continue challenge"]
  D -->|No| E["Level 2: what is happening technically"]
  E --> F["Learner runs a command"]
  F --> G{"Solved?"}
  G -->|Yes| Z
  G -->|No| H["Level 3: suggested solution"]
  H --> I["Learner applies it themselves"]
  I --> Z
  B -.->|Show me anyway| E
  E -.->|Show me anyway| H
```

The cost of a hint is shown before it opens. The assistant never applies a fix; the learner always does. Using level 3 adds an unaided retry to their recommendations.

### Flow 5. Result and next step

```mermaid
flowchart TD
  A["Validation passes"] --> B["Result: score, time, errors met, skills shown"]
  B --> C["Skill level and activity update"]
  C --> D{"Level 3 hint used?"}
  D -->|Yes| E["Main action: Retry without help"]
  D -->|No| F["Main action: Next challenge, with reasons"]
  E --> G["Briefing"]
  F --> G
  B --> H["Overview, already updated"]
```

### Flow 6. Supporting flows

| Flow | Path |
| --- | --- |
| **Close a skill gap** | Assessment → choose a skill → see weak concepts → start a recommended lesson or challenge |
| **Review habits** | Analytics → choose 7, 30 or 90 days → open a past attempt → its result |
| **Explore freely** | Practice Labs → open a sandbox → try commands → leave. Time counts as activity, never as a score |
| **Ask a question** | AI Assistant → ask. With a challenge in progress the assistant knows its state; otherwise it covers general concepts |
| **Start over** | Settings → Reset progress → confirm → this persona returns to its starting data |

## 7. Edge cases and error states

**Principle:** every failure says what happened, what it means for the learner's work, and what to do next. Errors in the *exercise* are part of learning and look calm. Errors in the *product* are our fault and say so. The two must never look alike.

### In the playground

| Situation | Response |
| --- | --- |
| Unknown command | `command not found`, plus "Type `help` to see what's available here" |
| Real command the simulator lacks | Says it isn't available in this simulation. Never pretends it failed |
| Invalid YAML after an edit | Realistic parse error with the line number; classified as Syntax |
| Valid YAML, wrong in a new way | The cluster behaves accordingly. If no written guide fits, the assistant gives general debugging steps and says so |
| Learner deletes something needed | Allowed. The manifests can recreate it, or they can reset |
| Fix applied to the cluster but not the file | One check fails, explaining that the next apply would undo the fix |
| Validate with nothing done | Lists the checks calmly. No cost |
| Validate repeatedly without changes | Same result, plus the most useful check to look at first |
| Same error three times | Beginners are offered the next hint |
| Challenge solved without meeting a fault | Passes. Diagnosis points need the evidence, and the briefing says so beforehand |
| Editor closed with unsaved changes | Ask: save, discard or keep editing |
| Very long output | The terminal scrolls. Older lines are trimmed with a notice |

### Session and data

| Situation | Response |
| --- | --- |
| Refresh or accidental close | Restored to the last command |
| Tab left in the background | The timer pauses |
| Starting a second challenge while one is open | Ask: resume the first, or abandon it. Only one runs at a time |
| Same challenge in two tabs | The older tab pauses and offers to take over, so neither overwrites the other |
| Switch persona mid-challenge | The session is kept with its own persona |
| Saved data damaged or outdated | Start from seed data and say that progress couldn't be recovered |
| Browser storage blocked or full | The product works; a notice says progress won't be saved |
| Unknown address or challenge | Not-found page linking to the Overview and Challenges |
| Result page without an attempt | Goes to that challenge's briefing |

### Assistant

| Situation | Response |
| --- | --- |
| Reply is slow | Typing state with a Stop button. The terminal stays usable |
| Reply fails (future live model) | Keeps the question, offers Retry. Written hints still work |
| "Just give me the answer" | Explains the hint levels and offers the next one, or "Show me anyway" |
| Question is off topic | Says what it can help with and suggests one relevant question |
| Mock has no answer | Admits it, and lists what it can explain. Never invents one |

### Empty, loading and access

| Situation | Response |
| --- | --- |
| No history yet | Each page says what will appear and links to the action that creates it |
| Too little data for a trend | Shows the values without a trend line, and says how many more are needed |
| No challenge matches the filters | Names the active filters and offers to clear them |
| Every playable challenge completed | Offers the one where the most help was needed, as an unaided retry |
| Page loading | Placeholder in the shape of the content |
| Keyboard only | Everything reachable. Tab leaves the terminal rather than getting trapped |
| Screen reader | New output and checklist changes are announced, briefly |
| Reduced motion | No typing effects or animated charts |

## 8. Feature prioritisation

Each feature was judged on two questions: does the core journey fail without it, and which job does it serve? Effort is a relative estimate. *These are judgements, not data.*

**Must: the MVP.** Without any one of these, the core journey breaks.

| Feature | Job | Effort |
| --- | --- | --- |
| Simulated terminal with file editing | J2, J4 | Large |
| Flagship challenge with two faults | J2, J4 | Medium |
| Error recovery panel | J2 | Medium |
| Three-level hints with pacing | J2, J3 | Medium |
| Checklist and validation from environment state | J4 | Medium |
| Briefing | J1 | Small |
| Result with score and next step | J5 | Small |
| One Kubernetes lesson with practice offer | J1 | Small |
| Overview with one main action, updated by results | J6 | Small |
| Saved progress and resume | J4, J6 | Small |

**Should: completes the product in the brief.**

| Feature | Job | Effort |
| --- | --- | --- |
| Full Overview: skills, activity, streak, achievements | J6 | Medium |
| Full learning path | J1 | Medium |
| Recommendations with reasons | J6 | Medium |
| Skill Assessment | J5 | Medium |
| Assistant chat: concepts, commands, questions | J2 | Medium |
| Learning Analytics | J5 | Medium |
| Two more playable challenges | J1, J5 | Medium |

**Could: useful, first to be cut.**

| Feature | Job | Effort |
| --- | --- | --- |
| Practice Labs beyond one sandbox | J7 | Small |
| Achievements beyond a few honest milestones | J6 | Small |
| Tab completion in the terminal | J2 | Small |
| Settings beyond hints, text size and reset | | Small |

**Won't, for this prototype.**

| Left out | Reason |
| --- | --- |
| Real clusters and accounts | Cost and security, with nothing extra learned about the concept |
| Live AI model | Mock replies test the experience. The design leaves room for one |
| Leaderboards | Reward speed and comparison, which works against asking for help |
| Certificates | Would claim more than a simulation can prove |
| Team and instructor views | A different user, with different needs |

All eight navigation items ship in the prototype. This ranking decides where quality goes first and what gives way if something has to.

## 9. The most important journey, and why it is the MVP

> **A learner meets a real failure, diagnoses it, recovers with as little help as possible, and proves the fix works.**

This is Flow 3, entered from one lesson and ending in one result: stages 3 to 7 of the journey map.

| Candidate | If we built only this | Verdict |
| --- | --- | --- |
| Lesson to practice offer | A better link to a lab that leaves learners just as stuck | Needed as the entrance; not enough alone |
| **Failure to validated fix** | **Learners do the thing the product promises** | **MVP** |
| Skills and analytics | Charts with no trustworthy data behind them | Depends on the MVP |
| Recommendations | Good directions to challenges that don't help | Depends on the MVP |
| General AI chat | A chatbot, already available elsewhere | Not distinctive |

Five reasons:

1. **It answers the central question directly.** Independence is built at the moment something breaks and the learner works out why.
2. **It covers the lowest point of the journey.** Improving anything else leaves the main reason to quit in place.
3. **It's the riskiest assumption.** We believe paced hints beat instant answers. If learners just leave for a chatbot, the concept fails, and it is better to learn that first.
4. **Everything else depends on it.** Skill levels, analytics and recommendations are only as honest as the attempts they are calculated from.
5. **It's hard to copy.** Seeing the environment, pacing the help and recording the result only work together.

**The MVP succeeds if** a beginner, without a facilitator, goes from the lesson to a validated fix, can say afterwards what was wrong and how they found it, and needs less help on a second fault of the same kind.

## 10. What to test first

| Riskiest assumption | Quick test | Change course if |
| --- | --- | --- |
| Learners will work through hints instead of demanding the answer | 5 to 8 beginners attempt the flagship challenge | Most press "Show me anyway" straight away |
| A second hidden fault feels realistic, not like a trick | Same sessions; ask how the failed check felt | Learners call it unfair |
| Learners want to practise right after a lesson | Same sessions; watch the offer | Most choose Later |
| A score shown with help used motivates | Show the result page and ask what it says about them | They read it as punishment |

## 11. Decisions for approval

1. Maya, the beginner, is the primary persona when needs conflict.
2. The MVP is failure to validated fix, with a two-fault flagship challenge.
3. Hints are paced, but the answer is never blocked.
4. Labs are unscored and challenges are scored.
5. Unaided completion rate is the main success measure.
