import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsIn,
  IsInt,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class Env {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: 'development' | 'test' | 'production' = 'development';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean)
      : value,
  )
  @ArrayNotEmpty()
  @IsUrl({ require_tld: false }, { each: true })
  CORS_ORIGINS: string[] = ['http://localhost:3000'];

  @IsString()
  @MinLength(32)
  GATEWAY_SECRET!: string;

  // shared with service-auth, which signs the tokens
  @IsString()
  @MinLength(32)
  JWT_SECRET!: string;

  @IsUrl({ require_tld: false })
  AUTH_SERVICE_URL = 'http://localhost:4001';

  @IsUrl({ require_tld: false })
  CUSTOMERS_SERVICE_URL = 'http://localhost:4002';

  @IsUrl({ require_tld: false })
  INVOICES_SERVICE_URL = 'http://localhost:4003';

  @Type(() => Number)
  @IsInt()
  @Min(100)
  SERVICE_TIMEOUT_MS: number = 5000;
}

export function validateEnv(config: Record<string, unknown>): Env {
  const env = plainToInstance(Env, config, { enableImplicitConversion: true });
  const errors = validateSync(env, { skipMissingProperties: false });

  if (errors.length > 0) {
    const problems = errors.flatMap((error) => Object.values(error.constraints ?? {}));
    throw new Error(`Invalid environment variables:\n- ${problems.join('\n- ')}`);
  }

  return env;
}
