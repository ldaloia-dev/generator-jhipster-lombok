# Release process

This document describes the standard release workflow for this project and is intentionally version-agnostic.
It can be reused for every release, regardless of the current major or minor version.

## Goals

- Keep the release flow consistent across versions.
- Preserve compatibility with the current JHipster major version.
- Ensure Blueprint-specific Lombok customizations remain intact.
- Verify templates, configuration, and generated output before publishing.

## Before releasing

1. Update the project dependencies to the target JHipster version.
2. Check whether upstream templates changed and copy the relevant files if needed.
3. Review all blueprint customizations to confirm Lombok logic remains active.
4. Run the full validation suite locally.
5. Ensure GitHub Actions and runtime requirements match the supported toolchain.

## Standard release checklist

- [ ] The project builds successfully.
- [ ] Linting and formatting checks pass.
- [ ] Unit and compatibility tests pass.
- [ ] JHipster template compatibility is checked against the target version.
- [ ] Blueprint customizations are preserved and validated.
- [ ] Documentation is up to date.
- [ ] The changelog contains the new release notes.
- [ ] The package version is updated according to the release policy.
- [ ] Tags and GitHub release metadata are prepared.

## Recommended release flow

### 1. Update dependencies and compatibility targets

Align the blueprint with the supported JHipster version and the required Node.js engine.

Typical steps:

```bash
npm install
npm update generator-jhipster
```

If upstream JHipster templates changed, compare the relevant template files and merge the upstream updates while preserving blueprint-specific Lombok edits.

### 2. Validate the blueprint

Run the project checks before creating a release:

```bash
npm run test
npm run lint
npm run prettier-check
```

If compatibility tests exist, run them as well:

```bash
npm test -- --runInBand
```

### 3. Update release metadata

- Bump the project version according to the semantic versioning policy.
- Add the release notes to `CHANGELOG.md`.
- Ensure any README or docs references reflect the supported JHipster version and toolchain.

### 4. Prepare the Git release

```bash
git checkout main
git pull --ff-only origin main
git add .
git commit -m "chore: prepare release"
git tag vX.Y.Z
git push origin main --tags
```

### 5. Publish the package

Publish using the project's configured npm publishing workflow or the standard package command:

```bash
npm publish
```

If GitHub Actions are used for publishing, ensure the workflow is configured with the correct NPM token and Node version.

## Handling JHipster upgrades

When upgrading to a new JHipster major or minor version:

1. Check upstream generator template changes.
2. Identify any variables or template blocks that were renamed or removed.
3. Update the blueprint template files without overwriting Lombok-specific custom logic.
4. Re-run validation tests.
5. Confirm the generated output still contains the expected Lombok-managed classes.

## Release notes structure

The changelog should use a consistent structure for all versions:

```md
## [X.Y.Z] - YYYY-MM-DD

### Added

- ...

### Changed

- ...

### Deprecated

- ...

### Removed

- ...

### Fixed

- ...

### Security

- ...
```

## Final recommendation

Keep this file as a stable project-wide release guide, and keep version-specific details in `CHANGELOG.md`.
This keeps the release process reusable and avoids coupling the procedure to a single version number.
