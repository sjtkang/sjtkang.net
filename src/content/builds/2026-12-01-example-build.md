---
title: Example build (copy me)
draft: true
date: 2026-12-01
status: in progress
category: robotics
phase: prototype
summary: One line on what it is and why you built it. This shows on the cards and at the top of the log.
chips:
  - ESP32
  - N20 gear motors
cover: ""
cover_caption: ""
tldr: Three lines. What works today, what doesn't yet, and the single most useful thing you learned.
repo: https://github.com/your-name/your-repo
time_sunk: 12 hrs
budget: $40
log:
  - date: 2026-12-01
    title: "First light"
    text: What you did, what you expected, what actually happened.
  - date: 2026-12-04
    title: "Firmware"
    text: |
      What the code does and the one tricky part.

      ```
      $ pio run -t upload
      > Success
      ```
  - date: 2026-12-06
    title: "The thing that broke"
    broke: true
    text: The failure, how you found it, how long it took.
files:
  - label: schematic.pdf
    file: ""
---

## the problem

Why this exists. The situation, the itch, or the assignment, and why existing solutions didn't fit.

- Goal 1, measurable: a speed, a range, a runtime
- Goal 2
- Stretch goal

## design

How the system fits together: inputs, the brain, outputs, power. Keep it to the decisions a future you would want explained.

> Chose **A** over **B** because of a reason.

## what broke

| Symptom | Cause | Fix |
| --- | --- | --- |
| What you saw | What it actually was | What you changed |

## parts

| Role | Part | Qty | Notes |
| --- | --- | --- | --- |
| Brain | ESP32 dev board | 1 | why this one |
| Motion | N20 gear motor | 2 | note |

## lessons & next

- Lesson 1
- Next step 1
