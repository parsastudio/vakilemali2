import { SessionDtoSchema, type SessionDto } from '~/domain/auth';

export function toSessionDto(authenticated: boolean): SessionDto {
  return SessionDtoSchema.parse({
    authenticated,
    role: authenticated ? 'admin' : null,
  });
}
