import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class UserEntity {
  @Expose()
  id!: string;

  @Expose()
  username!: string;

  @Expose()
  email!: string;

  @Expose()
  displayName!: string;

  @Expose()
  avatar!: string;

  @Expose()
  roles!: string[];

  @Expose()
  isOnline!: boolean;

  @Expose()
  lastSeen!: Date;

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }

  hasRole(role: string): boolean {
    return this.roles.includes(role);
  }

  isAdmin(): boolean {
    return this.hasRole('admin');
  }

  isModerator(): boolean {
    return this.hasRole('moderator');
  }
}