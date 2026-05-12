import axios from "axios";

const API =
  "http://localhost:5000/api/alerts/send-alerts";

export const sendNearbyAlert = async (
  gpsLocation
) => {

  try {

    const response = await axios.post(
      API,
      {
        gpsLocation,
      }
    );

    return response.data;

  } catch (error) {

    console.log(error);

    return {
      success: false,
      error: error.message,
    };

  }

};