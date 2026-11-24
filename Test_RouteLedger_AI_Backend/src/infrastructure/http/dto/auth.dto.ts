import { IsString, IsNotEmpty, IsEmail, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MerchantInfoDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
}

export class LoginRequestDto {
  @ApiProperty({ description: 'User email', example: 'admin@routeledger.com' })
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({ description: 'User password', example: 'admin123' })
  @IsNotEmpty()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class LoginResponseDto {
  @ApiProperty({ description: 'JWT access token' })
  accessToken!: string;

  @ApiProperty({ description: 'Token expiration in seconds' })
  expiresIn!: number;

  @ApiProperty({ description: 'User info' })
  user!: {
    id: string;
    email: string;
    role: string;
    merchantIds: string[];
    merchants: MerchantInfoDto[];
  };

  static from(
    token: string,
    expiresIn: number,
    user: {
      id: string;
      email: string;
      role: string;
      merchantIds: string[];
      merchants: { id: string; name: string }[];
    },
  ): LoginResponseDto {
    const dto = new LoginResponseDto();
    dto.accessToken = token;
    dto.expiresIn = expiresIn;
    dto.user = user;
    return dto;
  }
}

export class MeResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() email!: string;
  @ApiProperty() role!: string;
  @ApiProperty({ type: [String] }) merchantIds!: string[];
  @ApiProperty({ type: [MerchantInfoDto] }) merchants!: MerchantInfoDto[];

  static from(user: {
    userId: string;
    email: string;
    role: string;
    merchantIds: string[];
    merchants: { id: string; name: string }[];
  }): MeResponseDto {
    const dto = new MeResponseDto();
    dto.id = user.userId;
    dto.email = user.email;
    dto.role = user.role;
    dto.merchantIds = user.merchantIds;
    dto.merchants = user.merchants;
    return dto;
  }
}
