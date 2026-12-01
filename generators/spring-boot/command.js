import { asCommand } from 'generator-jhipster';

export const LOMBOK_CLASSES = ['criteria', 'dto', 'entity', 'mapper'];

export default asCommand({
  configs: {
    lombok: {
      description: `Classes to manage with Lombok (${LOMBOK_CLASSES.join(', ')})`,
      cli: {
        type: Array,
      },
      jdl: {
        tokenType: 'quotedList',
        type: 'quotedList',
        tokenValuePattern: new RegExp(`^"(${LOMBOK_CLASSES.join('|')})"$`),
      },
      prompt: {
        type: 'checkbox',
        message: 'Choose classes to manage with lombok',
      },
      choices: [
        { name: 'Criteria', value: 'criteria' },
        { name: 'DTO', value: 'dto' },
        { name: 'Entity', value: 'entity' },
        { name: 'Mapper', value: 'mapper' },
      ],
      default: [...LOMBOK_CLASSES],
      scope: 'storage',
    },
    lombokDtoBuilder: {
      description: 'Add @Builder and @AllArgsConstructor to Lombok managed DTOs',
      cli: {
        type: Boolean,
      },
      jdl: {
        type: 'boolean',
        tokenType: 'BOOLEAN',
      },
      prompt: gen => ({
        type: 'confirm',
        message: 'Do you want to generate a Lombok builder for DTOs?',
        when: answers => (answers.lombok ?? gen.jhipsterConfigWithDefaults.lombok ?? []).includes('dto'),
      }),
      default: false,
      scope: 'storage',
    },
  },
});
