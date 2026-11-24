import { IsString, IsNotEmpty, MinLength, MaxLength, IsOptional, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AgentChatRequestDto {
  @ApiProperty({
    description: 'User message to the agent',
    example: '¿Cuánto facturó el comercio X la semana pasada?',
    minLength: 1,
    maxLength: 1000,
  })
  @IsNotEmpty({ message: 'Message is required' })
  @IsString()
  @MinLength(1)
  @MaxLength(1000, { message: 'Message must not exceed 1000 characters' })
  message!: string;

  @ApiPropertyOptional({
    description: 'Optional conversation history for context',
    type: [Object],
  })
  @IsOptional()
  @IsArray()
  conversationHistory?: Array<{ role: string; content: string }>;
}

export class AgentChatResponseDto {
  @ApiProperty({
    description: 'Agent reply',
    example: 'El comercio X facturó $150,000 COP la semana pasada.',
  })
  reply!: string;

  @ApiProperty({ description: 'List of tools used to answer', example: ['getMerchantBilling'] })
  toolsUsed!: string[];

  static from(reply: string, toolsUsed: string[]): AgentChatResponseDto {
    const dto = new AgentChatResponseDto();
    dto.reply = reply;
    dto.toolsUsed = toolsUsed;
    return dto;
  }
}
