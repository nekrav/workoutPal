import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { UserRole, UserStatus } from '../common/domain/types';
import { normalizeEmail } from '../common/utils/email';
import { createId } from '../common/utils/id';
import { PasswordService } from '../auth/password.service';
import { User } from '../entities';
import { AccountDto } from './dto/account.dto';

export interface CreateUserInput {
  email: string;
  password: string;
  displayName: string;
  role?: UserRole;
  /**
   * Create the account already verified. Only for trusted, non-interactive
   * paths (the bootstrap admin, seeded demo players); real sign-ups must
   * leave this unset and prove the address through the emailed link.
   */
  emailVerified?: boolean;
}

export interface PaginatedUsers {
  items: User[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly passwords: PasswordService,
  ) {}

  /** UI-facing projection, identical to the mobile `Account` shape. */
  toAccount(user: User): AccountDto {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      emailVerified: user.emailVerifiedAt != null,
      createdAt: user.createdAt.toISOString(),
    };
  }

  /** Principal shape attached to authenticated requests. */
  toAuthenticated(user: User): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
    };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email: normalizeEmail(email) } });
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  async getByIdOrFail(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return user;
  }

  /**
   * Creates an account. Rejects a duplicate email with 409 (which the mobile
   * client maps to `email-taken`). The password is hashed before storage. The
   * account starts unverified unless the caller is a trusted seed path.
   */
  async createUser(input: CreateUserInput): Promise<User> {
    const email = normalizeEmail(input.email);

    if (await this.findByEmail(email)) {
      throw new ConflictException('That email already has an account.');
    }

    const user = this.users.create({
      id: createId('user'),
      email,
      displayName: input.displayName.trim(),
      passwordHash: await this.passwords.hash(input.password),
      role: input.role ?? 'user',
      status: 'active',
      emailVerifiedAt: input.emailVerified ? new Date() : null,
      emailVerificationTokenHash: null,
      emailVerificationExpiresAt: null,
      emailVerificationSentAt: null,
    });

    return this.users.save(user);
  }

  // -------------------------------------------------------------------------
  // Email verification state (logic lives in EmailVerificationService)
  // -------------------------------------------------------------------------

  findByEmailVerificationTokenHash(tokenHash: string): Promise<User | null> {
    return this.users.findOne({
      where: { emailVerificationTokenHash: tokenHash },
    });
  }

  /** Stores the hash of a freshly issued token, replacing any earlier one. */
  async setEmailVerificationToken(
    user: User,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<User> {
    return this.updateExisting(user.id, {
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpiresAt: expiresAt,
    });
  }

  /** Records a successful hand-off to the mailer (not delivery). */
  async markEmailVerificationSent(user: User, sentAt: Date): Promise<User> {
    return this.updateExisting(user.id, { emailVerificationSentAt: sentAt });
  }

  /**
   * Flags the address as verified and discards the outstanding token so the
   * link cannot be replayed. Idempotent: an already-verified account keeps its
   * original timestamp.
   */
  async markEmailVerified(user: User, verifiedAt: Date): Promise<User> {
    return this.updateExisting(
      user.id,
      {
        emailVerifiedAt: () => 'COALESCE("email_verified_at", :verifiedAt)',
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
      },
      { verifiedAt },
    );
  }

  async deleteOwnAccount(id: string): Promise<void> {
    // The database cascades owned rows atomically. Role/status are checked in
    // this same statement so a stale principal cannot delete a protected user.
    const result = await this.users.delete({
      id,
      role: 'user',
      status: 'active',
    });
    if (result.affected !== 1) {
      throw new ForbiddenException('This account cannot be deleted here.');
    }
  }

  // -------------------------------------------------------------------------
  // Admin operations
  // -------------------------------------------------------------------------

  async findAll(params: {
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedUsers> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
    const search = params.search?.trim();

    const where = search
      ? [{ email: ILike(`%${search}%`) }, { displayName: ILike(`%${search}%`) }]
      : {};

    const [items, total] = await this.users.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  count(): Promise<number> {
    return this.users.count();
  }

  countByRole(role: UserRole): Promise<number> {
    return this.users.count({ where: { role } });
  }

  async updateRole(id: string, role: UserRole): Promise<User> {
    return this.updateExisting(id, { role });
  }

  async updateStatus(id: string, status: UserStatus): Promise<User> {
    return this.updateExisting(id, { status });
  }

  async resetPassword(id: string, newPassword: string): Promise<User> {
    const passwordHash = await this.passwords.hash(newPassword);
    return this.updateExisting(id, { passwordHash });
  }

  private async updateExisting(
    id: string,
    fields: Parameters<Repository<User>['update']>[1],
    parameters: Record<string, unknown> = {},
  ): Promise<User> {
    // Unlike save(), an UPDATE cannot reinsert a deleted account from a
    // stale entity held by an in-flight email or admin request.
    const result = await this.users
      .createQueryBuilder()
      .update(User)
      .set(fields)
      .where({ id })
      .setParameters(parameters)
      .execute();
    if (result.affected !== 1) {
      throw new NotFoundException('User not found.');
    }
    return this.getByIdOrFail(id);
  }

  async remove(id: string): Promise<void> {
    const user = await this.getByIdOrFail(id);
    await this.users.remove(user);
  }
}
