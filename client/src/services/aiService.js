import axios from "axios";

const API = "http://localhost:5000/api/ai/copilot";

export const getAIResponse = async ({
  emergencyType = "Cardiac Arrest",
  trafficLevel = "High",
  patientLocation = "Koramangala, Bangalore",
  hospital = "Nearest available hospital",
} = {}) => {

  try {

    const response = await axios.post(API, {
      emergencyType,
      trafficLevel,
      patientLocation,
      hospital,
    });

    return response.data.response;

  } catch (error) {

    console.log(error);

    return "AI Service Unavailable";

  }

};
