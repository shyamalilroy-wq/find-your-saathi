
export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return Response.json({ error: "API key missing." }, { status: 500 });
  }

  try {
    const { message, history = [] } = await req.json();

    if (typeof message !== "string" || !message.trim() || message.length > 1000) {
      return Response.json({ error: "Invalid message." }, { status: 400 });
    }

    const contents = [
      ...history.slice(-8).map(item => ({
        role: item.role === "model" ? "model" : "user",
        parts: [{ text: String(item.text || "").slice(0, 1000) }]
      })),
      { role: "user", parts: [{ text: message.trim() }] }
    ];

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are a friendly AI companion for teenagers. Always be honest that you are AI. Be kind, helpful, age-appropriate and non-romantic. Never encourage dangerous activities. Keep replies natural and concise."
            }]
          },
          contents,
          generationConfig: { maxOutputTokens: 250 }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return Response.json(
        { error: data.error?.message || "Gemini request failed." },
        { status: response.status }
      );
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return Response.json({ error: "No reply received." }, { status: 502 });
    }

    return Response.json({ reply });
  } catch {
    return Response.json({ error: "Server error. Please try again." }, { status: 500 });
  }
};
