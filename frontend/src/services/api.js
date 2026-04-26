const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

export async function sendTextMessage(text) {
  const response = await fetch(`${API_BASE}/faq`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ text }),
  });

  if (!response.ok) {
    throw new Error("Failed to send message");
  }

  return response.json();
}

export async function sendAudioMessage(file) {
  const formData = new FormData();
  formData.append("audio", file);

  const response = await fetch(`${API_BASE}/faq`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.detail || "Failed to send audio message");
  }

  return response.json();
}
