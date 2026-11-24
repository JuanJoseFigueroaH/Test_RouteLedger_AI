import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SearchDeliveriesQueryDto {
  @ApiProperty({
    description: 'Search term — matches merchant name, courier name, or tracking number',
    example: 'Tienda',
    minLength: 2,
    maxLength: 100,
  })
  @IsNotEmpty({ message: 'Search term is required' })
  @IsString()
  @MinLength(2, { message: 'Search term must be at least 2 characters' })
  @MaxLength(100, { message: 'Search term must not exceed 100 characters' })
  @Matches(/^[^\x00-\x08\x0B\x0C\x0E-\x1F]*$/, {
    message: 'Search term contains invalid control characters',
  })
  q!: string;

  @ApiPropertyOptional({ description: 'Page number (1-based)', example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ description: 'Results per page (max 50)', example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
