import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
  Logger,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AgentChatRequestDto, AgentChatResponseDto } from '../dto/agent-chat.dto';
import {
  AgentChatUseCase,
  AgentAuthContext,
} from '@/application/use-cases/agent/agent-chat.use-case';
import { LlmMessage } from '@/application/ports/outbound/llm-provider.port';
import { AuthenticatedUser } from '../../security/jwt.strategy';
import { UserRole } from '@/domain/enums';

@ApiTags('Agent')
@ApiBearerAuth()
@Controller('api/v1/agent')
export class AgentController {
  private readonly logger = new Logger(AgentController.name);

  constructor(private readonly agentChatUseCase: AgentChatUseCase) {}

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  @ApiOperation({
    summary: 'Chat with the RouteLedger agent',
    description:
      'Send a message to the conversational agent. The agent uses tool calling to ' +
      'query deterministic backend services for merchant billing, courier stats, ' +
      'and delivery search. Authorization is enforced per-tool based on JWT claims.',
  })
  @ApiResponse({ status: 200, description: 'Agent response', type: AgentChatResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Not authenticated' })
  @ApiResponse({ status: 403, description: 'Unauthorized tool access' })
  async chat(
    @Body() dto: AgentChatRequestDto,
    @Request() req: { user: AuthenticatedUser },
  ): Promise<AgentChatResponseDto> {
    const user = req.user;

    const isAdmin = user.role === UserRole.ADMIN;

    const auth: AgentAuthContext = {
      userId: user.userId,
      authorizedMerchantIds: isAdmin ? null : user.merchantIds,
      authorizedCourierIds: null,
    };

    const history: LlmMessage[] = (dto.conversationHistory ?? [])
      .filter((m) => ['user', 'assistant'].includes(m.role))
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    const result = await this.agentChatUseCase.execute({
      message: dto.message,
      conversationHistory: history,
      auth,
    });

    for (const entry of result.auditLog) {
      this.logger.log(
        `[TOOL_AUDIT] tool=${entry.tool} authorized=${entry.authorized} ` +
          `user=${auth.userId}` +
          (entry.error ? ` error="${entry.error}"` : ''),
      );
    }

    return AgentChatResponseDto.from(result.reply, result.toolsUsed);
  }
}
