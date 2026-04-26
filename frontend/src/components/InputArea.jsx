import { useState } from "react";

function InputArea({ onSend, onToggleRecord, recording, disabled }) {
  const [inputValue, setInputValue] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!inputValue.trim()) return;
    onSend(inputValue);
    setInputValue("");
  };

  return (
    <form className="input-area" onSubmit={handleSubmit}>
      <input
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="Type your question..."
        disabled={disabled}
      />
      <button type="button" className="mic-button" onClick={onToggleRecord} disabled={disabled}>
        {recording ? "Stop" : "Mic"}
      </button>
      <button type="submit" className="send-button" disabled={disabled || !inputValue.trim()}>
        Send
      </button>
    </form>
  );
}

export default InputArea;
