const User = require('../models/User');
const axios = require('axios');

/**
 * Vérifie si un utilisateur existe dans MongoDB et/ou dans Keycloak.
 * @param {string} email
 * @param {string} keycloakToken
 * @returns {Promise<{ existsInMongo: boolean, existsInKeycloak: boolean }>}
 */
async function checkUserExistsEverywhere(email, keycloakToken) {

  // Check en base de donnée
  const existingMongoUser = await User.findOne({ email });

  // Check sur keycloak
  const kcResponse = await axios.get(
    `http://localhost:8080/admin/realms/${process.env.KEYCLOAK_REALM}/users?email=${email}`,
    {
      headers: {
        Authorization: `Bearer ${keycloakToken}`,
      },
    }
  );


  const existsInKeycloak = Array.isArray(kcResponse.data) && kcResponse.data.length > 0;

  return {
    existsInMongo: !!existingMongoUser,
    existsInKeycloak,
  };
}

/**
 * Crée un utilisateur dans Keycloak.
 * @param {Object} userData - Les données de l'utilisateur
 * @param {string} token - Le token d'admin Keycloak
 * @throws {Error} En cas d’échec
 */
async function createUserInKeycloak(userData, token) {
  try {
    await axios.post(
      `http://localhost:8080/admin/realms/${process.env.KEYCLOAK_REALM}/users`,
      userData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    console.log("✅ User created in Keycloak");
  } catch (error) {
    console.error("❌ Error creating user in Keycloak:", error.response?.data || error.message);
    throw new Error("Failed to create user in Keycloak.");
  }
}

/**
 * Récupère un utilisateur Keycloak via son email
 * @param {string} email
 * @param {string} token
 * @returns {Promise<Object>} Utilisateur Keycloak
 */
async function getUserFromKeycloakByEmail(email, token) {
    const response = await axios.get(
      `http://localhost:8080/admin/realms/${process.env.KEYCLOAK_REALM}/users?email=${email}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("Keycloak response:", response.data);

    if (!response.data.length) {
      throw new Error("User not found in Keycloak.");
    }

    return response.data[0]; // Le premier user trouvé
  }


module.exports = {
  checkUserExistsEverywhere,
  createUserInKeycloak,
  getUserFromKeycloakByEmail,
};
