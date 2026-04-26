# Voice FAQ Chatbot

A lightweight voice-enabled FAQ chatbot with a React frontend and FastAPI backend. It supports text and audio input, keyword-based FAQ responses, and TTS audio replies.

## Structure

- `frontend/` - React app built with Vite
- `backend/app/` - FastAPI backend, FAQ data, and generated audio files

## Setup

### Backend

1. Create a Python environment.
2. Install dependencies:
   ```bash
   cd backend/app
   python -m pip install -r requirements.txt
   ```
3. Set `OPENAI_API_KEY` for Whisper transcription if using voice input:
   ```bash
   set OPENAI_API_KEY=your_api_key
   ```
4. Run the backend:
   ```bash
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

### Frontend

1. Install npm dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Start the React app:
   ```bash
   npm run dev
   ```

### Usage

- Open the React app on the displayed Vite URL.
- Type a question and press Send.
- Or click the Mic button to record a voice question.
- The bot returns a text answer and plays audio automatically.

## Notes

- FAQ answers are defined in `backend/app/faq.json`.
- The backend generates audio files in `backend/app/audio/`.
- No LLM responses are used; only keyword matching and predefined FAQ logic.
