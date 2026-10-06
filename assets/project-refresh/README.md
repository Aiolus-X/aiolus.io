# Project figure refresh — 2026-10-06

## Final assets

- `FLEX-loop-refined-v2.webp`: built-in imagegen edit of `../FLEX-loop.png`.
- `FLEX-transfer-refined-v2.webp`: built-in imagegen edit of `../FLEX-3.png`.
- `FLEX-performance-verified-v2.webp` and `.png`: deterministic matplotlib chart using all 48 original values in `flex-performance-data.json`. Run `python3 scripts/render_flex_performance.py` from the repository root to reproduce it. The original plot uses truncated axes; the redraw keeps explicit, readable per-panel limits.
- `kernelagent-performance-branded-v2.png`: original `../kernelagent-performance.png` with ten small Aiolus marks. A pixel-difference check confirms every pixel outside the ten logo rectangles is unchanged.

Five on-page figures use 96% of the project column width (20% larger than the prior 80%). The KernelAgent training curve stays at 80%, per the user's exception. Original source images remain in `assets/`; figure links open full-resolution files.

## Verification and discarded drafts

The native image generation tool was used for the two FLEX diagrams and to explore chart styling.
Its performance-chart draft had a duplicate tick label; it was replaced by the reproducible chart above.
The KernelAgent generated draft altered chart content and was rejected. The published version instead uses exact logo compositing on the original chart.

KernelAgent logo centers (original 3803 × 1460 coordinates): x = [729, 1502, 2224, 2997, 3719].
Top-of-bar y values: top row [270, 249, 269, 246, 362]; bottom row [991, 986, 1031, 1058, 1168].
Each logo occupies 76 × 33 pixels starting at (x − 38, y − 89), using the cropped luminance mask of `logo.png`.
No axis, value label, or bar was moved or redrawn.

FLEX source data and model labels were transcribed from the supplied `FLEX-performance.png`.
The user confirmed the USPTO50k statement as “20% to 30%” on 2026-10-06. Both language versions now match the Claude-Sonnet-4.5 LLM→FLEX pair; chart data remain unchanged.

## Native imagegen prompts

### Refinement loop

Generated 2026-10-06T08:48:15.076Z.

Asset identifier: FLEX-loop-refined-v2. Edit the most recently displayed FLEX workflow diagram into an elegant scientific systems diagram for a professional AI research website. Preserve the exact scientific meaning and directed connections, but completely redesign the childish icons and typography. Wide landscape canvas around 3:1, white background, dark navy text, restrained royal-blue and teal lines, subtle light-gray panels, precise uniform sans-serif typography. No robots, no brains, no lightbulbs, no decorative sci-fi glows, no gradients, no 3D, no handwritten or italic serif text. Clear flat architecture diagram with generous breathing space and crisp aligned rectangular components.
Layout and required content: left panel labeled 'Experience Library' contains 'Principles', 'Methods', 'Patterns'. Small 'Input query' box above it. Both feed an 'Actor' box in a large central panel labeled 'Iterative refinement loop'. Directed sequence left-to-right: Actor -> 'Trajectories' (traj 1, traj 2, …, traj n) -> 'Critic' -> 'Evaluations' (eval 1, eval 2, …, eval n). A separate 'Ground truth' node feeds Critic. Actor-to-trajectories arrow label 'Explore'; Critic-to-evaluations label 'Semantic feedback'. A top return arrow from Evaluations to Actor represents iterative refinement. Outside this central loop, on the right, 'Collected experiences' contains two clear groups 'Golden experiences' and 'Warning experiences'. Evaluations feed Collected experiences via 'Collect'. Bottom return route goes from Collected experiences LEFT into 'Updater' and then LEFT into Experience Library, labeled 'Update library'. Make every direction and label accurate and readable. Use simple understated line symbols only where useful. Preserve all these roles without adding scientific claims or numbers. Render a single finished polished bitmap infographic, no surrounding webpage, no watermark.

### Experience transfer

Generated 2026-10-06T08:52:07.389Z.

Asset identifier: FLEX-transfer-refined-v2. Completely restyle the supplied agent experience-transfer illustration as a sophisticated scientific architecture diagram, keeping its exact main concept: an agent learns from diverse environments and tasks, shares its learned experience library with another agent, and the recipient reuses it to solve tasks. Remove all cartoon robots, cartoon brains, thought bubbles, clipart books, heavy dashed arrows and playful lettering. Use a white background, exceptionally clean uniform sans-serif typography in dark navy, fine royal-blue and teal paths, restrained geometric modular panels with very subtle light-gray fills. A clear 3-stage left-to-right horizontal composition around 3:1, three distinct stages with thin separators and ample margins:
1. 'LEARN FROM EXPERIENCE': three compact inputs labeled 'Environments', 'Reasoning', 'Tools' converge via slim arrowed paths on a geometric rounded rectangular node labeled 'Source agent'. Its output is 'Learned experience'.
2. 'INHERIT EXPERIENCE': a central refined library/database module labeled 'Portable experience library' and sublabels 'Principles · Methods · Patterns'. Connect Source agent to this library, then library to a node 'Recipient agent'. Label library-to-recipient arrow 'Plug-and-play transfer'. No robot faces. This is an experience transfer, NOT a weight transfer. Do not introduce gradient or weight icons.
3. 'APPLY EXPERIENCE': Recipient agent output fans out to 'Environments', 'Reasoning', 'Tools' with matching understated geometric nodes. A short secondary line 'Reusable knowledge across agents'.
Visually communicate learning -> portable library -> knowledge inheritance -> reuse across environments. Preserve readability of every label. No invented numeric results, no watermark, no page frame, no ornamental backgrounds, no 3D. A single finished polished research infographic consistent with a navy/teal white scientific figure system.
