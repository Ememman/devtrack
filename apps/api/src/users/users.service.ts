import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { UserProfile } from '@devtrack/shared-types';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';
import {
  UserPreference,
  UserPreferenceDocument,
} from '../schemas/user-preference.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(UserPreference.name)
    private readonly preferenceModel: Model<UserPreferenceDocument>,
  ) {}

  async findById(userId: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }
    return this.userModel.findById(userId).exec();
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase().trim() })
      .select('+passwordHash')
      .exec();
  }

  async findByEmailOrUsername(
    email: string,
    username: string,
  ): Promise<UserDocument | null> {
    return this.userModel
      .findOne({
        $or: [
          { email: email.toLowerCase().trim() },
          { username: username.trim() },
        ],
      })
      .exec();
  }

  async createUserWithPreferences(params: {
    name: string;
    username: string;
    email: string;
    passwordHash: string;
    timezone: string;
  }): Promise<UserDocument> {
    const trimmedUsername = params.username.trim();
    const user = await this.userModel.create({
      name: params.name.trim(),
      username: trimmedUsername,
      email: params.email.toLowerCase().trim(),
      passwordHash: params.passwordHash,
      avatarUrl: `https://api.multiavatar.com/${encodeURIComponent(trimmedUsername)}.svg`,
      timezone: params.timezone,
    });

    await this.preferenceModel.create({
      userId: user._id,
      timezone: params.timezone,
    });

    return user;
  }

  async findOrCreateOAuthUser(params: {
    provider: 'google' | 'github';
    providerId: string;
    email: string;
    name: string;
    preferredUsername: string;
    avatarUrl?: string;
  }): Promise<UserDocument> {
    const normalizedEmail = params.email.toLowerCase().trim();
    const providerField = params.provider === 'google' ? 'googleId' : 'githubId';

    let user = await this.userModel
      .findOne({
        $or: [{ [providerField]: params.providerId }, { email: normalizedEmail }],
      })
      .exec();

    if (user) {
      let modified = false;
      if (!user[providerField]) {
        user[providerField] = params.providerId;
        modified = true;
      }
      if (!user.authProviders.includes(params.provider)) {
        user.authProviders.push(params.provider);
        modified = true;
      }
      if (params.avatarUrl && !user.avatarUrl) {
        user.avatarUrl = params.avatarUrl;
        modified = true;
      }
      if (params.provider === 'github' && !user.githubConnected) {
        user.githubConnected = true;
        modified = true;
      }
      user.lastLoginAt = new Date();
      if (modified) {
        await user.save();
      } else {
        await this.markLastLogin(user._id);
      }
      return user;
    }

    // Generate a unique username if preferredUsername is already taken
    const baseUsername =
      params.preferredUsername
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 22) || 'developer';
    let candidate = baseUsername;
    let suffix = 1;
    while (await this.userModel.exists({ username: candidate })) {
      candidate = `${baseUsername}${suffix++}`;
    }

    user = await this.userModel.create({
      name: params.name.trim() || candidate,
      username: candidate,
      email: normalizedEmail,
      avatarUrl:
        params.avatarUrl ||
        `https://api.multiavatar.com/${encodeURIComponent(candidate)}.svg`,
      timezone: 'Asia/Manila',
      githubConnected: params.provider === 'github',
      [providerField]: params.providerId,
      authProviders: [params.provider],
      lastLoginAt: new Date(),
    });

    await this.preferenceModel.create({
      userId: user._id,
      timezone: 'Asia/Manila',
    });

    return user;
  }

  async markLastLogin(userId: Types.ObjectId): Promise<void> {
    await this.userModel
      .updateOne({ _id: userId }, { $set: { lastLoginAt: new Date() } })
      .exec();
  }

  async getProfileWithPreferences(userId: string) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const preferences = await this.preferenceModel
      .findOne({ userId: user._id })
      .lean()
      .exec();

    return {
      user: this.toUserProfile(user),
      preferences: preferences ?? null,
    };
  }

  toUserProfile(user: UserDocument): UserProfile {
    return {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      username: user.username,
      avatarUrl: user.avatarUrl,
      timezone: user.timezone,
      githubConnected: user.githubConnected,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
