const express = require("express");
const twilio = require("twilio");

const users = require("../data/Users");
const calculateDistance = require("../utils/calculateDistance");

const router = express.Router();

// ======================================================
// ================= CONFIGURATION =======================
// ======================================================

const ALERT_RADIUS_METERS = 500;

// ======================================================
// ================= TWILIO CLIENT =======================
// ======================================================

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// ======================================================
// ================= HELPER FUNCTIONS ====================
// ======================================================

// Validate GPS coordinate

const isValidCoordinate = (value) => {

  return (
    value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value))
  );

};

// Normalize phone number

const normalizePhone = (phone) => {

  return String(phone || "").replace(/\s+/g, "");

};

// Haversine distance in meters

const getDistanceMeters = (
  lat1,
  lon1,
  lat2,
  lon2
) => {

  const distanceKm = calculateDistance(
    lat1,
    lon1,
    lat2,
    lon2
  );

  return distanceKm * 1000;

};

// ======================================================
// ================= SEND ALERT ROUTE ====================
// ======================================================

router.post("/send-alerts", async (req, res) => {

  try {

    // ==================================================
    // ================= GET GPS LOCATION ================
    // ==================================================

    const { gpsLocation } = req.body;

    let ambulanceLat = 12.9716;
    let ambulanceLng = 77.5946;

    // use frontend GPS if provided

    if (
      isValidCoordinate(gpsLocation?.lat) &&
      isValidCoordinate(gpsLocation?.lng)
    ) {

      ambulanceLat = Number(gpsLocation.lat);

      ambulanceLng = Number(gpsLocation.lng);

    }

    console.log("==================================");
    console.log("AMBULANCE LOCATION:");
    console.log(ambulanceLat, ambulanceLng);
    console.log("==================================");

    // ==================================================
    // ================= FIND NEARBY USERS ===============
    // ==================================================

    const nearbyUsers = users
      .map((user) => {

        const distanceMeters = getDistanceMeters(
          ambulanceLat,
          ambulanceLng,
          user.lat,
          user.lng
        );

        return {
          ...user,
          distanceMeters,
        };

      })

      .filter(
        (user) =>
          user.distanceMeters <= ALERT_RADIUS_METERS
      );

    console.log("==================================");
    console.log("NEARBY USERS:");
    console.log(nearbyUsers);
    console.log("==================================");

    // ==================================================
    // ================= NO USERS FOUND ==================
    // ==================================================

    if (nearbyUsers.length === 0) {

      return res.json({

        success: true,

        notifiedUsers: 0,

        message:
          "No nearby users found within 500m radius.",

      });

    }

    // ==================================================
    // ================= SEND WHATSAPP ALERTS ============
    // ==================================================

    const results = await Promise.allSettled(

      nearbyUsers.map(async (user) => {

        const phone = normalizePhone(user.phone);

        console.log(
          "Sending Message alert to",
          phone
        );

        const message = await client.messages.create({

          from:
  process.env.TWILIO_PHONE_NUMBER,

          to: phone,

          body:
            "🚨 Ambulance is on the way nearby.\n\nPlease make way safely and move left.\n\nJeevaSetu Emergency System",

        });

        console.log(
          "WHATSAPP SENT:",
          message.sid
        );

        return {
          sid: message.sid,
          user,
        };

      })

    );

    // ==================================================
    // ================= SUCCESS / FAILURE ===============
    // ==================================================

    const successUsers = results
      .filter(
        (result) =>
          result.status === "fulfilled"
      );

    const failedUsers = results

      .map((result, index) => ({
        result,
        user: nearbyUsers[index],
      }))

      .filter(
        ({ result }) =>
          result.status === "rejected"
      )

      .map(({ result, user }) => ({

        name: user.name,

        phone: user.phone,

        error:
          result.reason?.message ||
          "WhatsApp send failed",

      }));

    console.log("==================================");
    console.log("SUCCESS USERS:", successUsers.length);
    console.log("FAILED USERS:", failedUsers);
    console.log("==================================");

    // ==================================================
    // ================= RESPONSE ========================
    // ==================================================

    res.json({

      success: failedUsers.length === 0,

      notifiedUsers: successUsers.length,

      failedUsers: failedUsers.length,

      failures: failedUsers,

      radiusMeters: ALERT_RADIUS_METERS,

      ambulanceLocation: {
        lat: ambulanceLat,
        lng: ambulanceLng,
      },

      message:
        failedUsers.length === 0
          ? "Nearby WhatsApp alerts sent successfully."
          : "Some WhatsApp alerts failed.",

    });

  } catch (error) {

    console.log("==================================");
    console.log("TWILIO WHATSAPP ERROR:");
    console.log(error.message);
    console.log("==================================");

    res.status(500).json({

      success: false,

      error: error.message,

    });

  }

});

// ======================================================
// ================= EXPORT ROUTER =======================
// ======================================================

module.exports = router;
