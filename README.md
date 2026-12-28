# sdlc-reference-app

The pilot application of [SDLC Agents](https://github.com/Secure-SDLC-Agents). It is built with the agents as they become ready, and shows that their checks work on a real application.

Status: a skeleton with one endpoint, `GET /health`. Requirements and design come first, then the database, the container and the deployment.

## Develop

Needs Node.js 24 or later.

```bash
npm ci
npm start          # http://localhost:3000/health
npm run lint
npm run typecheck
npm test
```

`PORT` changes the port.

## Checks on every pull request

[`ci.yml`](.github/workflows/ci.yml) calls the reusable workflows of [`sdlc-guardrails`](https://github.com/Secure-SDLC-Agents/sdlc-guardrails): secrets, static analysis, dependencies, workflow security, lint, types and unit tests. The assurance level in [`.sdlc/profile.yaml`](.sdlc/profile.yaml) decides what blocks.
