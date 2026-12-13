# Free MEAN Stack Starter Template & Boilerplate (Angular)

CodigoAi gives you and your coding agent a working foundation. Add the theme, sign-in and product features your app needs as you build. Starting with fewer assumptions leaves you free to choose your tools and can save agent credits on rework.

[Free MEAN stack starter template: details and setup](https://codigoai.dev/library/stacks/mean).

Related: [MERN](https://github.com/codigoai-dev/starter-project-mern) · [Angular + Spring Boot + PostgreSQL](https://github.com/codigoai-dev/starter-project-angular-springboot-postgres) · [Angular + ASP.NET Core + SQL Server](https://github.com/codigoai-dev/starter-project-angular-dotnet-sqlserver) · [All starter templates](https://codigoai.dev/library/stacks).

**Stack:** MongoDB (official driver), Express, Angular, Node.js 24.15+, in TypeScript. Pages are rendered on the server.

Angular uses `@angular/build`. The module manifests configure routes and navigation.

## Project structure

- `core/` owns the workflows the app needs to work and the utilities they share.
- `features/<name>/` holds optional modules. Core works with every feature turned off.
- `app/` connects the modules. Their manifests register pages, navigation and slots.

Follow [AGENTS.md](AGENTS.md) for module boundaries, project-specific security and how to verify changes.

## Run

Needs Node.js 24.15 or newer, and MongoDB once you store data.

```bash
git clone https://github.com/codigoai-dev/starter-project-mean.git
cd starter-project-mean
npm install
npm run dev
```

Open http://localhost:3000 for a short manual page (`welcome.html`). Delete it when you build the home page. For production: `npm run build`, then `npm run start`.

When deploying behind an HTTPS proxy, set `SITE_URL` to the public origin used by browser requests.

## Add a module

```bash
npm run new -- core products products   # a core page
npm run new -- pay-card --slot checkout.payment   # a feature that fills a slot
npm run new -- docs docs                # a feature with a public page
npm run remove -- docs                  # remove a feature cleanly
```

Disable a feature in its manifest with `"enabled": false`. Use `npm run replace` and `npm run switch` to prepare and activate a replacement.

## Database

```bash
cp .env.example .env     # edit MONGODB_URL if yours differs
npm run migrate          # creates collections and indexes, loads any sample data
```

No MongoDB yet? Install it from mongodb.com, or with Docker: `docker run -d -p 127.0.0.1:27017:27017 mongo`. A hosted MongoDB works too: put its address in `.env`.

## Where things go

- Set the site name, description and indexing policy in `core/site.ts`. Use server-side access controls for private pages.
- Set shared styles in `core/frontend/styles/theme.css` and edit the menu and footer in `core/frontend/shell/`.
- Fixed text or data: `content/` in the module. Tests: `*.test.ts` beside the code.

## License

MIT, see `LICENSE`. Made by Aileen Suarez. See more at [codigoai.dev](https://codigoai.dev).
