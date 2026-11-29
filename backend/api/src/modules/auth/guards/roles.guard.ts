import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ParticipantRole } from '@prisma/client';
import type { Request } from 'express';
import { IS_PUBLIC_KEY, type JwtUserPayload } from './jwt-auth.guard.js';

export const ROLES_KEY = 'minenet_roles';
export const Roles = (...roles: ParticipantRole[]) =>
  SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<ParticipantRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtUserPayload }>();

    // In dev mode (AUTH_ENABLED=false) without a JWT or x-dev-roles header, stay open for Swagger testing
    if (!req.user && process.env.AUTH_ENABLED !== 'true') {
      return true;
    }

    const userRoles = req.user?.roles ?? [];
    if (userRoles.includes(ParticipantRole.ADMIN)) {
      return true;
    }

    const allowed = requiredRoles.some((r) => userRoles.includes(r));
    if (!allowed) {
      throw new ForbiddenException(
        `Requires one of roles: ${requiredRoles.join(', ')}`,
      );
    }
    return true;
  }
}
