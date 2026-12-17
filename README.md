# Yarra Slalom

Day 17 of Advent of AI Slop. Run a waterski slalom course on Melbourne’s Yarra River, home of the Moomba Masters.

Press **Space** to start the tow and again to stand when the meter reaches green. Hold **← / →** or **A / D** to edge across the wake, and release to centre. Touch players can use the on-screen controls. Clear the entrance gate, six alternating turn buoys, and the exit gate to shorten the rope. A missed buoy, missed gate, or fall ends the run.

The course uses the published slalom dimensions and the 58 km/h open men’s speed. The game starts at that speed cap and models lateral inertia, the tow handle’s arc, and the skier’s reach. Scoring uses whole buoys. Between passes the game skips the boat’s turnaround and presents the next approach in the same camera orientation.

## Sources

- [Moomba Masters](https://www.moombamasters.com.au/) for the Yarra River venue.
- [IWWF Waterski Rules](https://waterskiqld.com/wp-content/uploads/2026/03/IWWF-World-Waterski-Rules-2026-FINAL.pdf), Rule 8, for course geometry and line lengths.
- River, skier, boat, and wake are drawn procedurally in Canvas 2D.

## How it was made

Built with OpenAI Codex (GPT-6) using the Advent of AI Slop template, TypeScript, and Canvas 2D. Total token usage was unavailable in the session.

Run `pnpm install` and `pnpm dev` locally. Use `pnpm build` for the production build.
