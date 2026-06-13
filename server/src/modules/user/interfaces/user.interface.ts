export interface IUser {
  _id: string;
  username: string;
  email: string;
  password: string;
  displayName: string;
  avatar: string;
  roles: string[];
  isOnline: boolean;
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserResponse {
  id: string;
  username: string;
  email: string;
  displayName: string;
  avatar: string;
  roles: string[];
  isOnline: boolean;
  lastSeen: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserWithoutPassword
  extends Omit<IUser, 'password'> {
  id: string;
}