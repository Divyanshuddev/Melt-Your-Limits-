# Melt Your Limits

An interactive ice sculpture built with Next.js App Router, React Three Fiber, GLSL and FastAPI. The browser runs the simulation and guest journey independently of the server. No API key or Docker is required.

## Local setup

Install Node 22, npm, uv and Python 3.12. In one terminal run

```sh
cd frontend
npm ci
npm run dev
```

Visit [localhost:3000](http://localhost:3000). For optional accounts, start the API from a second terminal.

```sh
cd backend
uv sync --python 3.12
uv run alembic upgrade head
uv run uvicorn app.api:app --reload
```

By default development uses a local SQLite file and a temporary signing secret. Restarting the server invalidates tokens if no secret is set. For PostgreSQL, create an empty database, export DATABASE_URL and JWT_SECRET before running Alembic and Uvicorn. See [.env.example](.env.example). The API accepts PostgreSQL URLs with the postgres or postgresql scheme. The OpenAPI UI is at [localhost:8000/docs](http://localhost:8000/docs).

## Controls and privacy

Choose a thought or type one. Hold the ice with a pointer, Space or Enter in touch mode. Focus uses the selected number of minutes. Breathing runs five eight-second cycles with an unguided option. Sunlight intensity controls the speed. Escape pauses a session. Sound starts muted. Enable sound for procedural ambience and effects. The music control plays a local audio file for this visit. Narration uses available browser voices.

Release thoughts are held in memory. The share screen only adds one after opt-in. Export files download locally. Guest history and preferences use localStorage, which is readable by other people using that browser profile. Account history is separate. Only save commitments you want stored. The API stores their text in the database. Signing out restores the guest journey. The history toggle affects future sessions. Deleting session history leaves commitments intact.

## Verification

```sh
cd frontend
npm run lint
npm run check
node --test deployment-test.mjs
npm run build
npx playwright install chromium
# Keep a server running on port 3000 in another terminal
npm test
cd ../backend
uv run ruff check app tests
uv run python -m pytest -q
```

The Chromium test runs sessions in real time. Set TEST_URL to test a different frontend server. The API test uses temporary SQLite unless TEST_DATABASE_URL names a dedicated empty test database. For PostgreSQL tests also set JWT_SECRET. Never point tests at production data.

## Deploy to Render and Vercel

Use one Git repository containing both directories and the root [render.yaml](render.yaml). Keep the SQLite file and secret values out of Git. The blueprint creates one free web service. Choose PostgreSQL separately when you deploy. Local SQLite records stay on this computer.

1. In Render, create a Blueprint from the repository. Supply `DATABASE_URL` for your PostgreSQL database, using the internal URL if the database is in the same Render region. Supply `FRONTEND_URL` with the exact HTTPS site origin. If Vercel has not assigned the domain yet, use `https://pending.invalid` temporarily, then replace it in step 3. The blueprint generates a persistent `JWT_SECRET`.
2. Check that the Render service returns `{"ok":true}` at `/api/health`. Import the same repository into Vercel with **Root Directory** set to `frontend`. Set `NEXT_PUBLIC_API_URL` to the Render HTTPS origin, for example `https://your-api.onrender.com`. Omit the `/api` suffix. Deploy using the checked-in [Vercel configuration](frontend/vercel.json). Rebuild the frontend whenever the API origin changes.
3. On Render, confirm `FRONTEND_URL` matches the actual Vercel origin, for example `https://your-site.vercel.app`. Save and redeploy the API if it changed. Separate additional trusted origins with commas. Wildcard origins are rejected. Keep database credentials and JWT secrets exclusively on Render.
4. Verify the deployed guest flow with `TEST_URL=https://your-site.vercel.app npm test` from `frontend`. Verify registration, session creation, action updates and sign-in with a disposable staging account. Configure backups and review trusted proxy forwarding before public use.

The blueprint uses the `backend` root, Python 3.12 and the locked uv dependencies. Alembic runs on startup before Uvicorn binds to `$PORT`. For multiple instances, move migrations to a single release step and configure a shared rate-limit store.

See [AGENTS.md](AGENTS.md) for the implementation map and verification gaps.

### Additional browser checks

With the site running, run `node mobile-test.mjs` from frontend for the touch layout with WebGL disabled. Use `node shot.mjs` for desktop and mobile captures in the system temporary directory. With a local disposable API database and both servers running, `node account-test.mjs` creates a test account, exercises synchronization and deletes it. Do not run this against a deployed API.

Run `node keyboard-test.mjs` for keyboard-only navigation, pause and exit with reduced motion. The mobile test also verifies the dimensions of the portrait and wallpaper PNG downloads.

[Desktop preview](docs/desktop.jpg) · [Mobile preview](docs/mobile.jpg)
