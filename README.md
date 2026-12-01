# generator-jhipster-lombok

> JHipster blueprint, lombok blueprint for JHipster

[![NPM version][npm-image]][npm-url]
[![Downloads][npmcharts-image]][npmcharts-url]
[![Generator][github-generator-image]][github-generator-url]
[![Samples][github-samples-image]][github-samples-url]

# Introduction

This is a [JHipster](https://www.jhipster.tech/) blueprint, that is meant to be used in a JHipster application.
This blueprint has been created as an **experimental project** to explore the process of developing a JHipster blueprint. It includes some basic integration of [Project Lombok](https://projectlombok.org/).

# Prerequisites

As this is a [JHipster](https://www.jhipster.tech/) blueprint, we expect you have JHipster basic knowledge:

- [JHipster](https://www.jhipster.tech/)

## Compatibility

| Blueprint | JHipster | Node.js                  | Java |
| --------- | -------- | ------------------------ | ---- |
| 1.x       | 8.11.0   | ^18.19.0 \|\| >= 20.6.1  | 17   |
| 2.x       | 9.4.0    | ^22.18.0 \|\| >= 24.11.0 | 21   |

# Installation

To install or update this blueprint:

```bash
npm install -g generator-jhipster-lombok
```

# Usage

To use this blueprint, run the below command

```bash
jhipster-lombok
```

## Options

| Option               | CLI                                   | JDL `config`                 | Default                               |
| -------------------- | ------------------------------------- | ---------------------------- | ------------------------------------- |
| Classes using Lombok | `--lombok criteria dto entity mapper` | `lombok ["criteria", "dto"]` | `criteria`, `dto`, `entity`, `mapper` |
| Builder for DTOs     | `--lombok-dto-builder`                | `lombokDtoBuilder true`      | `false`                               |

The options are asked interactively on the first run and stored in `.yo-rc.json`.

With Lombok enabled the blueprint:

- generates entities, DTOs and criteria with `@Getter`/`@Setter` (plus `@NoArgsConstructor`/`@ToString` for entities and DTOs) instead of hand written accessors;
- excludes entity relationships from `toString` (`@ToString.Exclude`) to avoid lazy loading and infinite recursion;
- keeps the setters that maintain bidirectional relationships, the fluent methods and the `add`/`remove` helpers;
- configures MapStruct mappers to use adders and to ignore Lombok builders;
- adds `lombok` and `lombok-mapstruct-binding` to Maven or Gradle;
- generates a `lombok.config` that marks Lombok generated code with `@lombok.Generated`, so JaCoCo and Sonar exclude only that code from coverage.

## Upgrading JHipster

The blueprint overrides some JHipster templates (see `generators/spring-boot/upstream/templates.js`).
`generators/spring-boot/upstream/templates.spec.js` fails when those upstream templates change: merge the upstream changes into the blueprint templates, then run `npm run update-upstream-baseline`.

## Pre-release

To use an unreleased version, install it using git.

```bash
npm install -g jhipster/generator-jhipster-lombok#main
jhipster --blueprints lombok --skip-jhipster-dependencies
```

[npm-image]: https://img.shields.io/npm/v/generator-jhipster-lombok.svg
[npm-url]: https://npmjs.org/package/generator-jhipster-lombok
[npmcharts-image]: https://img.shields.io/npm/dm/generator-jhipster-lombok.svg?label=Downloads&style=flat
[npmcharts-url]: https://npm.chart.dev/generator-jhipster-lombok?primary=sky&gray=cool&theme=dark
[github-generator-image]: https://github.com/ldaloia-dev/generator-jhipster-lombok/actions/workflows/generator.yml/badge.svg
[github-generator-url]: https://github.com/ldaloia-dev/generator-jhipster-lombok/actions/workflows/generator.yml
[github-samples-image]: https://github.com/ldaloia-dev/generator-jhipster-lombok/actions/workflows/samples.yml/badge.svg
[github-samples-url]: https://github.com/ldaloia-dev/generator-jhipster-lombok/actions/workflows/samples.yml
