import BaseApplicationGenerator from 'generator-jhipster/generators/base-application';
import { javaMainPackageTemplatesBlock } from 'generator-jhipster/generators/java/support';

// Not managed by the Spring Boot BOM.
const LOMBOK_MAPSTRUCT_BINDING_VERSION = '0.2.0';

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
        application.lombokDtoBuilder = application.lombokDto && Boolean(this.jhipsterConfigWithDefaults.lombokDtoBuilder);
      },
    });
  }

  get [BaseApplicationGenerator.WRITING]() {
    return this.asWritingTaskGroup({
      async writeLombokConfig({ application }) {
        const { lombokCriteria, lombokDto, lombokEntity, lombokMapper } = application;
        if (!lombokCriteria && !lombokDto && !lombokEntity && !lombokMapper) return;
        await this.writeFiles({ templates: ['lombok.config'], context: application });
      },
    });
  }

  get [BaseApplicationGenerator.POST_WRITING]() {
    return this.asPostWritingTaskGroup({
      addLombokDependencies({ application, source }) {
        const { lombokCriteria, lombokDto, lombokEntity, lombokMapper } = application;
        if (!lombokCriteria && !lombokDto && !lombokEntity && !lombokMapper) return;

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
      removeGeneratedSourcesFromGradleSourceSet({ application }) {
        const { buildToolGradle, lombokCriteria, lombokDto, lombokEntity, lombokMapper } = application;
        if (!buildToolGradle || (!lombokCriteria && !lombokDto && !lombokEntity && !lombokMapper)) return;

        // JHipster's `eclipse { sourceSets { ... } }` block resolves `sourceSets` to the Gradle project, so the annotation
        // processor output becomes a main source folder. Lombok disables Gradle incremental annotation processing, so the
        // next compilation sees the generated MapStruct implementations as sources and fails with
        // "No implementation was created for XxxMapper due to having a problem in the erroneous element".
        this.editFile('build.gradle', { ignoreNonExisting: true }, content =>
          content.replace(
            /\neclipse \{\n\s*sourceSets \{\n\s*main \{\n\s*java \{\n\s*srcDirs \+= \["build\/generated\/sources\/annotationProcessor\/java\/main"\]\n\s*\}\n\s*\}\n\s*\}\n\}\n/,
            '\n',
          ),
        );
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
}
