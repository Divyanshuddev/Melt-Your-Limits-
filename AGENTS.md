# Melt Your Limits

Codex and Antigravity share this repository. Read README.md for setup, testing and deployment. Use Node 22 with npm in frontend and Python 3.12 with uv in backend. Keep both lockfiles. No Docker or external AI service is needed.

## Architecture and conventions

- Next App Router hosts a single interactive experience. The Zustand store owns screen transitions, session progress in [0, 1], settings and memory-only credentials. Use the existing tr helper for English and Hindi. Keep the environment and mode indices stable across UI, storage and API.
- Keep thoughts ephemeral. Never put them in localStorage, telemetry, URLs or API requests. Only explicit opt-in permits them in an export. The account journey and local guest journey are separate.
- React Three Fiber renders the scene. Change the live material uniforms in useFrame. Geometry has a regular grid including face centers. Test localized displacement at intermediate progress after shader edits. Keep the light fallback usable with WebGL disabled.
- Session timing uses elapsed time from performance.now. Pause on page visibility changes. Keep audio opt-in. Release Web Audio contexts and object URLs when replacing resources.
- Use Prettier and ESLint for frontend code, Ruff for Python. Keep FastAPI inputs in app/schemas, authorization in app/services, ownership checks in app/api and mappings in app/models. Create an Alembic revision for schema changes. Use isolated test databases.
- No production secrets in the repository. Use .env.example as a guide. Do not expose backend variables through NEXT_PUBLIC_ configuration.

## Phase status

1. Landing scene and responsive navigation implemented. Original textures live under frontend/public/textures.
2. GLSL mesh displacement, heat, condensation, instanced droplets, fragments, reflective water and rings implemented. These are visual approximations, without a fluid solver.
3. Private input, four modes, progress, messages, pause and finish flow implemented.
4. Six atmosphere presets with photographic backdrops, shader lighting and particles. Web Audio effects and optional browser narration implemented. Sound generation could not be saved locally. Music currently uses a user-selected file.
5. All requested API routes, device grants, Argon2, rate limits and migrations implemented. Motivation uses a local library. No remote LLM.
6. Local and authenticated journeys, actions, calendar, sharing, English and Hindi controls implemented.
7. Production build and automated checks described in README. No public deployment performed.

## Remaining work

- Add a licensed bundled ambient music track and test loop seams. Test browser voices in both languages.
- Run physical iOS, Android and low-end GPU tests, measure frame rates, and manually audit keyboard, screen reader and contrast behavior. Chromium emulation does not establish device performance.
- Verify Vercel and Render in staging, add shared rate-limit storage for multiple instances, and review operational logging and privacy before public launch.

## Verification record

- Next production build, ESLint, TypeScript and Ruff passed.
- The FastAPI test sequence passed on Python 3.12 with both SQLite and PostgreSQL 16. Both migrations applied and rolled back in a disposable PostgreSQL cluster. The Starlette test client emits a deprecation warning about httpx.
- Chromium checks covered the four session modes, pause, resume, guest storage, a saved action, Hindi switching, all six environment selections, the WebGL-disabled touch layout, keyboard navigation, account registration, sign-out, login and deletion. PNGs covered all three dimensions. A square VP8 WebM export was verified with ffprobe.

## Deployment configuration

- Use the repository root render.yaml for the API and the frontend project root for Vercel. The blueprint takes an existing PostgreSQL URL and exact frontend origins. It does not create a database. Local SQLite defaults remain available outside Render.
- Verified the Vercel-style build with an example HTTPS API origin, the Render startup sequence with temporary PostgreSQL, allowed and denied CORS preflights, and six tests on each database engine. No cloud resources were provisioned.
- Vercel builds without NEXT_PUBLIC_API_URL use guest mode. Account controls and requests require a configured origin. Local builds retain the localhost API default. Run `node --test deployment-test.mjs` from frontend after editing this behavior.
