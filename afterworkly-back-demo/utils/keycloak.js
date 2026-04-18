const axios = require("axios");
const qs = require("querystring"); // Helps format data for `application/x-www-form-urlencoded`

async function getClientToken() {
    const data = qs.stringify({
        client_id: process.env.KEYCLOAK_CLIENT_ID,
        client_secret: process.env.KEYCLOAK_CLIENT_SECRET,
        grant_type: "client_credentials", // Client Credentials Flow
    });

    try {
        const response = await axios.post(`${process.env.KEYCLOAK_BASE_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
            data,
            {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );

        console.log("✅ Client Token:", response.data.access_token);
        return response.data.access_token; // Return the access token
    } catch (error) {
        console.error("❌ Error getting client token:", error.response?.data || error.message);
        throw new Error("Failed to get token");
    }
}

module.exports = { getClientToken };
