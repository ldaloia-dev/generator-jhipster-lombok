import BaseApplicationGenerator from 'generator-jhipster/generators/base-application';
import { javaMainPackageTemplatesBlock } from 'generator-jhipster/generators/java/support';

import { replaceConstructorWithRequiredArgsConstructor, replaceLoggerWithSlf4j } from './support/lombok-transforms.js';

// Not managed by the Spring Boot BOM.
const LOMBOK_MAPSTRUCT_BINDING_VERSION = '0.2.0';

const GENERATED_SOURCES_DIR = 'build/generated/sources/annotationProcessor/java/main';

// JHipster's `eclipse { sourceSets { ... } }` block resolves `sourceSets` to the Gradle project, so the annotation processor
// output becomes a main source folder. Lombok disables Gradle incremental annotation processing, so the next compilation
// sees the generated MapStruct implementations as sources and fails with
// "No implementation was created for XxxMapper due to having a problem in the erroneous element".
const JHIPSTER_ECLIPSE_BLOCK =
  /\neclipse \{\n\s*sourceSets \{\n\s*main \{\n\s*java \{\n\s*srcDirs \+= \["build\/generated\/sources\/annotationProcessor\/java\/main"\]\n\s*\}\n\s*\}\n\s*\}\n\}\n/;

// Same intent (generated sources visible in Eclipse), applied to the Eclipse classpath only.
const ECLIPSE_ONLY_BLOCK = `
eclipse {
    classpath {
        file {
            whenMerged {
                // Annotation processor output (MapStruct implementations) as an Eclipse source folder only:
                // adding it to the Gradle main source set breaks recompilation with Lombok + MapStruct.
                entries += new org.gradle.plugins.ide.eclipse.model.SourceFolder("${GENERATED_SOURCES_DIR}", null)
            }
        }
    }
}
`;

const isLombokEnabled = application =>
  ['lombokCriteria', 'lombokDto', 'lombokEntity', 'lombokMapper', 'lombokConstructor', 'lombokLog'].some(flag => application[flag]);

export default class extends BaseApplicationGenerator {
  constructor(args, opts, features) {
    super(args, opts, {
      ...features,
      queueCommandTasks: true,
      sbsBlueprint: true,
    });
  }

  get [BaseApplicationGenerator.LOADING]() {
    return this.asLoadingTaskGroup({
      async loadingTemplateTask({ application }) {
        // Prompting, CLI options and JDL config are handled by the command definition (command.js).
        const classes = this.jhipsterConfigWithDefaults.lombok ?? [];
        application.lombokCriteria = classes.includes('criteria');
        application.lombokDto = classes.includes('dto');
        application.lombokEntity = classes.includes('entity');
        application.lombokMapper = classes.includes('mapper');
        application.lombokConstructor = classes.includes('constructor');
        application.lombokLog = classes.includes('log');
        application.lombokDtoBuilder = application.lombokDto && Boolean(this.jhipsterConfigWithDefaults.lombokDtoBuilder);
      },
    });
  }

  get [BaseApplicationGenerator.WRITING]() {
    return this.asWritingTaskGroup({
      async writeLombokConfig({ application }) {
        if (!isLombokEnabled(application)) return;
        await this.writeFiles({ templates: ['lombok.config'], context: application });
      },
    });
  }

  get [BaseApplicationGenerator.POST_WRITING]() {
    return this.asPostWritingTaskGroup({
      addLombokDependencies({ application, source }) {
        if (!isLombokEnabled(application)) return;

        // Lombok version is managed by the Spring Boot BOM (Maven parent / Gradle dependency-management plugin).
        source.addJavaDefinitions({
          versions: [{ name: 'lombok-mapstruct-binding', version: LOMBOK_MAPSTRUCT_BINDING_VERSION }],
          dependencies: [
            { groupId: 'org.projectlombok', artifactId: 'lombok', scope: 'provided' },
            { groupId: 'org.projectlombok', artifactId: 'lombok', scope: 'annotationProcessor' },
            {
              groupId: 'org.projectlombok',
              artifactId: 'lombok-mapstruct-binding',
              versionRef: 'lombok-mapstruct-binding',
              scope: 'annotationProcessor',
            },
          ],
        });
      },
      moveGeneratedSourcesToEclipseClasspath({ application }) {
        if (!application.buildToolGradle || !isLombokEnabled(application)) return;
        this.editFile('build.gradle', { ignoreNonExisting: true }, content => content.replace(JHIPSTER_ECLIPSE_BLOCK, ECLIPSE_ONLY_BLOCK));
      },
    });
  }

  get [BaseApplicationGenerator.WRITING_ENTITIES]() {
    return this.asWritingEntitiesTaskGroup({
      async writingTemplateTask({ application, entities }) {
        await Promise.all(
          entities
            .filter(entity => !entity.builtIn && !entity.skipServer)
            .map(entity =>
              this.writeFiles({
                blocks: [
                  javaMainPackageTemplatesBlock({
                    relativePath: '_entityPackage_',
                    templates: ['domain/_persistClass_.java.jhi'],
                  }),
                ],
                context: { ...application, ...entity },
              }),
            ),
        );
      },
    });
  }

  get [BaseApplicationGenerator.WRITING_EACH_ENTITY]() {
    return this.asWritingEachEntityTaskGroup({
      async writingEachEntityTemplateTask({ entity, application }) {
        this.writeFiles({
          blocks: [
            javaMainPackageTemplatesBlock({
              relativePath: '_entityPackage_',
              templates: [
                'service/criteria/_entityClass_Criteria.java',
                'service/dto/_dtoClass_.java',
                'service/mapper/_entityClass_Mapper.java',
              ],
            }),
          ],
          context: { ...application, ...entity },
        });
      },
    });
  }

  get [BaseApplicationGenerator.POST_WRITING_ENTITIES]() {
    return this.asPostWritingEntitiesTaskGroup({
      lombokServicesAndResources({ application, entities }) {
        const { lombokConstructor, lombokLog, srcMainJava } = application;
        if (!lombokConstructor && !lombokLog) return;

        for (const entity of entities.filter(entity => !entity.builtIn && !entity.skipServer)) {
          const { entityAbsolutePackage, entityClass } = entity;
          const packageFolder = `${srcMainJava}${entityAbsolutePackage.replaceAll('.', '/')}/`;
          const classes = {
            [`${packageFolder}service/${entityClass}Service.java`]: `${entityClass}Service`,
            [`${packageFolder}service/impl/${entityClass}ServiceImpl.java`]: `${entityClass}ServiceImpl`,
            [`${packageFolder}service/${entityClass}QueryService.java`]: `${entityClass}QueryService`,
            [`${packageFolder}web/rest/${entityClass}Resource.java`]: `${entityClass}Resource`,
          };
          for (const [file, className] of Object.entries(classes)) {
            this.editFile(file, { ignoreNonExisting: true }, content => {
              let result = content;
              if (lombokLog) result = replaceLoggerWithSlf4j(result, className);
              if (lombokConstructor) result = replaceConstructorWithRequiredArgsConstructor(result, className);
              return result;
            });
          }
        }
      },
    });
  }
}
