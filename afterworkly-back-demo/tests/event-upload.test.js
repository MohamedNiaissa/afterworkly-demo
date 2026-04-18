const express = require('express');
const multer = require('multer');
const request = require('supertest');

// Test sur la logique et le comportement de l'application avec S3

// Mock Client S3
const { mockClient } = require('aws-sdk-client-mock');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

// Initialisation Mock S3
const s3Mock = mockClient(S3Client);
s3Mock.on(PutObjectCommand).resolves({}); // Simulation d'un upload réussi pour la méthode PutObjectCommand avec {} comme réponse

const app = express();
const storage = multer.memoryStorage(); // Memory storage utilisé pour testing
const upload = multer({ storage });

app.post('/test-upload', upload.single('image'), async (req, res) => {
    try {
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Simulation upload S3  avec un client mock
        const s3Client = new S3Client();
        const command = new PutObjectCommand({ // Met objet dans un bucket
            Bucket: 'mock-bucket',
            Key: `test/${Date.now()}_${file.originalname}`,
            Body: file.buffer, // Transmet les données binaires du fichier (stockées en mémoire), ce qui permet de l'upload directement sur S3 sans l'upload sur le disque.
            ContentType: file.mimetype,
        });

        await s3Client.send(command);

        res.status(200).json({ message: 'File uploaded successfully', key: command.input.Key });
    } catch (error) {
        console.error('Error uploading file:', error);
        res.status(500).json({ error: 'Failed to upload file' });
    }
});

describe('Test Upload Route', () => {
    beforeEach(() => {
        s3Mock.reset(); // Reset le mock avant chaque test pour assurer l'isolation
    });

    it('should successfully upload a file', async () => {
        const response = await request(app)
            .post('/test-upload') // Custom route test crée au dessus
            .attach('image', Buffer.from('fake image content'), 'test-image.jpg'); // Mock file upload, buffer ( file pris de la memoire et non pas du disque )

        const key = response.body.key; // key : identifiant unique d'un objet stocké dans un Amazon S3

        expect(response.status).toBe(200);
        expect(response.body.message).toBe('File uploaded successfully');
        expect(key.startsWith('test/')).toBe(true); // Check si la key commence par "test/"
        expect(key.endsWith('_test-image.jpg')).toBe(true); // Check si la key finis par "_test-image.jpg"
    });

    it('should return an error if no file is uploaded', async () => {
        const response = await request(app)
            .post('/test-upload');

        expect(response.status).toBe(400);
        expect(response.body.error).toBe('No file uploaded');
    });
});
