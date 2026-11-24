import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import {
  DomainException,
  DuplicateEventException,
  EntityNotFoundException,
  InvalidStateTransitionException,
  TerminalStateException,
  ContradictoryEventException,
  OutOfOrderEventException,
} from '@/domain/exceptions';

@Catch(DomainException)
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: DomainException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = this.getHttpStatus(exception);

    this.logger.warn(
      `Domain exception [${exception.code}]: ${exception.message} - ${request.method} ${request.url}`,
    );

    response.status(status).json({
      statusCode: status,
      error: exception.code,
      message: exception.message,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private getHttpStatus(exception: DomainException): number {
    if (exception instanceof DuplicateEventException) {
      return HttpStatus.CONFLICT;
    }
    if (exception instanceof EntityNotFoundException) {
      return HttpStatus.NOT_FOUND;
    }
    if (exception instanceof InvalidStateTransitionException) {
      return HttpStatus.UNPROCESSABLE_ENTITY;
    }
    if (exception instanceof TerminalStateException) {
      return HttpStatus.UNPROCESSABLE_ENTITY;
    }
    if (exception instanceof ContradictoryEventException) {
      return HttpStatus.CONFLICT;
    }
    if (exception instanceof OutOfOrderEventException) {
      return HttpStatus.UNPROCESSABLE_ENTITY;
    }
    return HttpStatus.BAD_REQUEST;
  }
}
