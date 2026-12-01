# Release process

How a new version of `generator-jhipster-lombok` is prepared and published to npm.

Publishing is automated: the [Publish workflow](.github/workflows/publish.yml) runs when a **GitHub Release is published**,
runs the tests and executes `npm publish` through npm **trusted publishing** (GitHub OIDC): no npm token is stored in the repository.
Nobody runs `npm publish` from a local machine.

## Prerequisites

- Node.js `^22.18.0 || >= 24.11.0` (`nvm use 24`) and Java 21.
- Push rights on `main` in `ldaloia-dev/generator-jhipster-lombok`.
- Trusted publisher configured on npmjs.com (one-time setup): package `generator-jhipster-lombok` → Settings → Trusted Publisher →
  GitHub Actions, repository `ldaloia-dev/generator-jhipster-lombok`, workflow `publish.yml`, with **publish directly** allowed.

## Versioning

[Semantic Versioning](https://semver.org/):

- **major**: new JHipster major (e.g. 8 → 9), raised Node.js/Java requirements, removed options.
- **minor**: new options or features, JHipster minor upgrades without breaking changes.
- **patch**: fixes.

## 1. Upgrade JHipster (only when changing the JHipster version)

Work on a branch.

```bash
npm install --save-exact generator-jhipster@X.Y.Z
```

1. Update `engines` in `package.json` (`generator-jhipster` and, if JHipster raised them, `node`/`npm`).
2. Run the tests. `generators/spring-boot/upstream/templates.spec.js` fails for every overridden template that changed upstream:
   - diff the old upstream template (`npm pack generator-jhipster@<baseline version>`) against the new one in `node_modules/generator-jhipster/dist/generators`;
   - apply the upstream changes to the blueprint template, keeping the Lombok blocks (`lombokEntity`, `lombokDto`, `lombokCriteria`, `lombokMapper`, `lombokDtoBuilder`);
   - refresh the baseline: `npm run update-upstream-baseline`.
3. Update `jhipsterVersion` in `.yo-rc.json` and in `.blueprint/generate-sample/templates/samples/*/.yo-rc.json`.
4. Check Java/Node versions used by `.github/workflows/*.yml`.
5. Update the compatibility table in `README.md`.

## 2. Validate

```bash
npm ci
npm test
```

`npm test` runs Prettier, ESLint and Vitest (`pretest` + `test`). Snapshots are refreshed with `npm run update-snapshot`: review the diff before committing it.

Generate and build at least one sample app (each sample contains `LombokToStringTest`):

```bash
mkdir -p /tmp/lombok-sample && cd /tmp/lombok-sample
<path-to-blueprint>/cli/cli.cjs generate-sample sample-maven-app --skip-jhipster-dependencies --skip-install
./mvnw test
```

Available samples: `sample-maven-app`, `sample-gradle-app`, `sample-reactive-app`, `sample-mongodb-app`.
The [Verify Sample Projects](.github/workflows/samples.yml) workflow builds all of them on every pull request.

## 3. Merge to `main`

Open a pull request, wait for the **Generator** and **Verify Sample Projects** workflows to be green, then merge.

## 4. Bump the version and tag

From an up to date `main`, with a clean working tree:

```bash
git checkout main
git pull --ff-only origin main
npm version major   # or minor / patch, or an explicit version: npm version 2.0.0
```

`npm version` updates `package.json` and `package-lock.json`, creates the commit `X.Y.Z` and the tag `vX.Y.Z`.

```bash
git push origin main --follow-tags
```

## 5. Publish the GitHub Release

1. GitHub → **Releases** → **Draft a new release**.
2. Choose the tag `vX.Y.Z`, title `vX.Y.Z`.
3. Write the release notes (**Generate release notes** is a good starting point) using these sections when relevant:
   `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`. Breaking changes and new requirements go first.
4. **Publish release**: this starts the Publish workflow.

## 6. Verify

- GitHub → **Actions** → **Publish**: the run must be green.
- `npm view generator-jhipster-lombok version` shows `X.Y.Z`.
- Install the published version in a test app and generate once:

```bash
npm install -D generator-jhipster-lombok@X.Y.Z
npx jhipster-lombok --skip-install
```

## If publishing fails

- `401`/`403`/`404` from npm: check the trusted publisher on npmjs.com (repository, workflow file name `publish.yml`, **publish directly** allowed),
  then use **Re-run jobs** on the failed workflow run.
- Version staged instead of published: the trusted publisher only allows `npm stage publish`. Promote the staged version on npmjs.com
  (requires 2FA) or allow **publish directly**.
- Tests failing in the workflow: fix on `main`, then release a new patch version. A version already published on npm cannot be published again.
- Wrong version published: `npm deprecate generator-jhipster-lombok@X.Y.Z "<reason>"` and release a new version. Avoid `npm unpublish`.
