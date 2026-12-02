import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import { defaultHelpers as helpers, result } from 'generator-jhipster/testing';

const SUB_GENERATOR = 'spring-boot';
const BLUEPRINT_NAMESPACE = `jhipster:${SUB_GENERATOR}`;

const ALL_CLASSES = ['criteria', 'dto', 'entity', 'mapper'];
const PACKAGE_FOLDER = 'src/main/java/com/mycompany/myapp';

const readSampleEntities = sample =>
  ['Blog', 'Post', 'Tag', 'Author']
    .map(name =>
      JSON.parse(
        readFileSync(
          new URL(`../../.blueprint/generate-sample/templates/samples/${sample}/.jhipster/${name}.json`, import.meta.url),
          'utf8',
        ),
      ),
    )
    .map(entity => ({ ...entity, changelogDate: entity.annotations?.changelogDate }));

const sqlEntities = readSampleEntities('sample-maven-app');
const mongodbEntities = readSampleEntities('sample-mongodb-app');

const runGenerator = async (config, { entities = sqlEntities, options = {} } = {}) => {
  await helpers
    .run(BLUEPRINT_NAMESPACE)
    .withJHipsterConfig(config, entities)
    .withOptions({ ignoreNeedlesError: true, ...options })
    .withJHipsterGenerators()
    .withConfiguredBlueprint()
    .withBlueprintConfig({});
};

const assertLombokEntity = () => {
  const file = `${PACKAGE_FOLDER}/domain/Post.java`;
  result.assertFileContent(file, 'import lombok.*;');
  result.assertFileContent(file, /@Getter\n@Setter\n@NoArgsConstructor\n@ToString\n/);
  result.assertNoFileContent(file, /^@Generated$/m);
  result.assertNoFileContent(file, 'public String getTitle()');
  result.assertNoFileContent(file, 'public void setTitle(');
  result.assertNoFileContent(file, 'public String toString()');
  // fluent methods and add/remove helpers are kept
  result.assertFileContent(file, 'public Post title(String title)');
  result.assertFileContent(file, 'public Post addTag(Tag tag)');
};

const assertRelationshipsExcludedFromToString = () => {
  const domain = `${PACKAGE_FOLDER}/domain`;
  // bidirectional many-to-one / one-to-many
  result.assertFileContent(`${domain}/Post.java`, /@ToString\.Exclude[^;]*private Blog blog;/);
  result.assertFileContent(`${domain}/Blog.java`, /@ToString\.Exclude[^;]*private Set<Post> posts/);
  // bidirectional many-to-many
  result.assertFileContent(`${domain}/Post.java`, /@ToString\.Exclude[^;]*private Set<Tag> tags/);
  result.assertFileContent(`${domain}/Tag.java`, /@ToString\.Exclude[^;]*private Set<Post> entries/);
  // bidirectional one-to-one
  result.assertFileContent(`${domain}/Blog.java`, /@ToString\.Exclude[^;]*private Author author;/);
  result.assertFileContent(`${domain}/Author.java`, /@ToString\.Exclude[^;]*private Blog blog;/);
  // unidirectional many-to-one and self reference
  result.assertFileContent(`${domain}/Post.java`, /@ToString\.Exclude[^;]*private Author author;/);
  result.assertFileContent(`${domain}/Tag.java`, /@ToString\.Exclude[^;]*private Tag parent;/);
  // plain fields are kept
  result.assertNoFileContent(`${domain}/Post.java`, /@ToString\.Exclude[^;]*private String title;/);
};

describe('SubGenerator spring-boot of lombok JHipster blueprint', () => {
  describe('run with default config', () => {
    beforeAll(async () => {
      await helpers
        .run(BLUEPRINT_NAMESPACE)
        .withJHipsterConfig()
        .withOptions({ ignoreNeedlesError: true })
        .withJHipsterGenerators()
        .withConfiguredBlueprint()
        .withBlueprintConfig();
    });

    it('should succeed', () => {
      expect(result.getStateSnapshot()).toMatchSnapshot();
    });
  });

  for (const buildTool of ['maven', 'gradle']) {
    describe(`with ${buildTool} and all lombok classes`, () => {
      beforeAll(async () => {
        await runGenerator({ buildTool, lombok: ALL_CLASSES });
      });

      it('should generate lombok.config', () => {
        result.assertFileContent('lombok.config', 'config.stopBubbling = true');
        result.assertFileContent('lombok.config', 'lombok.addLombokGeneratedAnnotation = true');
      });

      it('should generate the entity with lombok', () => {
        assertLombokEntity();
      });

      it('should exclude relationships from toString', () => {
        assertRelationshipsExcludedFromToString();
      });

      it('should keep setters that maintain the back reference', () => {
        result.assertFileContent(`${PACKAGE_FOLDER}/domain/Tag.java`, 'public void setEntries(Set<Post> posts)');
        result.assertFileContent(`${PACKAGE_FOLDER}/domain/Author.java`, 'public void setBlog(Blog blog)');
      });

      it('should generate the DTO with lombok', () => {
        const file = `${PACKAGE_FOLDER}/service/dto/PostDTO.java`;
        result.assertFileContent(file, 'import lombok.*;');
        result.assertFileContent(file, '@Getter\n@Setter\n@NoArgsConstructor\n@ToString\n@SuppressWarnings');
        result.assertFileContent(file, '@NotNull');
        result.assertNoFileContent(file, 'public String getTitle()');
        result.assertNoFileContent(file, 'public String toString()');
        result.assertNoFileContent(file, '@Builder');
      });

      it('should generate the Criteria with lombok', () => {
        const file = `${PACKAGE_FOLDER}/service/criteria/PostCriteria.java`;
        result.assertFileContent(file, '@Getter\n@Setter\n@SuppressWarnings');
        result.assertNoFileContent(file, 'public StringFilter getTitle()');
        result.assertNoFileContent(file, 'public Boolean getDistinct()');
        result.assertFileContent(file, 'public Optional<StringFilter> optionalTitle()');
      });

      it('should generate the Mapper with lombok options', () => {
        const file = `${PACKAGE_FOLDER}/service/mapper/PostMapper.java`;
        result.assertFileContent(
          file,
          'builder = @Builder(disableBuilder = true),\n    collectionMappingStrategy = CollectionMappingStrategy.ADDER_PREFERRED',
        );
        // no unmapped target warnings for DTO -> entity mappings (inverse relationships, remove* helpers)
        result.assertFileContent(
          file,
          /@BeanMapping\(unmappedTargetPolicy = ReportingPolicy\.IGNORE\)\n\s+Post toEntity\(PostDTO postDTO\);/,
        );
        result.assertFileContent(
          file,
          /@BeanMapping\(\s*nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy\.IGNORE,\s*unmappedTargetPolicy = ReportingPolicy\.IGNORE\s*\)\n\s+void partialUpdate\(@MappingTarget Post entity, PostDTO dto\);/,
        );
        result.assertFileContent(`${PACKAGE_FOLDER}/service/mapper/AuthorMapper.java`, 'Author toEntity(AuthorDTO authorDTO);');
      });

      it('should keep JHipster constructors and loggers (opt-in options)', () => {
        result.assertFileContent(`${PACKAGE_FOLDER}/service/PostService.java`, 'public PostService(');
        result.assertFileContent(`${PACKAGE_FOLDER}/service/PostService.java`, 'LoggerFactory.getLogger(PostService.class)');
        result.assertNoFileContent('lombok.config', 'lombok.log.fieldName');
      });

      if (buildTool === 'maven') {
        it('should add lombok to pom.xml', () => {
          result.assertFileContent('pom.xml', '<artifactId>lombok</artifactId>');
          result.assertFileContent('pom.xml', '<artifactId>lombok-mapstruct-binding</artifactId>');
          result.assertNoFileContent('pom.xml', '<lombok.version>');
        });
      } else {
        it('should add lombok to the gradle build', () => {
          result.assertNoFileContent('gradle/libs.versions.toml', 'org.projectlombok:lombok"');
          result.assertFileContent('gradle/libs.versions.toml', 'org.projectlombok:lombok-mapstruct-binding');
          result.assertFileContent('build.gradle', 'compileOnly "org.projectlombok:lombok"');
          result.assertFileContent('build.gradle', 'annotationProcessor "org.projectlombok:lombok"');
          result.assertFileContent('build.gradle', 'annotationProcessor libs.lombok.mapstruct.binding');
          // generated sources must not be a main source folder (breaks recompilation with Lombok + MapStruct)...
          result.assertNoFileContent('build.gradle', /srcDirs \+= \["build\/generated\/sources\/annotationProcessor\/java\/main"\]/);
          // ...but they stay visible in Eclipse
          result.assertFileContent(
            'build.gradle',
            /eclipse \{\n\s+classpath \{\n\s+file \{\n\s+whenMerged \{[^}]*new org\.gradle\.plugins\.ide\.eclipse\.model\.SourceFolder\("build\/generated\/sources\/annotationProcessor\/java\/main", null\)/,
          );
        });
      }
    });
  }

  describe('with lombokDtoBuilder', () => {
    beforeAll(async () => {
      await runGenerator({ lombok: ALL_CLASSES, lombokDtoBuilder: true });
    });

    it('should add the builder to DTOs', () => {
      const file = `${PACKAGE_FOLDER}/service/dto/PostDTO.java`;
      result.assertFileContent(file, '@ToString\n@AllArgsConstructor\n@Builder\n@SuppressWarnings');
      result.assertFileContent(file, /@Builder\.Default\n\s+private Set<TagDTO> tags = new HashSet<>\(\);/);
    });

    it('should not add the builder to entities', () => {
      result.assertNoFileContent(`${PACKAGE_FOLDER}/domain/Post.java`, '@Builder');
    });
  });

  describe('with lombok classes passed as CLI option', () => {
    beforeAll(async () => {
      await runGenerator({}, { options: { lombok: ['dto'] } });
    });

    it('should store the option in .yo-rc.json', () => {
      result.assertJsonFileContent('.yo-rc.json', { 'generator-jhipster': { lombok: ['dto'] } });
    });

    it('should apply lombok to the selected classes only', () => {
      result.assertFileContent(`${PACKAGE_FOLDER}/service/dto/PostDTO.java`, 'import lombok.*;');
      result.assertNoFileContent(`${PACKAGE_FOLDER}/domain/Post.java`, 'lombok');
      result.assertNoFileContent(`${PACKAGE_FOLDER}/service/criteria/PostCriteria.java`, 'lombok');
      result.assertFileContent(`${PACKAGE_FOLDER}/service/mapper/PostMapper.java`, '@Mapper(componentModel = "spring")');
    });
  });

  describe('with reactive SQL', () => {
    beforeAll(async () => {
      await runGenerator({ reactive: true, lombok: ALL_CLASSES });
    });

    it('should generate the entity with lombok', () => {
      assertLombokEntity();
      assertRelationshipsExcludedFromToString();
    });

    it('should generate the Criteria with lombok', () => {
      const file = `${PACKAGE_FOLDER}/domain/criteria/PostCriteria.java`;
      result.assertFileContent(file, '@Getter\n@Setter\n@SuppressWarnings');
      result.assertNoFileContent(file, 'public StringFilter getTitle()');
    });
  });

  describe('with MongoDB', () => {
    beforeAll(async () => {
      await runGenerator(
        { databaseType: 'mongodb', devDatabaseType: 'mongodb', prodDatabaseType: 'mongodb', lombok: ALL_CLASSES },
        { entities: mongodbEntities },
      );
    });

    it('should generate the entity with lombok', () => {
      assertLombokEntity();
      assertRelationshipsExcludedFromToString();
    });

    it('should generate the DTO with lombok', () => {
      result.assertFileContent(`${PACKAGE_FOLDER}/service/dto/PostDTO.java`, 'import lombok.*;');
    });
  });

  const assertConstructorAndLog = classes => {
    for (const [file, className] of classes) {
      const path = `${PACKAGE_FOLDER}/${file}`;
      result.assertNoFileContent(path, `public ${className}(`);
      result.assertNoFileContent(path, 'LoggerFactory');
      result.assertFileContent(
        path,
        new RegExp(`@(Slf4j|RequiredArgsConstructor)\\n@(Slf4j|RequiredArgsConstructor)\\npublic class ${className}\\b`),
      );
      result.assertFileContent(path, 'LOG.debug(');
    }
  };

  describe('with constructor and log', () => {
    beforeAll(async () => {
      await runGenerator({ lombok: [...ALL_CLASSES, 'constructor', 'log'] });
    });

    it('should configure the Lombok logger field name', () => {
      result.assertFileContent('lombok.config', 'lombok.log.fieldName = LOG');
    });

    it('should use @RequiredArgsConstructor and @Slf4j in services, query services and resources', () => {
      assertConstructorAndLog([
        ['service/PostService.java', 'PostService'],
        ['service/PostQueryService.java', 'PostQueryService'],
        ['web/rest/PostResource.java', 'PostResource'],
      ]);
      result.assertFileContent(`${PACKAGE_FOLDER}/web/rest/PostResource.java`, 'private final PostService postService;');
    });

    it('should not touch JHipster built-in classes', () => {
      result.assertFileContent(`${PACKAGE_FOLDER}/service/UserService.java`, 'LoggerFactory.getLogger(UserService.class)');
    });
  });

  describe('with constructor and log and serviceImpl', () => {
    beforeAll(async () => {
      await runGenerator(
        { lombok: ['constructor', 'log'] },
        { entities: sqlEntities.map(entity => ({ ...entity, service: 'serviceImpl' })) },
      );
    });

    it('should use @RequiredArgsConstructor and @Slf4j in service implementations', () => {
      assertConstructorAndLog([
        ['service/impl/PostServiceImpl.java', 'PostServiceImpl'],
        ['web/rest/PostResource.java', 'PostResource'],
      ]);
      result.assertFileContent(`${PACKAGE_FOLDER}/service/PostService.java`, 'public interface PostService');
    });

    it('should add lombok even without lombok managed classes', () => {
      result.assertFileContent('pom.xml', '<artifactId>lombok</artifactId>');
      result.assertNoFileContent(`${PACKAGE_FOLDER}/domain/Post.java`, 'lombok');
    });
  });

  describe('with constructor and log and reactive', () => {
    beforeAll(async () => {
      await runGenerator({ reactive: true, lombok: ['constructor', 'log'] });
    });

    it('should use @RequiredArgsConstructor and @Slf4j', () => {
      assertConstructorAndLog([
        ['service/PostService.java', 'PostService'],
        ['web/rest/PostResource.java', 'PostResource'],
      ]);
    });
  });

  describe('with no lombok classes selected', () => {
    beforeAll(async () => {
      await runGenerator({ buildTool: 'maven', lombok: [] });
    });

    it('should generate plain JHipster classes', () => {
      result.assertNoFile('lombok.config');
      result.assertNoFileContent(`${PACKAGE_FOLDER}/domain/Post.java`, 'lombok');
      result.assertFileContent(`${PACKAGE_FOLDER}/domain/Post.java`, 'public String getTitle()');
      result.assertNoFileContent(`${PACKAGE_FOLDER}/service/dto/PostDTO.java`, 'lombok');
      result.assertNoFileContent(`${PACKAGE_FOLDER}/service/criteria/PostCriteria.java`, 'lombok');
      result.assertFileContent(`${PACKAGE_FOLDER}/service/mapper/PostMapper.java`, '@Mapper(componentModel = "spring")');
      result.assertNoFileContent('pom.xml', 'lombok');
    });
  });
});
