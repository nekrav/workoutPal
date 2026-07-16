import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

/**
 * Password hashing. Uses bcrypt with a per-hash salt — a real, industry
 * standard replacement for the mobile app's throwaway mock digest (which only
 * ever existed to avoid storing plaintext in the on-device simulation).
 */
@Injectable()
export class PasswordService {
  private readonly saltRounds = 12;

  async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.saltRounds);
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
