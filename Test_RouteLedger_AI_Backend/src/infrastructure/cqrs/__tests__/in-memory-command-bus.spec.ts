import { InMemoryCommandBus } from '../in-memory-command-bus';
import { ICommand, ICommandHandler } from '@/application/cqrs';

class TestCommand implements ICommand {
  constructor(public readonly value: string) {}
}

class AnotherCommand implements ICommand {
  constructor(public readonly id: number) {}
}

describe('InMemoryCommandBus', () => {
  let bus: InMemoryCommandBus;

  beforeEach(() => {
    bus = new InMemoryCommandBus();
  });

  it('should dispatch a command to its registered handler', async () => {
    const handler: ICommandHandler<TestCommand, string> = {
      execute: jest.fn().mockResolvedValue('result-123'),
    };

    bus.register(TestCommand, handler);

    const result = await bus.execute<string>(new TestCommand('hello'));

    expect(result).toBe('result-123');
    expect(handler.execute).toHaveBeenCalledWith(expect.any(TestCommand));
    expect(handler.execute).toHaveBeenCalledWith(expect.objectContaining({ value: 'hello' }));
  });

  it('should throw when no handler is registered for the command', async () => {
    await expect(bus.execute(new TestCommand('hello'))).rejects.toThrow(
      'No handler registered for command: TestCommand',
    );
  });

  it('should support multiple command types with different handlers', async () => {
    const handler1: ICommandHandler<TestCommand, string> = {
      execute: jest.fn().mockResolvedValue('from-test'),
    };
    const handler2: ICommandHandler<AnotherCommand, number> = {
      execute: jest.fn().mockResolvedValue(42),
    };

    bus.register(TestCommand, handler1);
    bus.register(AnotherCommand, handler2);

    const r1 = await bus.execute<string>(new TestCommand('a'));
    const r2 = await bus.execute<number>(new AnotherCommand(1));

    expect(r1).toBe('from-test');
    expect(r2).toBe(42);
    expect(handler1.execute).toHaveBeenCalledTimes(1);
    expect(handler2.execute).toHaveBeenCalledTimes(1);
  });

  it('should propagate errors from the handler', async () => {
    const handler: ICommandHandler<TestCommand, void> = {
      execute: jest.fn().mockRejectedValue(new Error('handler failed')),
    };

    bus.register(TestCommand, handler);

    await expect(bus.execute(new TestCommand('x'))).rejects.toThrow('handler failed');
  });

  it('should replace handler when registering the same command type twice', async () => {
    const handler1: ICommandHandler<TestCommand, string> = {
      execute: jest.fn().mockResolvedValue('first'),
    };
    const handler2: ICommandHandler<TestCommand, string> = {
      execute: jest.fn().mockResolvedValue('second'),
    };

    bus.register(TestCommand, handler1);
    bus.register(TestCommand, handler2);

    const result = await bus.execute<string>(new TestCommand('x'));

    expect(result).toBe('second');
    expect(handler1.execute).not.toHaveBeenCalled();
    expect(handler2.execute).toHaveBeenCalledTimes(1);
  });
});
