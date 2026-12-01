/**
 * JHipster templates overridden by this blueprint.
 * Key: path of the blueprint template (relative to generators/spring-boot/templates).
 * Value: path of the upstream template (relative to generator-jhipster/dist/generators).
 */
export const OVERRIDDEN_TEMPLATES = {
  'src/main/java/_package_/_entityPackage_/domain/_persistClass_.java.jhi.ejs':
    'java/generators/domain/templates/src/main/java/_package_/_entityPackage_/domain/_persistClass_.java.jhi.ejs',
  'src/main/java/_package_/_entityPackage_/service/criteria/_entityClass_Criteria.java.ejs':
    'spring-boot/templates/src/main/java/_package_/_entityPackage_/service/criteria/_entityClass_Criteria.java.ejs',
  'src/main/java/_package_/_entityPackage_/service/dto/_dtoClass_.java.ejs':
    'spring-boot/templates/src/main/java/_package_/_entityPackage_/service/dto/_dtoClass_.java.ejs',
  'src/main/java/_package_/_entityPackage_/service/mapper/_entityClass_Mapper.java.ejs':
    'spring-boot/templates/src/main/java/_package_/_entityPackage_/service/mapper/_entityClass_Mapper.java.ejs',
};
