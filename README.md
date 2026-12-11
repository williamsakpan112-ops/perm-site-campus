# PERM SITE CAMPUS
**Your Campus. Your Struggle. Your Story.**

A 3D Nigerian university-life simulation inspired by the University of Uyo, Permanent Site.
Built with Three.js, plain JavaScript, HTML and CSS. No build step and no server code.

## Play it on your computer
Browsers will not run ES modules from a file you double-click, so serve the folder:

```
python3 -m http.server 8000
```
Then open http://localhost:8000

## Put it online (GitHub Pages)
1. Create a free GitHub account and a new **public** repository, for example `perm-site-campus`.
2. Upload everything in this folder to the repository (drag and drop works). Keep the folder structure.
3. In the repository go to **Settings -> Pages**. Under *Build and deployment* choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
4. After a minute your game is live at `https://YOUR-NAME.github.io/perm-site-campus/`.

## Put it in your Blogger site
**With the CampusVault template:** open *Theme -> Edit HTML*, search for `GAME_URL` and paste your game address between the quotes. A **Play** link, a homepage banner and a game page appear automatically.

**On any Blogger page or post:** use the HTML view and paste this (change the address):
```html
<div style="position:relative;width:100%;height:80vh;min-height:420px;max-height:760px">
  <iframe src="https://YOUR-NAME.github.io/perm-site-campus/" title="PERM SITE CAMPUS"
          allow="fullscreen" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>
</div>
```
Add `?site=https://yourblog.blogspot.com` to the game address if you want the in-game phone to link to your CampusVault resources.

## How to play
- **Move** W A S D or arrows. **Run** Shift. **Look** drag the mouse. **Use / talk** E. **Phone** P. **Menu** Esc.
- On a phone: left thumb stick to move, drag the right side to look, tap the big button to use places and people.
- Pay fees and register at the **Admin Block**, pay hostel rent, be at the **Lecture Theatres** on time, study, eat, sleep, fetch water and watch your money.
- Pick a starting difficulty: **Easy** (comfortable), **Normal**, **Hard**, **Survival**.
- Progress saves in your browser (autosave each morning, on pause and when you leave).

## What is in this version (0.3)
- 3D campus with roads, 15 buildings, trees, lamps (only some work), potholes, flooding, a football pitch, borehole, keke park and bus stops.
- Day and night, rain and flooding, power cuts and water shortages that depend on your hostel and difficulty.
- Regular and VIP hostels: water drum, cooking, bathing, cleaning, charging, roommate, rent, generator, locked rooms for unpaid rent, random hostel events.
- 26 NPCs with daily routines (students, lecturers, security, cleaner, vendor). Poor students walk and queue for water, rich students drive.
- Full academic loop from 100L to graduation: registration, timetable, lectures with seven lecturer personalities, assignments, CA tests, practicals (a different mini-game for each of 12 departments), exams, results, GPA and CGPA, carry-overs and degree classes.
- Economy in Naira: cash, bank, allowance (can be late), school fees (part payment allowed), rent, loans, food, transport, hustles and dynamic tasks.
- Smartphone: home, messages, timetable, portal, tasks, bank, campus map and links to CampusVault.
- Keke and shuttle rides between places.

## Roadmap (not built yet)
Careers beyond student (lecturer, security, vendor, business owner, VC), owning cars and driving, student union elections, sound, GLB models, hostel interiors as walkable 3D rooms (rooms are menus today).

## Files
```
index.html            page
css/style.css         look
js/main.js            start-up and main loop
js/game.js            clock, needs, semesters, lectures, exams
js/academic.js        courses, timetable, grading
js/hostel.js          hostel life
js/actions.js         what each place does
js/events.js          random events
js/missions.js        tasks
js/world.js models.js player.js npc.js vehicles.js weather.js input.js   3D
js/ui.js smartphone.js save-system.js nav.js data.js state.js util.js
js/vendor/three.module.min.js   Three.js r160 (MIT licence)
tests/                headless tests (npm install, then npm test)
```

## Tests
`npm install` then `npm test` runs the simulation bots, the NPC check and a simulated-browser smoke test.
