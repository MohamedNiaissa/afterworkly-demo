const { io } = require('socket.io-client');

function createSocketClient(token) {
    const socket = io('http://localhost:3002', {
        auth: {
            token,
        },
    });

    socket.on('connect', () => {
        console.log(`Connected to WS server. Socket ID: ${socket.id}`);
    });

    socket.on('connect_error', (err) => {
        console.error('Connection error to WS server:', err.message);
    });

    return socket;
}

module.exports = createSocketClient;
