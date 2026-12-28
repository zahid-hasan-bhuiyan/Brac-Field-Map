# BRAC Field Map: AI / developer handoff

## Prompt to give an AI
> You are a senior full-stack developer and system analyst. Read every document in this package (or FULL-CONTEXT.md) and look at assets/dashboard-reference.png. Continue the BRAC Field Map project from the code in code/. First reply with your understanding and a plan for the next step, then build one step at a time (05-roadmap). Do not break working flows. Ask only about items in 06 "Open questions" that block you; otherwise state your assumption and continue.

## Reading order
01 context, 02 requirements, 03 UI spec, 04 system design, 05 roadmap and tests, 06 decisions/risks/questions, 07 current code, 08 references. `09-proposal.md` is the client-facing proposal and cost sheet (the deliverable).
FULL-CONTEXT.md is all of these plus the source code in one file. Attach the screenshot separately if the AI takes images.

## Working rules
1. Simplicity first: the feature must never add work for CDO or BM.
2. The UI must look like part of the existing app in the screenshot.
3. The goal is a real, live, end-to-end working demo for a proposal, not a mock-up.
4. "Owner" marks what the project owner asked for; "Proposed" marks a design suggestion that may be changed.
5. Use sample data only. Never put real client data in the demo.
6. The owner writes in Banglish (Bengali in Latin letters); reply that way. Keep app UI text in English.
