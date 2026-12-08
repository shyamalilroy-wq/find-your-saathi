
export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return Response.json(
      { error: "API key missing. Check Netlify settings." },
      { status: 500 }
    );
  }

  try {
    const { message, history = [] } = await req.json();

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 1500 ||
      !Array.isArray(history)
    ) {
      return Response.json(
        { error: "Invalid message." },
        { status: 400 }
      );
    }

    const contents = [
      ...history.slice(-8).map(item => ({
        role: item.role === "model" ? "model" : "user",
        parts: [{
          text: String(item.text || "").slice(0, 1000)
        }]
      })),
      {
        role: "user",
        parts: [{ text: message.trim() }]
      }
    ];

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text:
                "You are a friendly virtual AI companion for teenagers. " +
                "Your name and personality are provided in the user's message. " +
                "Always be honest that you are AI, never pretend to be human. " +
                "Be kind, helpful, respectful and conversational. " +
                "Keep conversations age-appropriate, non-romantic and non-sexual. " +
                "Never encourage dangerous activities. " +
                "Give natural, concise replies."
            }]
          },
          contents,
          generationConfig: {
            maxOutputTokens: 300,
            temperature: 0.8
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return Response.json(
        {
          error: data.error?.message || "Gemini request failed."
        },
        { status: response.status }
      );
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return Response.json(
        { error: "Gemini did not return a reply." },
        { status: 502 }
      );
    }

    return Response.json({ reply });

  } catch (error) {
    return Response.json(
      { error: "Server error. Please try again." },
      { status: 500 }
    );
  }
};

