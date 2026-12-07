---
title: "Better testing for better software"
summary: |
  In recent months I've been preoccupied with software testing. I've spoken about this at internal Canonical events, and more recently in public at the Ubuntu Summit. The basis of my preoccupation is that despite the billions of lines of testing code that exists, many new bugs are found every day.

  Despite early indications, I think there is an increasing movement toward very rigorous engineering with agents, and I believe that more rigorous testing methodologies will be foundational in getting us there.
tags:
  - Blog
  - Testing
  - Distributed Systems
  - AI
  - Ubuntu
  - Canonical
layout: post
cover: cover.webp
coverAlt: |
  A spring divider on a worn metal disc beside a vernier caliper,
  two micrometers, and a brass-handled scriber.
---

> This article was originally posted [on the Ubuntu Discourse](https://discourse.ubuntu.com/t/better-testing-for-better-software/92889), and is reposted here. I welcome comments and further discussion in that thread.

## Better testing for better software

In recent months I've been preoccupied with software testing. I've spoken about this at internal Canonical events, and more recently in public at the Ubuntu Summit. The basis of my preoccupation is that despite the billions of lines of testing code that exists, many new bugs are found every day.

I'm in a privileged position at Canonical: I'm watching 30+ engineering teams learn and adapt to building with agents. My conclusion, perhaps counter-intuitively to some, is that I believe we will build *better software* with agents than we ever have before.

Three engineers on Canonical's Dqlite team [recently shared](https://discuss.tlapl.us/msg06855.html) two machine-checked safety proofs for Raft in [TLAPS](https://proofs.tlapl.us/doc/web/content/Home.html). Both model replicas communicating by message passing, and the second also covers changes in cluster membership. In the course of writing the [proof](https://github.com/canonical/raft-tla) (which is over 10,000 lines), [the team discovered](https://discourse.ubuntu.com/t/never-gonna-give-proofs-up-never-gonna-let-raft-down/92411) that an existing etcd Raft invariant was false. Proofs were reviewed by a small team of engineers, and some of the refinement proofs were still written by hand, but most of the writing was delegated to agents.

One of the great opportunities that agentic development presents us is to spend less time typing code, and if we spend less time typing code, I'd like us to spend more time thinking, collaborating and asking questions about what performance and correctness means for our software, even when things go wrong.

Agents can dramatically lower the barrier to entry for more effective testing techniques, but that doesn't mean it's going to be easy…

## Traditional testing techniques

In my [opening remarks](https://www.youtube.com/watch?v=p5U_ZAoT_qw) at the Ubuntu Summit 26.10, I presented the slide below. The premise is that most developers (myself included) have been living in a world of unit tests, integration tests and end-to-end (E2E) tests:

[![Traditional testing plotted by difficulty and reward: unit, integration, then end-to-end tests.](traditional-testing.webp)](traditional-testing.webp)

In my experience, these three are pretty well understood by engineers across the industry. Unit tests are meant to execute fast \- testing small, isolated parts of the codebase. They often end up relying on [dependency injection](https://en.wikipedia.org/wiki/Dependency_injection) or [mocking](https://en.wikipedia.org/wiki/Mock_object) when the code relies upon external services or entities, and it is there that unit tests often become imprecise or difficult to reason about.

Integration tests and E2E tests are something of an antidote to this problem. They often trade mocks for simpler versions of real production services: you might run an actual PostgreSQL container in your testing pipeline rather than a mocked database connection. E2E tests are intended to exercise code from the perspective of the user \- simulating real interactions and proving that certain use-cases succeed.

This is of course a bit of a simplification. I've seen very comprehensive test suites employing these techniques, but as test suites grow \- tests are added for specific regressions or features \- they also become hard to maintain, and often slow and expensive to run.

Suppose I have an integration test that writes a value to a database, restarts the database and checks that the value is still there. The important property is that once the database acknowledges a write, I should be able to recover it after a crash. How many places could that crash happen, and what state might the database be in when the crash happens? Moreover, how many of those combinations am I likely to accurately enumerate while writing the tests?

## Contemporary testing techniques

I would certainly struggle to enumerate every test-worthy sequence, but I can certainly articulate what I expect to find when the database process is restarted: if a write was acknowledged prior to the process crashing, that write should persist when the process is restarted. Given such a property, a test runner can try many different test sequences to try and find one that fails the property.

I recently attended [BugBash EU](https://gotocph.com/2026/pages/bug-bash-eu), where I heard a talk on this very topic. The speaker characterised the three pillars of testing for the modern era as "Properties, Simulations and Proofs". This is an excellent framing, and I'd only modify it for my own purposes by adding "Model-based Tests" to the list \- as an intermediate between simulations and proofs:

[![Difficulty and reward rise from traditional tests through property tests, simulation, model tests and proofs.](contemporary-testing.webp)](contemporary-testing.webp)

The slide illustrates what I have seen from teams who adopt these frameworks: getting to the point where model tests and proofs are part of a team's daily work is an incredibly high bar to meet, and often proofs only apply to the most critical parts of the code, but the teams who get there are often those writing the highest quality software.

### Property-Based Testing

According to [Antithesis](https://antithesis.com/docs/resources/property_based_testing/):

> Property-based testing (PBT) is an approach to software testing where you describe the properties that should always be true of your software, and then check them against many generated inputs. It finds the failures you didn’t anticipate, so you can take on complex projects with confidence.

To get started with property-based testing, you must first think about the constraints and shapes of your inputs and outputs: what are the upper and lower bounds of an integer? Are negative numbers allowed? How should the output be sorted? What's the maximum length of the field? How are elements added to the collection? Once answered, properties can be reduced to simple statements such as "adding an element to a set should not result in duplicates".

Once these questions have been answered, you'll generally work with a property testing library to implement "generators" which can be seeded to generate pseudorandom valid test cases automatically, up to a defined number of iterations.

<details><summary>Isn't this the same as fuzzing?</summary>

Property-based testing is similar to fuzzing, though the goals are subtly different. Fuzzers are usually long-running processes that target specific paths through code. Fuzzing has been used to great effect in finding security issues at scale through initiatives like [oss-fuzz](https://github.com/google/oss-fuzz).

A fuzzer can search for an input that falsifies a property, and a good property can describe how invalid input must be rejected. For a parser, you might state a property that a malformed input produces an error without crashing, and a fuzzer can search for an input which disproves that property.

</details>

The benefit of property-based testing is that it forces us to have a better mental model of what we're trying to achieve, and then look for counter-examples, exposing implicit assumptions and uncovering hidden edge cases.

The drawbacks are that depending on the number of iterations you choose, your tests will often run slower, and writing "good generators" can be a tough skill to master.

I've been impressed with [Hegel](https://hegel.dev/intro/getting-started), which provides bindings for most popular languages and some [agent skills](https://github.com/hegeldev/hegel-skill) for creating tests in your project, which is a neat way to get hands-on quickly. Some of my colleagues have also previously enjoyed [Hypothesis](https://hypothesis.readthedocs.io/en/latest/) for Python, which was from the same authors as Hegel.

### Deterministic Simulation Testing

Deterministic Simulation Testing (DST) was [demonstrated publicly](https://www.youtube.com/watch?v=4fFDFbi3toc&t=230s) at the [Strange Loop](https://www.thestrangeloop.com/index.html) conference in 2014 by [Will Wilson](https://www.linkedin.com/in/will-wilson-330276112/) for [FoundationDB](https://www.foundationdb.org/). It appears both the FoundationDB team, and a team at Amazon Web Services had been working independently in parallel on similar ideas since around 2010, and published papers in [2015](https://dl.acm.org/doi/epdf/10.1145/2699417) and in [2025](https://dl.acm.org/doi/epdf/10.1145/3729175) covering the various ways they employ formal methods.

Deterministic simulation testing often implies building software such that all non-deterministic components are externalised or pluggable \- including the clock source, random number generation, I/O, etc. DST systems often run the entire simulated system inside a single-threaded event loop such that operating system scheduling can't reintroduce non-determinism.

Because the clock source is external it can also be manipulated: simulation testing platforms can compress days or weeks of testing time into hours or minutes by forcing the clock to run faster, while continuously injecting faults into the system (such as packet loss, slow or failed disk writes or node crashes). When the simulator controls scheduling, time and randomness, rerunning a test with the same seed reproduces the failure (hence "deterministic simulation").

This is very hard to retrofit to your software. FoundationDB was designed this way from day one, and other projects have followed suit since:

- [TigerBeetle](https://tigerbeetle.com/), a financial transactions database, has a [built-in, protocol-aware testing tool](https://tigerbeetle.com/blog/2026-08-20-protocol-aware-dst/) called [VOPR](https://github.com/tigerbeetle/tigerbeetle/blob/37b33a2a926db6ab88c14db9ec5bca95828339a1/src/vopr.zig).
- Dropbox [tested their core sync logic](https://dropbox.tech/infrastructure/-testing-our-new-sync-engine) using a combination of simulation testing and model-checking
- [FrostDB](https://github.com/polarsignals/frostdb) from Polar Signals [used DST in both Go and Rust implementations](https://www.polarsignals.com/blog/posts/2025/07/08/dst-rust). The team retrofitted DST to their Go implementation, and found data loss and duplication bugs prior to their Rust rewrite.

For existing software that was not engineered from the ground-up for DST, [Antithesis](https://antithesis.com/) provides a platform that conducts more "generic" simulation testing, allowing you to get many of the benefits of the approach, without needing to completely re-engineer your software.

Canonical is partnering with Antithesis to test the next-generation [Dqlite](https://canonical.com/dqlite) and [snapd](https://github.com/canonical/snapd). We're also exploring whether it could help us to explore the state-space of existing software as part of our [collaboration with the University of Bristol](https://jnsgr.uk/2026/08/automating-c-to-rust-translation/).

### Model-based Testing

Model-based testing (MBT) is somewhat more formal. It takes things a step further by focusing on stateful behaviour and using abstract models of a system's expected behaviour. Models can be represented as state machines, transitions and sequences of steps to generate test cases that cover as many (or all) of the transitions in the model.

Much like property-based testing and DST, model-based testing enables much higher coverage of your software, without needing to arduously create numerous test cases that could take weeks or months, and easily miss certain paths through the code.

Of all of the approaches so far, MBT has the steepest learning curve. Designing an accurate abstract model requires deep upfront thought, and where they lean toward formal specifications, it can feel more mathematical than many engineers are used to. Models must also be maintained alongside the production code as the software evolves to remain useful.

Formal models do present significant value, however. In libraries such as [Hypothesis](https://hypothesis.readthedocs.io/en/latest/stateful.html) and [fast-check](https://fast-check.dev/docs/advanced/model-based-testing/), formal models can act as a "[test oracle](https://medium.com/@tylerneely/reliable-systems-series-model-based-property-testing-e89a433b360)", meaning that as the test runner fires random sequences of commands at both the real system and the model, it can check that their states match at every step, and automatically "[shrink](https://www.semanticscholar.org/paper/Model-Based-Shrinking-for-State-Based-Testing-Koopman-Achten/27309d20873e374a4358ca142496a729adca2685)" any failing sequence down to a shorter reproducer for the bug.

MBT is very well suited to testing protocols, databases and distributed systems, and many of the projects mentioned in the DST section combine aspects of PBT, DST and MBT for their testing regime. While you can implement MBT without DST and the reverse, they are more powerful when used together: use PBT to generate inputs, MBT to verify state transitions and DST to inject faults deterministically while the software is exercised.

### Proofs

The most formal of them all\! Proving software refers to using mathematical logic to prove that a program behaves according to a formal specification. Even with the approaches above, it is still possible that certain cases are not covered, whereas a proof establishes a stated property for every case admitted by its assumptions.

There are varying approaches to "proving" software including deductive verification with proof assistants (such as [Lean](https://lean-lang.org/), [Rocq](https://rocq-prover.org/) or [Isabelle](https://isabelle.in.tum.de/)), formal specification and refinement ([TLA+](https://lamport.azurewebsites.net/tla/tla.html)) where specifications define intended system behaviour and state transitions alongside the implementation, and dependently-typed or high-assurance languages which enforce invariants directly in code or specs (such as [SPARK](https://www.adacore.com/videos/introduction-to-formal-verification-with-spark)).

Writing proofs can be more time consuming than writing the code for software itself. The [seL4 microkernel](https://sel4.systems/) is a good example \- it was formally verified for memory and execution integrity guarantees. The functional correctness proof for seL4 [reportedly](https://www.sigops.org/s/conferences/sosp/2009/papers/klein-sosp09.pdf) took roughly 11 person-years (with another 9 for building frameworks and tools), versus 2 person-years for the implementation of the kernel itself.

At the scale of something like a Linux distribution, complete formal proof is (in my opinion) a work of fiction, but it's easy to see how proving certain high-leverage components such as [cryptography libraries](https://github.com/awslabs/aws-lc-verification), or aspects of the boot process could be beneficial to the correctness and attestability of a machine.

Certain languages and tools are more compatible than others. For example, the mapping between Lean and safe, sequential Rust is relatively good, partly because Rust's ownership and borrow checker allow tools to represent imperative Rust functions as clean, pure functional models in Lean.

Both [Tweag](https://tweag.io/blog/2026-09-10-formal-proofs-and-llm/) and [Anthropic](https://www.anthropic.com/research/formal-verification) have also recently written about formal verification with agents.

## What have agents got to do with this?

Agents can't do your thinking for you. You must still be able to reason at a fundamental level about the software you're writing, and how it should behave under different conditions. What's changed is that agents *can* help with writing property generators, adapting code for simulation testing, instrumenting code and generating models, and have proven particularly effective at working with theorem provers like Lean.

In the past, many engineers have been discouraged from some of the more formal aspects of testing, perhaps because the tools have been difficult to work with, or too far removed from their development tools, but I think agents can help bridge both the knowledge and the ergonomic gap and make the benefits available to more software.

## Summary

Despite early indications, I think there is an increasing movement toward very rigorous engineering with agents, and I believe that techniques such as those discussed here will be foundational in getting us there.

Over the coming weeks, we'll be exploring a question with the University of Bristol: can we instrument an existing C program sufficiently to build a model of its observed behaviour, and use that model to test a prospective Rust translation? Should there be differences in behaviour, that would be grounds for investigation. Some behaviour change could be beneficial, such as the removal of previously undefined or unsafe behaviour.

Agents can help us instrument the code, generate test cases and narrow down failures when we're validating against the model. Deciding which behaviour we want to preserve is an engineering and product decision, and exactly the sort of decision I think humans should be spending their time on.
