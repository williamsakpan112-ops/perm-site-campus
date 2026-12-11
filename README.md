# PERM SITE CAMPUS (flat version)
All files sit in one folder, so nothing needs sub-folders.

## Upload to GitHub (no software)
1. On github.com click **+ -> New repository**, name it `perm-site-campus`, choose **Public**, create it.
2. Click **uploading an existing file**.
3. Unzip this package. Open the folder and press Ctrl+A to select ALL files (there are about 26, including `.nojekyll` if your computer shows hidden files). Drag them into the GitHub page.
4. Wait for every upload bar to finish, then click **Commit changes**.
5. **Settings -> Pages -> Deploy from a branch -> main -> / (root) -> Save**.
6. After 1-2 minutes open `https://YOUR-USERNAME.github.io/perm-site-campus/`

Check that the repository file list shows `index.html`, `style.css`, `main.js`, `three.module.min.js` and the other `.js` files.

## Run on your computer
`python3 -m http.server 8000` in this folder, then open http://localhost:8000

## New in this version
- Blocky Minecraft-style people, cars and trees.
- Every building is a walkable 3D room. Walk in with **E** (or the Use button on phones), walk to the bed or counter and press **E** again to use it. Walk to the red door mat and press **E** to leave.
- Music plays after your first tap or key press. Press **M** to mute.
- Sleeping: in your hostel room walk to the bed and press **E**, choose Nap or Sleep until morning. Your character walks to the bed, lies down, the clock runs, and you wake up standing beside it.
