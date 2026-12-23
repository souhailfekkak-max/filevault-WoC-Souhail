const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Application Insights for Azure Monitor logging
const appInsights = require('applicationinsights');
const instrumentationKey = process.env.APPINSIGHTS_INSTRUMENTATION_KEY || '69817052-5306-45c3-a8ff-ab63177f37a6';
console.log(`[AppInsights] Instrumentation Key: ${instrumentationKey ? '✓ Set' : '✗ Not Set'}`);
if (instrumentationKey) {
    appInsights.setup(instrumentationKey).start();
    console.log('[AppInsights] SDK initialized and started');
} else {
    console.log('[AppInsights] WARNING: Instrumentation key not found');
}

const { DefaultAzureCredential } = require('@azure/identity');
const { SecretClient } = require('@azure/keyvault-secrets');
const { BlobServiceClient } = require('@azure/storage-blob');
const client = require('prom-client');

const app = express();
const PORT = process.env.PORT || 3000;

// Prometheus metrics
client.collectDefaultMetrics();
const httpDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5]
});

const upload = multer({ dest: 'uploads/' });

const filesDataPath = './filesData.json';

const loadFilesData = () => {
    if (fs.existsSync(filesDataPath)) {
        const data = fs.readFileSync(filesDataPath);
        return JSON.parse(data);
    }
    return [];
};

const saveFilesData = (files) => {
    fs.writeFileSync(filesDataPath, JSON.stringify(files, null, 2));
};

let files = loadFilesData();
let blobServiceClient;

const initializeAzureClients = async () => {
    try {
        const credential = new DefaultAzureCredential();
        
        const keyVaultUrl = process.env.KEYVAULT_URL || 'https://filevault-kv-60427.vault.azure.net/';
        const secretClient = new SecretClient(keyVaultUrl, credential);

        const connectionStringSecret = await secretClient.getSecret('storage-connection-string');
        const connectionString = connectionStringSecret.value;

        blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
        console.log('Successfully initialized Azure clients with Key Vault secret');
    } catch (error) {
        console.error('Error initializing Azure clients:', error);
        // Fallback to environment variables if Key Vault fails (for local development)
        const sharedKeyCredential = new (require('@azure/storage-blob')).StorageSharedKeyCredential(
            process.env.AZURE_STORAGE_ACCOUNT_NAME,
            process.env.AZURE_STORAGE_ACCOUNT_KEY
        );
        blobServiceClient = new BlobServiceClient(
            `https://${process.env.AZURE_STORAGE_ACCOUNT_NAME}.blob.core.windows.net`,
            sharedKeyCredential
        );
        console.log('Falling back to environment variables');
    }
};

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Prometheus middleware to track request duration
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        httpDuration.labels(req.method, req.route?.path || req.path, res.statusCode).observe(duration);
    });
    next();
});

// Metrics endpoint
app.get('/metrics', async (req, res) => {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
});

app.post('/upload', upload.single('file'), async (req, res) => {
    if (!blobServiceClient) {
        return res.status(500).send('Azure clients not initialized');
    }

    const fileName = req.body.note;
    if (!fileName) {
        return res.status(400).send('File name is required.');
    }

    if (req.file) {
        try {
            const containerClient = blobServiceClient.getContainerClient(process.env.AZURE_CONTAINER_NAME);
            const blobName = req.file.filename;
            const blockBlobClient = containerClient.getBlockBlobClient(blobName);

            await blockBlobClient.uploadFile(req.file.path);
            fs.unlinkSync(req.file.path);

            files.push({ name: fileName, key: blobName });
            saveFilesData(files);

            res.status(200).send('File uploaded successfully.');
        } catch (err) {
            console.error('Error uploading file:', err);
            res.status(500).send('Failed to upload file.');
        }
    } else {
        res.status(400).send('No file uploaded.');
    }
});

app.get('/files', (req, res) => {
    res.json(files);
});

app.delete('/files/:key', async (req, res) => {
    if (!blobServiceClient) {
        return res.status(500).send('Azure clients not initialized');
    }

    const fileKey = req.params.key;

    try {
        const containerClient = blobServiceClient.getContainerClient(process.env.AZURE_CONTAINER_NAME);
        const blockBlobClient = containerClient.getBlockBlobClient(fileKey);
        await blockBlobClient.delete();

        files = files.filter(file => file.key !== fileKey);
        saveFilesData(files);

        res.status(200).send('File deleted successfully.');
    } catch (err) {
        console.error('Error deleting file:', err);
        res.status(500).send('Failed to delete file.');
    }
});

initializeAzureClients().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}).catch(err => {
    console.error('Failed to initialize Azure clients:', err);
    process.exit(1);
});
