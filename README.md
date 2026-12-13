# Operation North Pole

A desktop WebGL 2 game for [Advent of Code 2026 Day 1](https://adventofcode.com/2026/day/1), Parts 1 and 2. Puzzle text stays in the browser. Achievements and best score use local storage. The input and answer last until reload.

## Play locally

With Node 22.12+ and npm installed, run `npm ci`, then `npm run dev`. Open the URL printed by Vite. If this checkout already contains dependencies you can also run `node node_modules/vite/bin/vite.js --configLoader native`. Use Chrome, Edge or Firefox with hardware acceleration enabled.

Skip the opening with Escape or Skip. Paste one decimal ID per line or load the example. Save Christmas displays the exact answer immediately. Skip the film to return to it. The solver counts normalized IDs, keeps the four highest (Part 1) or lowest (Part 2) counts to detect ties for third, then multiplies the winning three with BigInt. The sample gives 186276 for Part 1 and 193050 for Part 2. Change parts at the top of the monitor to reuse your input and recalculate an existing result. Nothing is submitted to AoC.

Choose **Abandon responsibilities** to leave the desk. The game captures the mouse automatically. Move the mouse to aim and left-click to throw. Click Resume game after Escape. If capture fails, Resume retries. Open the link in a standalone desktop browser for unlimited turning. Limited aiming is optional and stops at the window boundary. The first snowball stuns an elf for 1.4 seconds and marks them gold on the radar. A second hit knocks them out for 20 seconds. They return farther away and stay peaceful unless hit again. WASD moves, Shift sprints and Space jumps. E talks to nearby elves or enters the workshop. M opens fast travel. Escape releases the mouse and pauses. R returns to the desk from anywhere. P toggles an orbiting photo view. Music starts off. Adjust it in the gear menu or pause menu.

## Northport and Santa’s review

Each enemy snowball costs one of three hearts. Losing all three turns you into a snowman for three seconds. The first two times you thaw in place with full hearts and two seconds of protection. After the third freeze Santa wraps you up and ends the round. Fast travel preserves hearts and freezes. Hitting elves raises the Naughty List level without costing lives. Play again starts a fresh score. Back to desk keeps the puzzle result.

Hit a gift carrier and their parcel drops, bounces and disappears after six seconds. Only the first hit while carrying a present counts. Ten dropped presents in one round also summon Santa. Fast travel keeps the counter.

Press **E** while facing an elf within nine metres to chat. At the workshop door, **E** takes you inside. One speech bubble appears at a time. Couriers, fighting elves and elves who see Santa coming use different dialogue. A stunned or knocked-out elf stops talking.

Follow the lights to the workshop, Northport Express depot, central park or highway. Footprints fade on snow, and the game reduces distant decoration and particle density on slower machines. Solving both parts adds an extra firework display to the departure sequence. Each part counts once per tab session, including example runs. The game remembers which parts ran in session storage without storing the input.

After either ending, Santa issues a stamped review. It covers throws, hits, accuracy, knockouts, lost parcels, freezes, peak Naughty List level, active time, solved parts, score and personal best. Accuracy is shown as a dash if no snowballs were thrown. Fast travel keeps the round totals even when a new local fight starts. Play Again resets the round while retaining the session’s solved parts, achievements and best score.

## Test and deploy


- Run `npm test` for solver and report tests and `npm run build` for type checking and bundling.
- Start `npm run preview -- --host 127.0.0.1`. In another PowerShell window set `$env:URL='http://127.0.0.1:4173/'` and run `npm run smoke -- msedge` or `npm run smoke -- chrome` with the corresponding browser installed. For Firefox run `npx playwright install firefox`, then `npm run smoke -- firefox`. Check screenshots are written in the project root.
- Publish only the contents of `dist` to a static HTTP host. For GitHub Pages use `dist` as the Pages artifact with the index at its root. Relative asset paths support project subdirectories. Opening the HTML via file URL prevents model loading.
- The supplied archives are not needed at runtime. The selected model files live under `public`. The full city and physics engine load separately from the workshop. On slower hardware the game reduces snow, resolution and colour processing. The minimap is schematic and collisions use simplified shapes for buildings and vehicles.
- For the extended Edge test, start the Vite development server and run `npm run polish` in another terminal. It defaults to localhost port 5173. Set `$env:DEV_URL` to override it. The test simulates collisions by injecting helpers into the test browser only. It checks speech, travel, both disciplinary outcomes, restart and returning to the desk. The production bundle contains no test hooks.

## Credits

Northport Winter Ring Highway & Metropolis by the supplied Northport Winter Loop Highway City Kit. Its README allows personal and commercial projects and prohibits reselling or redistributing the raw pack as your own. Holiday props and railway models from Kay Lousberg's KayKit Holiday Bits 1.0 Free. Original procedural elves, workshop and pixel terminal art. Optional synthesized melody adapted from J. Pierpont's [The One Horse Open Sleigh](https://www.loc.gov/item/2023812429/) (Oliver Ditson, 1857). No external recording. Built with Three.js and Rapier. Independent fan project.
