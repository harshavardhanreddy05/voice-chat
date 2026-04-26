import MessageBubble from "./MessageBubble";

function ChatBox({ messages, chatEndRef }) {
  return (
    <div className="chat-box">
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
      <div ref={chatEndRef} />
    </div>
  );
}

export default ChatBox;
