export interface ICommand {}

export interface IQuery {}

export interface ICommandHandler<TCommand extends ICommand, TResult = void> {
  execute(command: TCommand): Promise<TResult>;
}

export interface IQueryHandler<TQuery extends IQuery, TResult> {
  execute(query: TQuery): Promise<TResult>;
}

export interface ICommandBus {
  execute<TResult>(command: ICommand): Promise<TResult>;
  register<TCommand extends ICommand>(
    commandType: new (...args: any[]) => TCommand,
    handler: ICommandHandler<TCommand, any>,
  ): void;
}

export interface IQueryBus {
  execute<TResult>(query: IQuery): Promise<TResult>;
  register<TQuery extends IQuery>(
    queryType: new (...args: any[]) => TQuery,
    handler: IQueryHandler<TQuery, any>,
  ): void;
}
