import { ICommand, ICommandBus, ICommandHandler } from '@/application/cqrs';

export class InMemoryCommandBus implements ICommandBus {
  private readonly handlers = new Map<string, ICommandHandler<ICommand, any>>();

  register<TCommand extends ICommand>(
    commandType: new (...args: any[]) => TCommand,
    handler: ICommandHandler<TCommand, any>,
  ): void {
    this.handlers.set(commandType.name, handler);
  }

  async execute<TResult>(command: ICommand): Promise<TResult> {
    const handler = this.handlers.get(command.constructor.name);
    if (!handler) {
      throw new Error(`No handler registered for command: ${command.constructor.name}`);
    }
    return handler.execute(command) as Promise<TResult>;
  }
}
