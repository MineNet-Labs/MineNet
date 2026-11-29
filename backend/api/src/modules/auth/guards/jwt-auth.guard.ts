import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export const IS_PUBLIC_KEY = 'minenet_is_public';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export type JwtUserPayload = {
  sub: string;
  email?: string | null;
  walletAddress?: string | null;
  roles: string[];
  staffRoles?: string[];
  organizationId?: string | null;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtUserPayload }>();

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      try {
        req.user = await this.jwtService.verifyAsync<JwtUserPayload>(token);
        return true;
      } catch {
        throw new UnauthorizedException('Invalid or expired token');
      }
    }

    const authEnabled = process.env.AUTH_ENABLED === 'true';
    if (!authEnabled) {
      // Dev mode: allow simulating roles via x-dev-roles header (e.g. "MINER,INSPECTOR")
      const devRolesHeader = req.headers['x-dev-roles'];
      if (typeof devRolesHeader === 'string' && devRolesHeader.trim()) {
        req.user = {
          sub: 'dev-user',
          roles: devRolesHeader
            .split(',')
            .map((r) => r.trim().toUpperCase())
            .filter(Boolean),
        };
      }
      return true;
    }

    throw new UnauthorizedException('Missing Bearer token');
  }
}
