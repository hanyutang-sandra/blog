---
layout: post
title: "Too Fast, Not Enough Data"
description: "AI helps teams build faster than limited experiment traffic can produce answers. Here is how to manage the resulting queue, collisions, and stale assumptions."
category: Tech
tag: Featured
---

AI-assisted development has made us much faster developers. We can explore an unfamiliar codebase, build a prototype, write tests, and get a feature ready for review in a fraction of the time it used to take. Across a whole engineering team, that speed compounds. We can have several projects implemented, covered by unit and end-to-end tests, and ready to ship before one older project has finished collecting data.

That sounds like a good problem to have. Engineering efficiency is up. Gaps between projects disappear. We get to ship more in less time. But recently I've been noticing a new bottleneck:

> **We can build features faster than we can learn whether they work.**

Modern product teams often use A/B tests to decide whether a feature should be rolled out. At a company with hundreds of millions of active users, an experiment may collect enough data quickly. For a medium-sized or smaller product, the same experiment can take weeks or months. Traffic is finite. Eligible users are finite. Some experiments can run at the same time, but many compete for the same users or change the same part of the product.

The result is an experiment queue. Projects are complete, reviewed, and sitting behind feature flags, waiting for months for their turn to run. Meanwhile the rest of the company keeps moving. The product changes. The underlying codebase changes. Even the assumptions behind an experiment change.

Development has become faster. Data collection has not.

<!--more-->

---

## Experimentation becomes the bottleneck

We usually talk about A/B testing as if the expensive part is building the experiment: define the hypothesis and variants, implement them, add the metrics, and launch. Once the work is done, the data will tell us what to do. AI changes that equation. Implementation gets faster, so the bottleneck shifts downstream.

Data has a speed limit. If an A/B test needs a certain number of eligible users to detect a meaningful difference, making the implementation twice as fast does not produce those users twice as fast. AI can help write the code and analyze the result, but it cannot create more real users.

This matters most for products that do not dominate their market, serve a relatively narrow audience, or simply do not have a huge user base. An experiment may need to run for months before reaching a useful conclusion. If the team finishes several new experiments during that time, the backlog grows faster than it can be cleared.

The limiting resource is no longer engineering time. It is **experimentation capacity**: the amount of reliable learning a product can produce with its available users, surfaces, and time.

Once I started thinking about experiments this way, the queue looked less like a list of finished projects and more like inventory in a pipeline. Every waiting experiment carries code, flags, assumptions, dependencies, and ownership. The longer it waits, the more likely one of those things will decay.

<img src="/assets/images/experiment-queue-penguins.gif" alt="A long queue of penguins waddling across the snow" width="480" height="270" loading="lazy" decoding="async">

---

## Problem 1: experiments collide

Imagine one experiment changing the subscription screen. While it runs, another team finishes a different experiment that also changes the subscription screen. The second project cannot launch without affecting the first one's result, so it waits.

Then a third project arrives. And a fourth.

This is not only a scheduling problem. The experiments may have been designed against different versions of the same surface. The second experiment assumes the original subscription screen exists. But if the first experiment wins and rolls out, the baseline has changed. The second experiment may now need new designs, new code, and possibly a different hypothesis.

The collision can also happen without two projects touching the exact same code. They may target the same population, affect the same primary metric, or change adjacent steps of the same user journey. A pricing experiment and an onboarding experiment can interfere with one another even if their pull requests never touch the same file.

Products with larger user bases have another option: run mutually exclusive experiments in parallel, with each experiment receiving a different slice of the eligible population. But this does not remove the constraint. It divides the same finite traffic across more tests, which can make each one take longer to reach a conclusion. For smaller products, there may not be enough traffic to divide in the first place.

Feature flags make these collisions less visible. Each project looks safely isolated behind its own flag, but the users and product surfaces are still shared. A flag prevents unfinished behavior from reaching everyone. It does not make the experiment independent.

This is why an experiment tracker needs more than a project name and launch date. It should also record:

- The product surfaces it changes
- The users it targets
- Its primary, secondary, and guardrail metrics
- Other experiments it depends on or conflicts with
- The feature flag and code owner

Without that information, teams discover collisions at launch time, after most of the work has already been completed.

---

## Problem 2: experiments decay while waiting

Code waiting behind a feature flag is not frozen in time. The rest of the codebase keeps changing around it.

Imagine a team building an experiment around reminder notifications. When the experiment is designed, restricted notification authorization is a rare edge case, so the project does not need special handling for it.

The experiment then waits in the queue. During that time, a separate onboarding project changes how notification permission is introduced, making the restricted state common across much of the target population.

By the time the reminder experiment is ready to run, one of its foundational assumptions is no longer true. Most eligible users can no longer receive the notification in the meaningful way the experiment depends on. The implementation has not suddenly become bad. The surrounding product has changed enough to make the original experiment invalid.

This kind of failure is particularly easy to create in a distributed team. Someone outside the original project team can make a perfectly reasonable change without knowing about an experiment that has been waiting for months. The change passes review and works correctly for its own goal. Yet it quietly breaks an assumption in a project that has not launched.

Traditional code review is not enough to catch this. Review tells us whether the implementation makes sense against the codebase today. It cannot guarantee that the product assumptions will still be true months later.

The longer an experiment waits, the shorter the half-life of its original context becomes. Dependencies move. Designs evolve. Metrics get renamed. Eligibility changes. Team members move to other projects and forget why a decision was made. Eventually, "ready to launch" no longer means ready.

---

## Problem 3: instrumentation and setup mistakes block the whole queue

Bad instrumentation and incorrect experiment setup have always been expensive. If exposure events do not fire, variants are assigned incorrectly, eligibility is misconfigured, or the primary metric cannot be trusted, the experiment may need to restart. In a long experiment queue, that cost multiplies.

Restarting one experiment does not only delay that experiment. It keeps occupying the same users, metrics, and product surface, so everything behind it also waits longer. A two-week instrumentation mistake can create months of combined delay across the queue.

This changes how teams should think about data collection. Instrumentation is not tooling added after the feature is complete. It is part of the feature's correctness.

A technical design should explain not only what the user sees, but also:

- How users are assigned to each variant
- When exposure is recorded
- What the primary metric means
- Which guardrail metrics could stop the experiment
- How eligibility and exclusions work
- How the team will verify that the data is flowing correctly
- What happens if instrumentation partially fails

These questions deserve the same design and code-review attention as the user-facing implementation. When experimentation capacity is scarce, spending a small amount of time validating data before launch is much cheaper than discovering a problem after several weeks of traffic.

---

## Treat experiments as a pipeline

The most useful change is to stop treating experiments as independent projects and start treating them as one shared pipeline.

The tool itself does not matter very much. A team could use its existing project-management system, a spreadsheet, or a custom dashboard. The important part is having a shared view of the scarce resources each experiment consumes.

For each experiment, I would track:

- **Owner:** Who is responsible for the experiment through rollout and cleanup?
- **Status/Lifecycle:** Is it being designed, implemented, validated, queued, running, or analyzed?
- **Affected surfaces:** Which screens, flows, APIs, or user journeys does it change?
- **Target population:** Which users are eligible, and does another experiment need the same population?
- **Primary, secondary, and guardrail metrics:** What decision will the data support, and what could make the rollout unsafe?
- **Expected duration:** How long will it need to collect useful data?
- **Dependencies and conflicts:** What must launch first, and what cannot run at the same time?
- **Last validation date:** When did someone last confirm that its assumptions and instrumentation were still valid?
- **Feature-flag cleanup:** When will the flag and losing variant be removed?

This makes conflicts visible before launch. It also allows the company to prioritize experiments as a portfolio. The queue should not automatically be first in, first out. A low-impact experiment that takes three months may not deserve to block a high-impact experiment that can answer an urgent question in two weeks.

For dependencies and conflicts, an AI companion could help flag issues early. At project kickoff—and periodically afterward—the bot could compare structured fields across active and queued experiments. If two projects target the same surface, population, or metrics, it could alert the directly responsible individual (DRI) for each project to a potential conflict.

The bot does not get to decide whether two experiments can run together. Its job is to surface connections that are easy for individual project teams to miss. The owners still review the context and decide whether to sequence the experiments, redesign one of them, or run them as mutually exclusive tests.

The goal is to make the constraint visible. Teams already plan engineering capacity carefully. Experimentation capacity deserves the same attention.

---

## Add a pre-launch revalidation step

For an experiment that launches immediately after implementation, the final quality check may be enough. For one that has waited several months, it is not.

Before launch, the project team should briefly re-review the experiment as if it had just been proposed. I would make this an explicit pipeline step rather than relying on someone to remember it.

The review should ask:

1. **Is the hypothesis still useful?** The product strategy or user problem may have changed while the project waited.
2. **Is the control still the real control?** Another project may have changed the existing experience.
3. **Is the target population still reachable?** Eligibility, permissions, platforms, or rollout states may have changed.
4. **Are the variants still compatible with the current product?** Designs, APIs, and adjacent flows may have moved.
5. **Does the instrumentation still answer the intended question?** Events and metric definitions may have changed.
6. **Does this experiment conflict with anything running or queued?** The latest pipeline state matters more than the state from implementation time.

This does not need to become another month-long review. For most projects, it can be a short meeting and a focused test pass. The important part is acknowledging that readiness expires.

---

## Hot take: not every question needs an A/B test

<img src="/assets/images/hot-take-elmo-fire.gif" alt="Elmo celebrating dramatically in front of a wall of fire" width="440" height="300" loading="lazy" decoding="async">

When experiment traffic is abundant, teams can afford to test many decisions. When it is scarce, choosing what **not** to test becomes part of good product judgment.

Some questions can be answered with usability testing, customer interviews, dogfooding, staged rollouts, operational metrics, or a reversible product decision. These methods do not replace controlled experiments when causality matters, but they can prevent the experiment queue from becoming the default destination for every uncertainty.

I would start treating eligible user traffic as an expensive resource that requires planning. Reserve the most expensive A/B tests for decisions that are both important and genuinely uncertain. If a change is cheap to reverse, has a clear user benefit, and can be monitored safely after rollout, making a decision may be better than waiting months for statistical confidence. On the other hand, a change to pricing, retention, or a critical user journey may be worth the traffic it consumes.

The question is not "Can we test this?" It is:

> **Is this the best use of our limited capacity to learn?**

AI makes this prioritization more important. When implementation was expensive, engineering cost naturally limited how many ideas became experiments. As implementation becomes cheaper, teams can produce far more testable ideas than their users can evaluate. Without a deliberate filter, the queue absorbs the difference.

---

## Optimize for learning throughput

AI is changing software development. A small team can now prototype and implement at a speed that would have required a much larger organization only a few years ago. That is exciting, and I do not want teams to slow down just to make the old process feel comfortable.

But faster code does not automatically create faster product learning.

If the rate of development exceeds the rate of experimentation, more work in progress is not more progress. It is more code waiting behind flags, more assumptions becoming stale, more overlapping surfaces, and a larger cost when data collection goes wrong.

The answer is not to abandon experiments. It is to treat them as a limited, shared production system:

- Make the queue and its conflicts visible
- Revalidate experiments immediately before launch
- Treat instrumentation as part of feature correctness
- Treat eligible user traffic as a shared, limited resource
- Use non-experimental methods when they can answer the question
- Prioritize the experiments that produce the most valuable learning

AI can help us ship faster than ever. Our next challenge is making sure we can still learn fast enough to know what deserves to stay.
