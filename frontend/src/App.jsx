import { useEffect, useRef, useState } from "react";
import ChatBox from "./components/ChatBox";
import InputArea from "./components/InputArea";
import { sendTextMessage, sendAudioMessage } from "./services/api";

function App() {
  const [messages, setMessages] = useState([
    {
      id: "bot-welcome",
      role: "bot",
      text: "Hello! Ask me anything from the FAQ or tap the mic to speak.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, recording]);

  const appendMessage = (message) => {
    setMessages((prev) => [...prev, { ...message, id: `${message.role}-${Date.now()}` }]);
  };

  const requestFaq = async ({ text, audioFile }) => {
    setLoading(true);
    try {
      const response = audioFile
        ? await sendAudioMessage(audioFile)
        : await sendTextMessage(text);

      appendMessage({ role: "bot", text: response.text });

      if (response.audio) {
        const audio = new Audio(response.audio);
        audio.play().catch(() => {
          console.warn("Unable to autoplay audio response.");
        });
      }
    } catch (error) {
      console.error(error);
      appendMessage({ role: "bot", text: "Sorry, I couldn't process that. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleSendText = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    appendMessage({ role: "user", text: trimmed });
    await requestFaq({ text: trimmed });
  };

  const handleToggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/wav")
        ? "audio/wav"
        : "audio/webm";
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      });

      mediaRecorder.addEventListener("stop", async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        const extension = mimeType.includes("wav") ? "wav" : "webm";
        const file = new File([blob], `voice-${Date.now()}.${extension}`, { type: blob.type });
        appendMessage({ role: "user", text: "[Voice message sent]" });
        await requestFaq({ audioFile: file });
      });

      mediaRecorder.start();
      setRecording(true);
    } catch (error) {
      console.error("Microphone access failed", error);
      appendMessage({ role: "bot", text: "Unable to access microphone. Please allow audio permission." });
    }
  };

  return (
    <div className="page-shell">
      <div className="chat-container">
        <header className="chat-header">
          <div>
            <p className="chat-title">Voice FAQ Chatbot</p>
            <p className="chat-subtitle">Text or speak your question. Replies are audio-enabled.</p>
          </div>
        </header>

        <ChatBox messages={messages} chatEndRef={chatEndRef} />

        <div className="status-row">
          {loading && <span className="status-dot">•</span>}
          <span>{recording ? "Recording..." : loading ? "Waiting for response..." : "Ready to chat."}</span>
        </div>

        <InputArea
          onSend={handleSendText}
          onToggleRecord={handleToggleRecording}
          recording={recording}
          disabled={loading}
        />
      </div>
    </div>
  );
}

export default App;
