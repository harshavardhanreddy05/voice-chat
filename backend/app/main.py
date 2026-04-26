from fastapi import FastAPI, UploadFile, File, Form, Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

from dotenv import load_dotenv
from pathlib import Path
from gtts import gTTS
from groq import Groq

import os
import json
import uuid
import shutil
from typing import Optional

# 🔥 LOAD ENV (IMPORTANT FIX)
load_dotenv()

# 🔧 Paths
BASE_DIR = Path(__file__).resolve().parent
AUDIO_DIR = BASE_DIR / "audio"
FAQ_PATH = BASE_DIR / "faq.json"

AUDIO_DIR.mkdir(exist_ok=True)

# 🚀 App
app = FastAPI(title="Voice FAQ Chatbot (Groq Enabled)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/audio", StaticFiles(directory=str(AUDIO_DIR)), name="audio")

# 📚 Load FAQ
with open(FAQ_PATH, "r", encoding="utf-8") as f:
    FAQ_ITEMS = json.load(f)

FALLBACK = "I couldn't find a relevant answer. Please contact support."

# 🔍 Keyword Matching
def keyword_match(text: str) -> Optional[str]:
    text = text.lower()

    for item in FAQ_ITEMS:
        if any(k in text for k in item["keywords"]):
            return item["answer"]

    for item in FAQ_ITEMS:
        if item["question"].lower() in text:
            return item["answer"]

    return None


# 🤖 LLM Fallback using Groq
def groq_fallback(user_text: str) -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return FALLBACK

    try:
        client = Groq(api_key=api_key)

        system_prompt = f"""
You are a strict FAQ chatbot.

ONLY answer using this FAQ data:
{json.dumps(FAQ_ITEMS)}

If the answer is not present, say:
"I couldn't find a relevant answer. Please contact support."
"""

        response = client.chat.completions.create(
            model="llama3-8b-8192",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_text}
            ],
            max_tokens=200,
        )

        return response.choices[0].message.content.strip()

    except Exception as e:
        print("Groq error:", e)
        return FALLBACK


# 🎤 Whisper STT using Groq
async def transcribe_audio(file: UploadFile) -> str:
    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise HTTPException(500, "GROQ_API_KEY not set")

    temp_path = AUDIO_DIR / f"temp_{uuid.uuid4().hex}.wav"

    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        client = Groq(api_key=api_key)

        with open(temp_path, "rb") as audio:
            transcript = client.audio.transcriptions.create(
                file=audio,
                model="whisper-large-v3",
                response_format="text"
            )

        return transcript.strip()

    except Exception as e:
        print("Transcription error:", e)
        raise HTTPException(500, "Audio transcription failed")

    finally:
        if temp_path.exists():
            temp_path.unlink()


# 🔊 TTS
def generate_audio(text: str) -> str:
    filename = f"{uuid.uuid4().hex}.mp3"
    path = AUDIO_DIR / filename

    gTTS(text).save(path)

    return filename


# 🎯 MAIN ENDPOINT
@app.post("/faq")
async def faq_endpoint(
    request: Request,
    text: Optional[str] = Form(None),
    audio: Optional[UploadFile] = File(None),
):
    if not text and not audio:
        raise HTTPException(400, "Provide text or audio")

    # 🎤 Convert audio → text
    if audio:
        user_text = await transcribe_audio(audio)
    else:
        user_text = text.strip()

    # 🔍 Try FAQ first
    answer = keyword_match(user_text)

    # 🤖 Fallback to LLM
    if not answer:
        answer = groq_fallback(user_text)

    # 🔊 Generate speech
    audio_file = generate_audio(answer)

    audio_url = f"{str(request.base_url).rstrip('/')}/audio/{audio_file}"

    return JSONResponse({
        "user_text": user_text,
        "text": answer,
        "audio": audio_url
    })