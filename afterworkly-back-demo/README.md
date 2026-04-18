# Afterworkly Back-End Setup

## Prerequisites

1. **Docker**: Make sure Docker is installed and running on your system.
2. **Node.js**: A recent version (>= 14.x) is recommended.
3. **npm**: Comes bundled with Node.js.
4. **Mongosh**: The MongoDB shell for interacting with the database.

## Installation Steps

### 1. Clone the Project

```bash
# Clone the repository to your local machine
$ git clone <repository-url>

# Navigate to the project directory
$ cd afterworkly-back
```

### 2. Configure the `.env` File

Create a `.env` file at the root of the project and add the following variables:

```env
MONGO_URI=mongodb://root:<password>@localhost:27017/afterworkly-db?authSource=admin
TOKEN_SECRET=<your_secret_token>
MIDDLEWARE_TOKEN_SECRET=<your_secret_middleware_token>
KEYCLOAK_TOKEN_URL=<your_keycloak_token_url>
KEYCLOAK_BASE_URL=http://localhost:8080
KEYCLOAK_REALM=<your_keycloak_realm>
KEYCLOAK_CLIENT_ID=<your_keycloak_client_id>
KEYCLOAK_CLIENT_SECRET=<your_keycloak_client_secret>
KEYCLOAK_PUBLIC_KEY=<your_keycloak_public_key>
```

Replace `<password>` and the secrets with your values.

### 3. Start MongoDB with Docker Compose

Ensure the `docker-compose.yaml` file is correctly set up. Then, run:

```bash
# Stop any running containers if necessary
$ docker-compose down

# Start MongoDB
$ docker-compose up -d
```

### 4. Set Up MongoDB Users (One-Time Setup)

Access the MongoDB container:



```bash
mongosh --port 27017
```

```bash
use admin;
```
Inside the MongoDB shell, run:

```javascript
db.createUser({
  user: "root",
  pwd: "<password>",
  roles: [
    { role: "readWrite", db: "afterworkly-db" },
    { role: "dbOwner", db: "afterworkly-db" },
    { role: "userAdminAnyDatabase", db: "admin" }
  ]
});
```

Replace `<password>` with the appropriate password.


Test the connection with this command  : 


```bash
mongosh --username username --password <password> --authenticationDatabase admin

```


### 5. Install Node.js Dependencies

In the project directory, run:

```bash
$ nvm use
```

```bash
$ npm install
```

### 6. Start the Back-End Server

To start the Node.js server using `nodemon`:

```bash
$ npm start
```

The server should now be listening on port `3000`.

### 7. Test the Connection

You can use tools like Postman or curl to test the API routes. For example:

```bash
# Test the base route
$ curl http://localhost:3000/api/auth

# Test the Swagger documentation
$ curl http://localhost:3000/api-docs
```

## Important Notes

1. **Environment Variables**: Never commit the `.env` file.
2. **MongoDB Permissions**: Ensure the MongoDB user has the correct roles.
3. **Docker Compose**: If errors occur, check the logs with:

```bash
$ docker logs mongodb
```

4. **Updates**: Keep all dependencies up to date.

## Common Issues

- **`Authentication failed`**: Ensure the MongoDB URI and credentials in `.env` match.
- **`Connection failed`**: Check if MongoDB is running with `docker ps`.
- **`getaddrinfo ENOTFOUND mongodb`**: Ensure the URI uses the correct host (`localhost` or `mongodb` depending on the setup).

# Steps Keycloak

### Create realm (from default admin account)

- Click to master in top left
- Click “Create Realm”
- Put Realm Name as “afterworkly”
- Enabled to On
- Click on Create

### Create permanent root user

- process to create a new user from master realm
    - Go on master realm
    - Go to Users
    - Click on Add user
    - Check Email verified
    - Put Username to **root,** Email as [root@root.com](mailto:root@root.com), Firstname and lastname as **root**
    - Click on **Create**
    - Go to tab **Credentials**
    - Click on **Set password**
    - Put your password ( you will use it to connect to keycloak website )
    - Put temporary to **Off**
    - Click on **Save password**
- Role
    - Go to tab **Role mapping**
    - Click on **Assign role**
    - Put all roles available

Now disconnect and reconnect with root user

### Create Client

- Go to realm afterworkly
- Go to clients
- Create client
- put client-id to “afterworkly-client”
- In Capability config section put **Client Authentification** **On** and in **Authentication flow** put **Direct Access Grants On** and put **Standard flow On** and **Service accounts roles** ON, leave the rest to false
- put **Root URL** and **Home Url** to **http://localhost:5173** Web origins ?
- Click Save

### Permissions of client

- Select afterworkly-client
- Go to tab **Service account roles**
- Click on **Assign role**
- Filter by **realm-management** (top right dropdown: "Filter by clients")
- Add roles: **manage-users, view-users, query-users**

### Prepare creds for dev

- in the realm afterworkly
- Go to Clients
- Click on afterworkly-client
- go to tab Credentials
- Copy **Client Secret**

### Test it out quickly by creating user

- create a user
- in confidentials tab put password
- test in front

### Get public key for backend middleware auth

1. **Select Your Realm**
    - In the left menu, select **your realm** (e.g., `my-realm`).
2. **Go to Realm Settings → Keys**
    - Click on **Realm Settings** in the left menu.
    - Select the **Keys** tab.
3. **Find the "RS256" Public Key**
    - Look for the **active key** under the **Algorithm** column. It should be **RS256**.
    - Click **Public Key** (it will reveal a long string).
4. **Copy the Public Key**
    - Copy everything **without** the `"-----BEGIN PUBLIC KEY-----"` and `"-----END PUBLIC KEY-----"` headers.

## Grafana Setup

### 0. Look for metrics 
Look for active metrics on this link: [http://localhost:3000/metrics](http://localhost:3000/metrics)

You should see a list of metrics being collected.

### 1. Access Grafana
Open your web browser and go to `http://localhost:3001`. The default login credentials are:
- **Username**: admin
- **Password**: admin

You can either change the password or keep it as is by clicking on skip.

Go on the left menu, click on **Dashboards**. Click on **🍻 Afterworkly - Business Dashboard** to view the dashboard.

Nomarlly, you should see the dashboard with various metrics related to the Afterworkly application.
If the datasources is not automatically configured, you can add it manually:

---
### 2. Add Data Source
- Click on the right arrow on **Connections** in the left sidebar.
- Click on **Datasources**.
- Click on **Add data source**. A blue buttton. 
- Select **Prometheus** from the list of available data sources.
- In the **HTTP** section, set the URL to `http://prometheus:9090`.
- Click on **Save & Test** to verify the connection.
- If the connection is successful, you should see a message indicating that the data source is working.

## Ressources utiles

- [Documentation Node.js](https://nodejs.org/)
- [Docker Compose](https://docs.docker.com/compose/)
- [MongoDB Documentation](https://www.mongodb.com/docs/manual/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)

---

Félicitations ! Votre back-end Afterworkly est maintenant configuré. 🎉





