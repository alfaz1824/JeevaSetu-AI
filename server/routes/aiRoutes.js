const express = require("express");

const router = express.Router();

const generateAIResponse = require("../services/geminiService");

router.post("/copilot", async (req, res) => {
  try {
    const { emergencyType, trafficLevel, patientLocation, hospital } = req.body;

    const prompt = `

    A ${emergencyType || "medical"} emergency is occurring.

    Traffic level is ${trafficLevel || "unknown"}.

    Patient pickup location is ${patientLocation || "the selected patient location"}.

    Route toward ${hospital || "the nearest available hospital"}.

    Suggest:
    1. Best emergency response action
    2. Traffic handling strategy
    3. Hospital routing recommendation

    Keep response concise.

    `;

    const aiResult = await generateAIResponse(prompt);

    res.json({
      success: true,
      response: aiResult.text,
      source: aiResult.source,
      error: aiResult.error,
    });
  } catch (error) {
    console.error("AI route error:", error);

    res.status(500).json({
      success: false,
      response: "AI Service Unavailable",
      error: error.message,
    });
  }
});

module.exports = router;
