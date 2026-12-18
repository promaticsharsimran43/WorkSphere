
import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function Match(
  property: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'Match',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [property],
      options: validationOptions,

      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const [relatedProperty] = args.constraints as [string];

          return value === (args.object as Record<string, unknown>)[relatedProperty];
        },

        defaultMessage(args: ValidationArguments) {
          const [relatedProperty] = args.constraints as [string];

          return `${args.property} must match ${relatedProperty}`;
        },
      },
    });
  };
}
