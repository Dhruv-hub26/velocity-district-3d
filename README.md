# Velocity District

Velocity District is a single-player 3D racing game that runs in desktop and
mobile browsers with WebGL 2. Choose a car in the 3D showroom, watch or control
its cloth reveal, then drive the Nova Bay Expressway. The game has no account,
backend, or API-key requirement.

## Features

- **Eight playable cars:** four licensed GLB vehicles and four original,
  procedurally built vehicles. Browse with the controls or the vehicle picker,
  and drag to rotate the showroom view.
- **Cloth reveal:** watch the selected car uncovered, scrub the reveal slider,
  or replay the animation.
- **Police showroom:** inspect three original patrol vehicles in 3D. The police
  vehicles are view-only and are not selectable as player cars.
- **Three game modes:**
  - **Sprint:** race three computer-controlled rivals over 3 km.
  - **Pursuit:** finish 3 km while avoiding patrol vehicles; three collisions
    end the run.
  - **Cruise:** practise on the repeating expressway without a finish line.
- **Driving physics:** fixed-step vehicle simulation with acceleration,
  braking, steering, grip, drag, collisions, and a limited NOS boost.
- **Desktop and touch controls:** keyboard controls and on-screen mobile
  controls are provided.
- **Local best times:** winning sprint and pursuit times are stored in the
  browser.

The expressway is a repeating straight road; this is not an open-world or
multi-track game. Vehicle specifications are estimates.

## Technology

- JavaScript ES modules and Three.js (bundled in `vendor/`)
- WebGL 2 for rendering
- Node.js for tests and the production build
- Python 3 for the local static development server

No npm packages need to be installed.

## Requirements

- Node.js 18 or later
- Python 3
- A current desktop or mobile browser with WebGL 2 support

## Install and run

Clone the repository and enter its directory. Then run:

```sh
npm test
npm run build
npm run dev
```

`npm run dev` builds the local garage and serves `.local-preview/` at
[http://127.0.0.1:8080](http://127.0.0.1:8080). Keep the command running while
playing and press Ctrl+C to stop it. If port 8080 is already in use, stop the
other server before starting this one.

Use `npm run preview:public` on port 8081 to check the public lineup in `dist/`.

`npm run build` recreates the production site in `dist/`. `npm test` runs the
automated physics, game-state, showroom, reveal, and production-asset checks.
## Original garage on macOS

Open `Velocity-District-Studio.code-workspace` in Antigravity. Run `./Play.command`
in the project terminal and keep it open. Press Control+C to stop the server.
With all 11 local GLBs in `models/`, this launches the private preview on
127.0.0.1 with eight playable vehicles and three police display models.
Use `node verify-models.js` to check model scale and cloth fit.
Without the complete model set, the launcher uses the public lineup.

Seven files in `models/` have non-commercial licenses. Keep the full archive,
`models/` and `.local-preview/` private. Use the Git-ready source archive for
GitHub and only deploy `dist/` from `npm run build`. The public game uses
four GLB models and seven procedural cars. Check credits.html for attribution.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Browse cars | Left / right arrows | Showroom buttons |
| Rotate showroom car | Drag | Drag |
| Accelerate | W / Up arrow | Hold Gas |
| Brake | S / Down arrow | Hold Brake |
| Steer | A / D or left / right arrows | Hold left / right |
| NOS boost | Hold Shift while accelerating | Hold NOS while accelerating |
| Pause | P or Escape | Pause button |
| Toggle estimated FPS | F | — |

NOS lasts up to five seconds. Use the in-game Controls panel for a quick
reference.

## Project architecture

| Path | Purpose |
| --- | --- |
| `index.html`, `style.css`, `icon.svg` | Responsive showroom, HUD, dialogs, and styling |
| `game.js` | Three.js rendering, vehicle/showroom loading, reveal, traffic, collisions, controls, and game states |
| `physics.js` | Fixed-step vehicle physics and vehicle specifications |
| `custom-vehicles.js` | Procedural playable and police vehicles |
| `assets-manifest.json` | Vehicle metadata, public model paths, and attributions |
| `public/vehicles/` | Production GLB vehicles and traffic geometry |
| `vendor/` | Bundled Three.js, GLTF loader, geometry utilities, and license |
| `build.js`, `vercel.json` | Static production build and Vercel configuration |
| `test.js` | Automated physics, game behavior, reveal, and asset checks |
| `credits.html` | Model creators, sources, and license details |
| `traffic.js`, `verify-models.js` | Optional local-model traffic processing and geometry validation |
| `Play.command` | macOS build-and-serve helper |

The build copies the required runtime files and `public/` into `dist/`, and
generates the production HTML, `robots.txt`, and sitemap. The `dist/` directory
is generated and is not committed.

## Asset licensing and attribution

The production vehicle GLBs and traffic mesh are included in
[`public/vehicles/`](public/vehicles/) and documented in
[`credits.html`](credits.html) and [`assets-manifest.json`](assets-manifest.json):

- BMW M3 E46 by BaseOptimal — CC BY 4.0.
- Porsche 911 Carrera 4S by Karol Miklas — CC BY-SA 4.0.
- Lamborghini Sián by Hari Prasath R — CC BY 4.0.
- Ferrari SF90 XX by Ddiaz Design — CC BY 4.0.
- The traffic mesh is derived from the Lamborghini Sián model and retains its
  CC BY 4.0 attribution.
- Original procedural vehicles are licensed under MIT.
- Three.js and its included utilities retain their respective notices in
  `vendor/`.

The additional detailed local demonstration models in `models/` are excluded
from Git and the production build because their licenses do not permit
redistribution here. The public build does not require those local files; it
uses the cleared production assets and original procedural vehicles.

## Deploy to Vercel

Import this repository into Vercel with the repository root as the project
root. Select the **Other** framework preset and use:

- **Build command:** `node build.js`
- **Output directory:** `dist`
- **Install command:** leave unset (the project has no npm dependencies)

Set `SITE_URL` to the production site's public HTTPS origin so the build can
generate the canonical URL, structured data, robots rules, and sitemap for the
deployed domain.

## Developer

**Dhruv Mehra**
# velocity-district-3d
