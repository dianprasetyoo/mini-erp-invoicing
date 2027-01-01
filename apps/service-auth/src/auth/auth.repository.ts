import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const withPermissions = {
  role: { include: { permissions: { include: { permission: true } } } },
} satisfies Prisma.UserInclude;

export type UserWithPermissions = Prisma.UserGetPayload<{ include: typeof withPermissions }>;

const sessionWithUser = { user: { include: withPermissions } } satisfies Prisma.UserSessionInclude;

export type SessionWithUser = Prisma.UserSessionGetPayload<{ include: typeof sessionWithUser }>;

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUserByEmail(email: string): Promise<UserWithPermissions | null> {
    return this.prisma.user.findUnique({ where: { email }, include: withPermissions });
  }

  findUserById(id: string): Promise<UserWithPermissions | null> {
    return this.prisma.user.findUnique({ where: { id }, include: withPermissions });
  }

  createSession(data: Prisma.UserSessionUncheckedCreateInput) {
    return this.prisma.userSession.create({ data });
  }

  findSessionByTokenHash(tokenHash: string): Promise<SessionWithUser | null> {
    return this.prisma.userSession.findUnique({ where: { tokenHash }, include: sessionWithUser });
  }

  findSessionByPreviousHash(previousHash: string): Promise<SessionWithUser | null> {
    return this.prisma.userSession.findFirst({ where: { previousHash }, include: sessionWithUser });
  }

  // only updates if the token is still the current one, so two parallel refreshes can't both rotate
  async rotateSession(
    id: string,
    currentHash: string,
    data: { tokenHash: string; expiresAt: Date },
  ): Promise<boolean> {
    const { count } = await this.prisma.userSession.updateMany({
      where: { id, tokenHash: currentHash, revokedAt: null },
      data: { ...data, previousHash: currentHash, lastUsedAt: new Date() },
    });
    return count === 1;
  }

  // matches the current or the previous token, so logging out right after a refresh still works
  async revokeUserSessionByHash(userId: string, hash: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null, OR: [{ tokenHash: hash }, { previousHash: hash }] },
      data: { revokedAt: new Date() },
    });
  }

  async revokeSession(id: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
