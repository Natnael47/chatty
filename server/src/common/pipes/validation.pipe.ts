import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  Logger,
  PipeTransform,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';

interface ValidationErrorDetail {
  field: string;
  value: unknown;
  constraints: string[];
  children?: ValidationErrorDetail[];
}

@Injectable()
export class ValidationPipe implements PipeTransform<unknown> {
  private readonly logger = new Logger(ValidationPipe.name);

  async transform(
    value: unknown,
    metadata: ArgumentMetadata,
  ): Promise<unknown> {
    const { metatype } = metadata;

    if (!metatype || !this.toValidate(metatype)) {
      return value;
    }

    const object = plainToInstance(metatype, value);
    const errors = await validate(object, {
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validationError: {
        target: false,
        value: true,
      },
    });

    if (errors.length > 0) {
      const formattedErrors = this.formatErrors(errors);
      this.logger.warn(
        `⚠️ Validation failed: ${JSON.stringify(formattedErrors)}`,
      );
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors: formattedErrors,
        timestamp: new Date().toISOString(),
      });
    }

    return object;
  }

  private toValidate(metatype: new (...args: never[]) => unknown): boolean {
    const types: Array<new (...args: never[]) => unknown> = [
      String,
      Boolean,
      Number,
      Array,
      Object,
    ];
    return !types.includes(metatype);
  }

  private formatErrors(
    errors: ValidationError[],
    parentPath = '',
  ): ValidationErrorDetail[] {
    const formattedErrors: ValidationErrorDetail[] = [];

    for (const error of errors) {
      const fieldPath = parentPath
        ? `${parentPath}.${error.property}`
        : error.property;

      const errorDetail: ValidationErrorDetail = {
        field: fieldPath,
        value: error.value,
        constraints: error.constraints ? Object.values(error.constraints) : [],
      };

      if (error.children && error.children.length > 0) {
        errorDetail.children = this.formatErrors(error.children, fieldPath);
      }

      formattedErrors.push(errorDetail);
    }

    return formattedErrors;
  }
}
