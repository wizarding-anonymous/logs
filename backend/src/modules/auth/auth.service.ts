import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { User } from './user.entity';
import { OrgMember } from '../org/org-member.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(OrgMember) private readonly members: Repository<OrgMember>,
    private readonly jwt: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<User> {
    const user = await this.users.findOne({ where: { email } });
    if (!user || !user.password_hash) throw new UnauthorizedException('Invalid credentials');
    const ok = await argon2.verify(user.password_hash, password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    return user;
  }

  async issueTokens(user: User) {
    const payload = { sub: user.id, email: user.email, locale: user.locale, roles: user.roles || [] };
    return {
      access_token: await this.jwt.signAsync(payload),
    };
  }

  async signup(email: string, password: string, locale: 'ru' | 'cn' | 'en' = 'ru') {
    const existing = await this.users.findOne({ where: { email } });
    if (existing) throw new UnauthorizedException('User exists');
    const password_hash = await argon2.hash(password);
    const user = this.users.create({ email, password_hash, locale, roles: ['importer_buyer'] });
    await this.users.save(user);
    return this.issueTokens(user);
  }

  async me(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Unknown user');
    const memberships = await this.members.find({ where: { user: { id: userId } as any }, relations: ['org'] });
    return {
      user: { id: user.id, email: user.email, locale: user.locale, roles: user.roles },
      memberships: memberships.map((m) => ({ org: m.org, role: m.role })),
    };
  }
}
