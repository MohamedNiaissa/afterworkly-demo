require('dotenv').config({ path: `${__dirname}/../.env` });

// todo remove email sending when inviting people to invite them and finally take a screen also put memeories to have the number increase👍

const mongoose = require('mongoose');
const axios = require('axios');
const qs = require('querystring');
const User = require('../models/User');

const USERS = [
  { username: 'jean.dupont',    first_name: 'Jean',      last_name: 'Dupont',    email: 'jean.dupont@gmail.com' },
  { username: 'marie.martin',   first_name: 'Marie',     last_name: 'Martin',    email: 'marie.martin@gmail.com' },
  { username: 'pierre.bernard', first_name: 'Pierre',    last_name: 'Bernard',   email: 'pierre.bernard@gmail.com' },
  { username: 'sophie.leroy',   first_name: 'Sophie',    last_name: 'Leroy',     email: 'sophie.leroy@gmail.com' },
  { username: 'lucas.moreau',   first_name: 'Lucas',     last_name: 'Moreau',    email: 'lucas.moreau@gmail.com' },
  { username: 'camille.simon',  first_name: 'Camille',   last_name: 'Simon',     email: 'camille.simon@gmail.com' },
  { username: 'thomas.laurent', first_name: 'Thomas',    last_name: 'Laurent',   email: 'thomas.laurent@gmail.com' },
  { username: 'chloe.michel',   first_name: 'Chloé',     last_name: 'Michel',    email: 'chloe.michel@gmail.com' },
  { username: 'antoine.leblanc',first_name: 'Antoine',   last_name: 'Leblanc',   email: 'antoine.leblanc@gmail.com' },
  { username: 'lea.garcia',     first_name: 'Léa',       last_name: 'Garcia',    email: 'lea.garcia@gmail.com' },
];

const PASSWORD = 'azerty123';
const AVAILABILITY = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

async function getAdminToken() {
  const data = qs.stringify({
    client_id: process.env.KEYCLOAK_CLIENT_ID,
    client_secret: process.env.KEYCLOAK_CLIENT_SECRET,
    grant_type: 'client_credentials',
  });
  const response = await axios.post(
    `${process.env.KEYCLOAK_BASE_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
    data,
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );
  return response.data.access_token;
}

async function createInKeycloak(user, token) {
  await axios.post(
    `${process.env.KEYCLOAK_BASE_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users`,
    {
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      enabled: true,
      credentials: [{ type: 'password', value: PASSWORD, temporary: false }],
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );
}

async function getKeycloakId(email, token) {
  const response = await axios.get(
    `${process.env.KEYCLOAK_BASE_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users?email=${email}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!response.data.length) throw new Error(`User not found in Keycloak: ${email}`);
  return response.data[0].id;
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const token = await getAdminToken();
  console.log('✅ Got Keycloak admin token');

  for (const user of USERS) {
    try {
      // Check MongoDB
      const existsMongo = await User.findOne({ email: user.email });
      if (existsMongo) {
        console.log(`⏭️  Skipping ${user.email} — already in MongoDB`);
        continue;
      }

      // Check Keycloak
      const kcCheck = await axios.get(
        `${process.env.KEYCLOAK_BASE_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users?email=${user.email}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (kcCheck.data.length > 0) {
        console.log(`⏭️  Skipping ${user.email} — already in Keycloak`);
        continue;
      }

      await createInKeycloak(user, token);
      const keycloakId = await getKeycloakId(user.email, token);

      await new User({
        keycloak_id: keycloakId,
        username: user.username,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        availability: AVAILABILITY,
        roles: [],
      }).save();

      console.log(`✅ Created: ${user.email}`);
    } catch (err) {
      console.error(`❌ Failed ${user.email}:`, err.response?.data || err.message);
    }
  }

  await mongoose.disconnect();
  console.log('Done.');
}

seed();
