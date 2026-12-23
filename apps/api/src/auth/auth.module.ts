import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { GitHubAccount, GitHubAccountSchema } from '../schemas/github.schemas';
import { PasskeyCredential, PasskeyCredentialSchema } from '../schemas/passkey.schema';
import { Session, SessionSchema } from '../schemas/session.schema';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasskeyController } from './passkey.controller';
import { PasskeyService } from './passkey.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
    MongooseModule.forFeature([
      { name: Session.name, schema: SessionSchema },
      { name: GitHubAccount.name, schema: GitHubAccountSchema },
      { name: PasskeyCredential.name, schema: PasskeyCredentialSchema },
    ]),
  ],
  controllers: [AuthController, PasskeyController],
  providers: [AuthService, PasskeyService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
