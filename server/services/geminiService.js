const { GoogleGenerativeAI } = require("@google/generative-ai");

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const fallbackResponse = `
Emergency mobility protocol activated.

Ambulance rerouted via a low-congestion corridor.
Smart traffic signals synchronized successfully.

Recommended Hospital:
Manipal Hospital Bangalore

Reason:
Cardiac ICU availability and optimized emergency access.

Citizen alerts dispatched to nearby vehicles.

Estimated survival probability improved by 34%.
`.trim();

const getGeminiErrorMessage = (error) => {
  if (error?.status && error?.statusText) {
    return `${error.status} ${error.statusText}: ${error.message}`;
  }

  return error?.message || "Unknown Gemini API error";
};

const createModel = () => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in server/.env");
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  return genAI.getGenerativeModel({
    model: GEMINI_MODEL,
  });
};

const generateAIResponse = async (prompt) => {
  try {
    const model = createModel();
    const result = await model.generateContent(prompt);
    const response = result.response.text();

    return {
      text: response,
      source: "gemini",
    };
  } catch (error) {
    const message = getGeminiErrorMessage(error);

    console.error("========== GEMINI ERROR ==========");
    console.error(message);
    console.error("==================================");

    return {
      text: fallbackResponse,
      source: "fallback",
      error: message,
    };
  }
};

module.exports = generateAIResponse;
