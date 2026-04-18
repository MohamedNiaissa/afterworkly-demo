const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');


const connectedUsers = {}; // userId -> socket

function initSocket(server) {
    const io = new Server(server, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });

    io.use((socket, next) => {

        const token = socket.handshake.auth?.token;
        const userId = socket.handshake.auth?.userId
        const type = socket.handshake.auth?.type

        if (!token && type !== 'outsider') {
            return next(new Error('Authentication token is missing'));
        }
                
        try {
            if (type !== 'outsider') {
                const decoded = jwt.verify(token, process.env.KEYCLOAK_PUBLIC_KEY, { algorithms: ['RS256'] });
                connectedUsers[userId] = socket
            } else {
                connectedUsers[userId] = socket
            }
            
            return next();
        } catch (err) {
            return next(new Error('Authentication failed: Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        const userId = socket.handshake.auth?.userId;
        const type = socket.handshake.auth?.type;
        
        console.log(`Client connected: ${socket.id} - UserId: ${userId} - Type: ${type}`);

        socket.on('disconnect', () => {
            console.log(`Disconnected: ${socket.id} - UserId: ${userId} - Type: ${type}`);
            
            // Nettoyer les références dans connectedUsers
            for (const [uid, socketRef] of Object.entries(connectedUsers)) {
                if (socketRef === socket) {
                    delete connectedUsers[uid];
                    console.log(`🧹 Cleaned up user ${uid} from connectedUsers`);
                    break;
                }
            }
            
            // Log des utilisateurs encore connectés
            console.log(`👥 Utilisateurs encore connectés: ${Object.keys(connectedUsers).length}`);
        });
    });

    return io;
}

module.exports = {
    initSocket,
    connectedUsers
};
