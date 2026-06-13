import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto, UpdatePasswordDto } from './dto/update-user.dto';
import { IUserResponse } from './interfaces/user.interface';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);
  private readonly SALT_ROUNDS = 12;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<IUserResponse> {
    // Check for existing user
    const existingUser = await this.userModel.findOne({
      $or: [
        { username: createUserDto.username },
        { email: createUserDto.email },
      ],
    });

    if (existingUser) {
      if (existingUser.username === createUserDto.username) {
        throw new ConflictException('Username already exists');
      }
      throw new ConflictException('Email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
      createUserDto.password,
      this.SALT_ROUNDS,
    );

    const createdUser = new this.userModel({
      ...createUserDto,
      password: hashedPassword,
      roles: createUserDto.roles ?? ['user'],
    });

    const savedUser = await createdUser.save();
    this.logger.log(`User created: ${savedUser.username}`);

    return this.toResponseObject(savedUser);
  }

  async findAll(): Promise<IUserResponse[]> {
    const users = await this.userModel.find().exec();
    return users.map((user) => this.toResponseObject(user));
  }

  async findById(id: string): Promise<IUserResponse> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }
    return this.toResponseObject(user);
  }

  async findByUsername(username: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ username })
      .select('+password')
      .exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email })
      .select('+password')
      .exec();
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<IUserResponse> {
    // Check for conflicts
    if (updateUserDto.username || updateUserDto.email) {
      const conflictQuery: Record<string, string>[] = [];
      if (updateUserDto.username) {
        conflictQuery.push({ username: updateUserDto.username });
      }
      if (updateUserDto.email) {
        conflictQuery.push({ email: updateUserDto.email });
      }

      const existingUser = await this.userModel.findOne({
        $or: conflictQuery,
        _id: { $ne: id },
      });

      if (existingUser) {
        if (existingUser.username === updateUserDto.username) {
          throw new ConflictException('Username already taken');
        }
        throw new ConflictException('Email already in use');
      }
    }

    const updatedUser = await this.userModel
      .findByIdAndUpdate(id, updateUserDto, {
        new: true,
        runValidators: true,
      })
      .exec();

    if (!updatedUser) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    this.logger.log(`User updated: ${updatedUser.username}`);
    return this.toResponseObject(updatedUser);
  }

  async updatePassword(
    id: string,
    updatePasswordDto: UpdatePasswordDto,
  ): Promise<void> {
    const user = await this.userModel.findById(id).select('+password').exec();

    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    const isPasswordValid = await bcrypt.compare(
      updatePasswordDto.currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(
      updatePasswordDto.newPassword,
      this.SALT_ROUNDS,
    );

    await this.userModel
      .findByIdAndUpdate(id, { password: hashedPassword })
      .exec();

    this.logger.log(`Password updated for user: ${user.username}`);
  }

  async updateOnlineStatus(
    id: string,
    isOnline: boolean,
  ): Promise<void> {
    await this.userModel
      .findByIdAndUpdate(id, {
        isOnline,
        lastSeen: new Date(),
      })
      .exec();
  }

  async remove(id: string): Promise<void> {
    const result = await this.userModel.findByIdAndDelete(id).exec();

    if (!result) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    this.logger.log(`User deleted: ${result.username}`);
  }

  async validateUser(
    username: string,
    password: string,
  ): Promise<UserDocument | null> {
    const user = await this.findByUsername(username);

    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  private toResponseObject(user: UserDocument): IUserResponse {
    const userObj = user.toObject();
    return {
      id: String(userObj._id),
      username: userObj.username,
      email: userObj.email,
      displayName: userObj.displayName,
      avatar: userObj.avatar,
      roles: userObj.roles,
      isOnline: userObj.isOnline,
      lastSeen: userObj.lastSeen,
      createdAt: userObj.createdAt,
      updatedAt: userObj.updatedAt,
    };
  }
}