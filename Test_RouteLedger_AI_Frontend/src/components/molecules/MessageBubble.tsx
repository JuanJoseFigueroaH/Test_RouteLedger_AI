interface MessageBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
}

export function MessageBubble({ role, content, toolsUsed }: MessageBubbleProps) {
  const isUser = role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-lg px-4 py-3 text-sm whitespace-pre-wrap ${
          isUser
            ? 'bg-indigo-600 text-white rounded-br-sm'
            : 'bg-gray-100 text-gray-900 rounded-bl-sm'
        }`}
      >
        <p>{content}</p>
        {toolsUsed && toolsUsed.length > 0 && (
          <div className="mt-2 pt-2 border-t border-gray-200/30">
            <p className="text-xs opacity-70">
              Herramientas: {toolsUsed.join(', ')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
