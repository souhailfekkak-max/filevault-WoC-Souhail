const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const { DefaultAzureCredential } = require('@azure/identity');
const { SecretClient } = require('@azure/keyvault-secrets');
const { BlobServiceClient } = require('@azure/storage-blob');

const app = express();
const PORT = process.env.PORT || 3000;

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
