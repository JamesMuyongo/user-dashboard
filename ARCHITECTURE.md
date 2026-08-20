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
|   |-- providers.tsx               Shared TanStack Query provider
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

- Runs as a client component because it uses React state, TanStack Query, and client-side navigation.
- Loads an initial user search with the query `followers:>1000`.
- Sends typed search text to `/api/users?q=...` when the search form is submitted.
- Uses TanStack Query to manage the request, cache, loading state, and error state.
- Shows user cards from the API response.
- Navigates to `/user/{login}` when a user card is clicked.

### `/user/[username]`

Implemented by `app/user/[username]/page.tsx`.

- `[username]` is a dynamic route segment supplied by the selected user's GitHub login.
- Reads the route parameter using `useParams()`.
- Uses TanStack Query to request repositories from `/api/repos?username={username}`.
- Shows loading or error feedback based on the query state.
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

## TanStack Query data management

TanStack Query manages client-side server data. It is configured once in `app/providers.tsx` and made available to all pages by wrapping the application in `app/layout.tsx` with `QueryClientProvider`.

The pages still fetch through the app's existing API routes. TanStack Query sits between the page and those routes:

```text
Page component -> useQuery -> /api route -> GitHub API
    ^             |
    |             v
    +-------- Query cache
```

### Query keys

- `['users', query]` stores each user search separately. A new search gets its own cache entry.
- `['repositories', username]` stores repositories separately for each GitHub username.

Because the username or search query is part of the key, returning to a previously viewed search or profile can reuse cached data instead of immediately making the same request again. The `queryFn` functions in `app/page.tsx` and `app/user/[username]/page.tsx` still call the local `/api` endpoints.

### Query state

The pages use the values returned by `useQuery`:

- `data`: the fetched users or repositories.
- `isLoading`: controls the initial loading message and search button state.
- `isError`: controls the user-facing error message.

The old `useEffect` and manual loading/state examples remain commented in the page files as reference for the migration.

## Main process flows

### Initial application load

```mermaid
flowchart TD
    A[User opens /] --> B[HomePage mounts]
    B --> C[useQuery uses key users, query]
    C --> D[Check query cache]
    D -- Cache miss --> E[GET /api/users]
    E --> F[API calls GitHub user search]
    F --> G[API returns user items]
    G --> H[Store result in query cache]
    D -- Cache hit --> I[Reuse cached users]
    H --> J[User cards render]
    I --> J
```

### Searching for users

```mermaid
flowchart TD
    A[User types search text] --> B[Submit search form]
    B --> C[handleSearch]
    C --> D{Search is non-empty?}
    D -- No --> E[Do nothing]
    D -- Yes --> F[Update query state]
    F --> G[useQuery key users, query]
    G --> H[GET /api/users?q=encoded query]
    H --> I[route.ts calls GitHub]
    I --> J{GitHub request succeeds?}
    J -- Yes --> K[Cache and render users]
    J -- No --> L[Render query error]
```

### Opening and viewing repositories

```mermaid
flowchart TD
    A[User clicks a user card] --> B[router.push /user/username]
    B --> C[UserPage mounts]
    C --> D[useParams reads username]
    D --> E[useQuery key repositories, username]
    E --> F[Check query cache]
    F -- Cache miss --> G[GET /api/repos?username=username]
    G --> H[route.ts validates username]
    H --> I[Axios calls GitHub repositories API]
    I --> J{Request succeeds?}
    J -- Yes --> K[Cache repository array]
    J -- No --> L[Render query error]
    F -- Cache hit --> M[Reuse cached repositories]
    K --> N[Render repository cards]
    M --> N
    N --> O[User clicks repository card]
    O --> P[Open repo.html_url on GitHub in a new tab]
```

## State and error behavior

### Home page state

- `users`: the current GitHub user search results.
- `search`: the text in the search input.
- `query`: the currently submitted GitHub user search.
- `isLoading`: supplied by TanStack Query; controls the loading message and Search button.
- `isError`: supplied by TanStack Query; controls the error message.

A failed user search is represented by TanStack Query's error state and displays an error message.

### User repository page state

- `repos`: repositories returned by `/api/repos`.
- `isLoading`: supplied by TanStack Query; controls whether `Loading repos...` or the results are shown.
- `isError`: supplied by TanStack Query; controls the repository error message.

The repository page throws when the API response is not OK, allowing TanStack Query to expose the failure through `isError`.

## Dependencies used by the app

- `next`: application framework, routing, server API routes, and build tooling.
- `react` and `react-dom`: UI components and state management.
- `@tanstack/react-query`: client-side server-state fetching, caching, and request state management.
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
