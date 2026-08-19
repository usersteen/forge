# Forge Source Of Truth

Last updated: 2026-08-19
Status: Draft for first public launch

## Purpose

This document is the canonical messaging and product-positioning reference for Forge.

Use it to keep the following in sync:

- landing page
- README
- in-app welcome flow
- info panel (the Guide)
- GitHub release copy

The guided tour was retired in August 2026 (archived at `archive/guided-tour/`); the Guide's Overview tab now carries its job.

This is not a changelog and not a feature backlog. It defines what Forge is, how it should feel, what it should claim publicly, and how each surface should express that truth.

## Brand Core

### Product idea

Forge is a desktop workstation for parallel AI coding.

It is not primarily about "managing agents." It is about giving the user a command surface that feels powerful, legible, and alive while they work across multiple coding terminals.

### Player fantasy

Your computer becomes a code forge.

You are not buried in terminals or babysitting tools. You are seated at a command station, moving between active workstreams with clarity and control. The interface supports intensity without chaos. It rewards engagement with atmosphere, motion, and heat, but it does not pressure the user with overt productivity mechanics.

Forge should make the user feel:

- in command
- oriented
- powerful
- focused
- rewarded for staying in flow

### Emotional promise

Forge turns parallel AI coding into a crafted workstation experience.

### Practical promise

Forge helps you run multiple AI coding terminals in parallel, organize them by project, see which ones need attention, and stay in flow without losing context.

### What Forge is not

Forge is not:

- a generic agent dashboard
- a productivity timer
- a project management tool
- a full IDE
- a chat wrapper pretending to be a terminal
- a punishing gamification system

## Positioning

### Primary positioning statement

Forge is a desktop command workstation for parallel AI coding.

### Strategic differentiation

Other products in this category often lead with orchestration, monitoring, or feature breadth.

Forge should lead with experience.

The point is not just that you can run multiple coding agents. The point is that Forge makes parallel AI coding feel deliberate, readable, and powerful. It gives the user a workstation identity, not just a utility layer.

### Positioning summary

Forge wins on:

- experiential quality
- strong emotional identity
- terminal-first command feel
- ambient reward systems that reinforce focus

Forge does not need to win by claiming the widest feature set.

## Heat Philosophy

### Canonical meaning of heat

Heat is an ambient reward system.

It reflects active engagement and carries the user deeper into a focus state. As the user responds to waiting work and keeps momentum, the interface warms up. The reward is atmospheric: glow, motion, color, and presence.

### What heat is not

Heat is not:

- a countdown
- a visible score
- a punishment mechanic
- stress-inducing urgency
- a productivity metric for external judgment

### Messaging guidance for heat

When describing heat:

- describe it as atmosphere, momentum, rhythm, or reward
- connect it to flow state
- emphasize that it is ambient and non-punishing

Do not describe heat as:

- pressure
- urgency
- performance scoring
- gamified accountability

## Launch Truth

### Core launch story

Forge is ready to launch as a focused workstation for parallel AI coding.

The launch story is not "everything for everyone." It is a clear operating model with a distinctive feel.

### Core launch features

These are the first-class launch features. They should be the backbone of public messaging.

- Project-based workspace organization
- Multiple terminal tabs per project
- First-class Claude Code and Codex tab creation
- Server tabs for long-running processes
- Automatic terminal status detection
- Status visibility across tabs and projects
- Repo binding and project explorer
- Side-by-side document viewing
- Markdown editing in the document pane
- Heat-based visual feedback
- Theme system
- Audio alerts for waiting tabs
- Session persistence across restarts

### Secondary launch features

These can be mentioned, but should not dominate top-level messaging.

- keyboard shortcuts
- favorite repos
- configurable sound volume
- configurable heat timing
- project menu detail modes
- theme-specific particle behavior

### Current limitations

These are acceptable to acknowledge in practical surfaces like the README.

- Forge is a focused workstation, not a full IDE
- Onboarding and launch messaging are still being tightened
- Feature depth is intentionally narrower than some broader orchestration tools

Do not frame these limitations apologetically. State them plainly.

## Canonical Product Language

### Approved short descriptors

Use these often:

- desktop command workstation
- workstation for parallel AI coding
- terminal-first workspace
- code forge
- command surface
- flow-state workstation

### Approved practical descriptors

Use these when clarity matters:

- project-based terminal workspace
- multiple AI coding terminals in parallel
- automatic status detection
- server tabs for long-running processes
- repo browser and markdown editor
- session persistence

### Terms to prefer

- project
- tab
- server tab
- waiting
- working
- idle
- heat
- theme
- repo
- document pane

### Terms to avoid

Avoid these unless there is a very specific reason:

- agent manager
- agent dashboard
- monitoring tool
- productivity tool
- productivity timer
- KPI
- operator cockpit
- swarm control center
- gamification engine

### Naming canon

These names must stay consistent everywhere:

- Forge
- Claude Code
- Codex
- Dev (tab type; "Server Terminal" in the tab context menu)
- Design (tab type; localhost preview with element comments)
- Blank
- Forge theme
- Frost theme
- Void theme
- Spore theme

Do not alternate `Ice/Frost` or `Grass/Spore` across surfaces — the shipped labels are Frost and Spore.

## Messaging Hierarchy

### 1-line pitch

Forge is a desktop command workstation for parallel AI coding.

### 2-line pitch

Forge is a desktop command workstation for parallel AI coding.
Run multiple AI coding terminals side by side, see what needs attention, and stay in flow inside a workspace that feels crafted and alive.

### Emotional pitch

Forge turns your computer into a code forge: a command workstation where parallel AI coding feels focused, powerful, and alive.

### Practical pitch

Forge helps you run Claude Code, Codex, server processes, and plain terminals across multiple projects with automatic status detection, repo context, markdown editing, themes, alerts, and session persistence.

## Hero Line Candidates

These are approved options for homepage and launch exploration.

### Strong candidates

- Your computer, turned into a code forge.
- A command workstation for parallel AI coding.
- Parallel AI coding, with command and atmosphere.
- Run hot. Stay oriented.

### Supporting subhead direction

Support copy should ground the emotional line with practical truth:

- Run Claude Code, Codex, server processes, and plain terminals across multiple projects. See what is waiting, what is working, and stay in flow without losing context.

## Surface Rules

Each touchpoint has a different job. Do not make every surface say the same thing in the same way.

### Landing page

Job:

- sell the feeling
- define the category on Forge's terms
- make the workstation fantasy concrete

Rules:

- lead emotional first
- prove the feeling with practical product behavior
- keep launch scope tight
- do not oversell breadth

Should emphasize:

- command
- flow
- heat as ambient reward
- terminal-first orientation

### README

Job:

- explain clearly what Forge does
- help someone install it and decide whether it fits their workflow

Rules:

- lead practical first, with a hint of brand voice
- keep feature descriptions concrete
- acknowledge limitations without apology

### Welcome flow

Job:

- orient a first-time user
- get them to first success quickly

Rules:

- less brand lore, more immediate setup
- explain the mental model in one breath
- point toward first useful action

The welcome flow should answer:

- what Forge is
- what a project is
- what a tab is
- what to do first

### Info panel (the Guide)

Job:

- explain the operating model
- serve as the compact in-app reference

Rules:

- practical and structured
- no vague marketing lines
- only mention things the user can find in the app right now

Structure (as shipped): Overview (brand band, one-line description, the model — Project / Tab / Status / Heat — and three first steps) · Projects & Tabs · Status & Alerts · Heat & Themes · Shortcuts. Every section is key/value rows or a small legend; no long prose.

### Guided tour (retired)

The overlay tour is archived, not deleted. If it returns, its rules are: explain visible UI only, keep copy short, do not carry brand positioning burden.

### GitHub release notes

Job:

- explain what changed in this release

Rules:

- release notes are deltas, not the core product story
- do not reintroduce conflicting positioning

## Tone

### Desired tone

- emotionally charged but controlled
- confident
- crafted
- practical beneath the surface
- intense without being theatrical

### Tone boundaries

Do:

- write with precision
- use short, sharp statements
- let the product feel intentional
- make emotion serve clarity

Do not:

- sound like a generic SaaS tool
- sound like a game trailer
- over-explain the metaphor
- make claims broader than the current product

## Copy Tests

Any new public-facing copy should pass these tests:

### 1. Forge test

Could this line belong to any generic agent tool?

If yes, it is too weak.

### 2. Truth test

Can a user verify this claim in the current product?

If not, cut it or soften it.

### 3. Role test

Does this surface say what its specific surface is supposed to say?

If the welcome modal is trying to do the landing page's job, or the guided tour is trying to do the README's job, the copy is wrong even if the words are good.

### 4. Heat test

Does the language describe heat as reward and atmosphere rather than pressure and judgment?

If not, rewrite it.

## Draft Canonical Description

Use this as the default reference paragraph until replaced.

Forge is a desktop command workstation for parallel AI coding. It helps you run multiple coding terminals across projects, see which ones are working or waiting, separate long-running server processes, and stay in flow inside a workspace that feels crafted and alive. The heat system adds ambient reward, not pressure: as you stay engaged, the interface warms up and the workstation comes to life.

## Next Execution Order

After this document is approved, update surfaces in this order:

1. landing page
2. README
3. welcome flow
4. info panel (the Guide)

This order matters because the landing page and README define the public and practical story; the in-app surfaces should then inherit the same language.
