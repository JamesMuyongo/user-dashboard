# User Dashboard Architecture

This document explains where the main parts of the app live and how data moves through the application.

## What the app does

The app searches GitHub users, displays matching users, and lets the user open a profile-style page showing that user's repositories. Repository cards link to the repository's normal GitHub page in a new browser tab.

## Project layout

```text
user-dashboard/
|-- app/
|   |-- page.tsx                    Home page and GitHub user search UI
|   |-- layout.tsx                  Root HTML layout, fonts, metadata, and global CSS setup
|   |-- globals.css                 Global styles
|   |-- user/
|   |   `-- [username]/
|   |       `-- page.tsx            Dynamic user repository page
|   `-- api/
|       |-- users/route.ts          Search GitHub users
|       |-- user/route.ts            Fetch one GitHub user's details
|       `-- repos/route.ts           Fetch one user's repositories
|-- public/                         Static assets
|-- package.json                    Scripts and dependencies
|-- next.config.ts                  Next.js configuration
|-- tsconfig.json                   TypeScript configuration
|-- eslint.config.mjs               ESLint configuration
|-- postcss.config.mjs              PostCSS/Tailwind configuration
|-- next-env.d.ts                   Next.js generated TypeScript declarations
|-- AGENTS.md                       Local Next.js development instructions
`-- CLAUDE.md                       Project notes/instructions reference
```

## Routes and responsibilities

### `/`

Implemented by `app/page.tsx`.

- Runs as a client component because it uses React state, effects, and client-side navigation.
- Loads an initial user search with the query `followers:>1000`.
- Sends typed search text to `/api/users?q=...` when the search form is submitted.
- Shows loading text while the request is in progress.
- Shows user cards from the API response.
- Navigates to `/user/{login}` when a user card is clicked.

### `/user/[username]`

Implemented by `app/user/[username]/page.tsx`.

- `[username]` is a dynamic route segment supplied by the selected user's GitHub login.
- Reads the route parameter using `useParams()`.
- Requests repositories from `/api/repos?username={username}` after the page loads.
- Shows a loading message until the repository request finishes.
- Renders each repository's name, description, language, and star count.
- Uses `repo.html_url` for the external GitHub link.
- Uses `router.back()` for the Back button.
- Shows `No repos found` when the request succeeds but returns no repositories.

This is the main repository-viewing screen.

## API routes

The API routes run on the server and keep GitHub requests behind the Next.js app's own `/api` URLs. They use Axios to call GitHub and return JSON through `NextResponse.json()`.

### `/api/users`

Implemented by `app/api/users/route.ts`.

1. Reads the `q` query parameter, defaulting to `followers:>1000`.
2. Reads `per_page`, defaulting to `12`.
3. Calls GitHub's user search endpoint:

   `https://api.github.com/search/users?q={query}&per_page={perPage}&sort=followers`

4. Returns `response.data.items` to the home page.
5. Returns HTTP 500 if GitHub cannot be reached or the request fails.

### `/api/repos`

Implemented by `app/api/repos/route.ts`.

1. Reads the required `username` query parameter.
2. Returns HTTP 400 if `username` is missing.
3. Calls GitHub's repository endpoint:

   `https://api.github.com/users/{username}/repos?sort=stars&per_page=10`

4. Returns the repository array to `app/user/[username]/page.tsx`.
5. Returns HTTP 500 if the GitHub request fails.

The `sort=stars` and `per_page=10` options mean the repository page currently displays at most ten repositories, ordered by stars.

### `/api/user`

Implemented by `app/api/user/route.ts`.

- Accepts `username` as a query parameter.
- Calls `https://api.github.com/users/{username}`.
- Returns profile details such as avatar, bio, follower count, and public repository count.
- Returns HTTP 400 when no username is supplied and HTTP 404 when GitHub cannot find the user.

This route is available, but the current `app/user/[username]/page.tsx` does not call it. The current profile page only requests repositories.

## Main process flows

### Initial application load

```mermaid
flowchart TD
    A[User opens /] --> B[HomePage mounts]
    B --> C[useEffect runs]
    C --> D[fetchUsers followers:>1000]
    D --> E[GET /api/users]
    E --> F[API calls GitHub user search]
    F --> G[API returns user items]
    G --> H[HomePage stores users]
    H --> I[User cards render]
```

### Searching for users

```mermaid
flowchart TD
    A[User types search text] --> B[Submit search form]
    B --> C[handleSearch]
    C --> D{Search is non-empty?}
    D -- No --> E[Do nothing]
    D -- Yes --> F[fetchUsers search]
    F --> G[GET /api/users?q=encoded query]
    G --> H[route.ts reads q]
    H --> I[Axios calls GitHub]
    I --> J{GitHub request succeeds?}
    J -- Yes --> K[Return response.data.items]
    J -- No --> L[Return HTTP 500 and error JSON]
    K --> M[Update users state]
    L --> M
    M --> N[Stop loading and render results or empty list]
```

### Opening and viewing repositories

```mermaid
flowchart TD
    A[User clicks a user card] --> B[router.push /user/username]
    B --> C[UserPage mounts]
    C --> D[useParams reads username]
    D --> E[useEffect calls fetchRepos]
    E --> F[GET /api/repos?username=username]
    F --> G[route.ts validates username]
    G --> H[Axios calls GitHub repositories API]
    H --> I{Request succeeds?}
    I -- Yes --> J[Return repository array]
    I -- No --> K[Return HTTP 500]
    J --> L[Store repos state]
    K --> M[Use empty repository list]
    L --> N[Render repository cards]
    M --> O[Render No repos found]
    N --> P[User clicks repository card]
    P --> Q[Open repo.html_url on GitHub in a new tab]
```

## State and error behavior

### Home page state

- `users`: the current GitHub user search results.
- `search`: the text in the search input.
- `loading`: controls the loading message and disables the Search button.

A failed user search logs the error and leaves the page with an empty results list.

### User repository page state

- `repos`: repositories returned by `/api/repos`.
- `loading`: controls whether `Loading repos...` or the results are shown.

The repository page treats any non-OK response as an empty list. It does not currently display the API error message to the user.

## Dependencies used by the app

- `next`: application framework, routing, server API routes, and build tooling.
- `react` and `react-dom`: UI components and state management.
- `axios`: server-side requests to the GitHub API.
- `typescript`: static type checking.
- `eslint` and `eslint-config-next`: linting.
- Tailwind/PostCSS packages: available in the project configuration, although the current pages primarily use inline styles.

## Running the app

From the `user-dashboard` directory:

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

Useful checks:

```bash
npm run lint
npm run build
```

## Important current limitations

- There is no shared component layer yet; the page UI is written directly inside the route files.
- GitHub API errors are reduced to generic empty states on the client.
- The app does not currently use a GitHub token, so GitHub rate limits may affect requests.
- Repository cards open GitHub externally; there is no internal repository detail page.
- The user details API route exists but is not currently used by the dynamic user page.
