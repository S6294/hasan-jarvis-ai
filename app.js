
async function askJarvis(question) {
  const endpoint = $("api").value.trim();

  if (!endpoint) {
    return "Please connect my AI server first.";
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: question,
        language: $("language").value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return "SERVER ERROR " + response.status +
        ": " + (data.details || data.error || "Unknown error");
    }

    return data.reply ||
      data.response ||
      "Empty response from AI.";

  } catch (error) {
    return "CONNECTION ERROR: " + error.message;
  }
}
