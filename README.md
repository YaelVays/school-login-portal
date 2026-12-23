# School Login Portal

The web client for [Megmment-Classes](https://github.com/YaelVays/Megmment-Classes), a system for managing students, teachers and courses. The interface is in Hebrew (right to left).

## What each user sees

| Role | Screen | What they can do |
|---|---|---|
| Admin | `/admin` | Add, edit and delete students, teachers and courses, and set their passwords |
| Teacher | `/teacher` | See their own courses and the students in each course, and edit their own details |
| Student | `/student` | See their courses, weekly schedule and available courses, and edit their own details |

Everyone logs in through the server and gets a JWT. Teachers and students log in with their ID and the password the admin set. The admin uses the "כניסת מנהל" button. Permissions are enforced by the server, and the client only decides which screen to show.

## Running locally

You need the server running first.

1. In the server repository, set the secrets once (see its README) and run the `MegmmentClasses` project with the **`http`** launch profile. It listens on `http://localhost:5118`.
2. In this folder:
   ```sh
   npm ci
   npm run dev
   ```
3. Open `http://localhost:8080`.

In development, Vite forwards every `/api` request to `http://localhost:5118` (see `vite.config.ts`), so there are no CORS or HTTPS certificate issues. To use a server at another address:
* For the dev proxy, set `API_PROXY_TARGET`, for example `API_PROXY_TARGET=https://localhost:7220`.
* For a deployed build, set `VITE_API_URL` to the server's address.

## Tests

| Command | What it checks |
|---|---|
| `npm test` | Unit tests (Vitest), such as reading the token, including Hebrew names and expired tokens |
| `npx playwright test` | End-to-end tests in a real browser. They need the server and its database running |

Both run on every push in GitHub Actions:
* **CI**: `npm ci`, type check, build and unit tests.
* **E2E**: starts SQL Server, the server from Megmment-Classes (`main`) and this client, then runs the Playwright tests. These cover login for every role, adding a teacher and a student from the admin screen, courses with their teacher and students, and permissions. On failure, the report, screenshots and server log are attached to the run.

## Tech stack

React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Vitest and Playwright.
