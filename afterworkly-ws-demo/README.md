# Afterworkly WebSocket Setup

## Prerequisites

1. **Node.js**: A recent version (>= 14.x) is recommended.
2. **npm**: Comes bundled with Node.js.

## Installation Steps

### 1. Clone the Project

```bash
# Clone the repository to your local machine
$ git clone <repository-url>

# Navigate to the project directory
$ cd afterworkly-ws
```

### 2. Configure the `.env` File

Create a `.env` file at the root of the project and add the following variables:

```env
PORT=3001
```

### 2. Install Node.js Dependencies

In the project directory, run:

```bash
$ nvm use
```

```bash
$ npm install
```

### 3. Start the WebSocket Server

To start the Node.js server using `nodemon`:

```bash
$ npm start
```

The server should now be listening on port `3002`.

### 4. Test the Connection

You can use tools like Postman or curl to test the API routes. For example:

```bash
# Test the base route
$ curl http://localhost:3002/

```

## Important Notes

1. **Environment Variables**: Never commit the `.env` file.
2. **Updates**: Keep all dependencies up to date.

## Ressources utiles

- [Documentation Node.js](https://nodejs.org/)


---




