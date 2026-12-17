# FileVault

FileVault is a modern file uploading application for Azure Blob Storage. It features a clean interface with light/dark mode toggle and file management capabilities.

## Application Screenshots

### FileVault Interface

![FileVault](images/filevault.png)

### Upload File to Azure Storage Account

![Upload File to Azure Storage Account](images/upload-file-to-azure-storage-account.png)

The upload screen allows you to select a file and enter a name for the file. Upon clicking the submit button, the file is uploaded to the Azure Blob Storage.

### File Appears in Azure Storage Account

![File Appears in Azure SA](images/file-appears-in-azure-sa.png)

This screen shows the file successfully uploaded to the Azure Blob Storage container. The table displays the file name and its corresponding key.

### Delete File

![Delete File](images/delete-file.png)

This screen demonstrates the delete functionality. Clicking the delete button removes the file from the cloud storage and updates the table accordingly.

### File Removed from Azure Storage Account

![File Removed from Azure SA](images/file-removed-from-azure-sa.png)

This screen shows that the file has been successfully deleted from the Azure Blob Storage container, and the table has been updated to reflect this.

### Toggle Light/Dark Mode

![Toggle Light/Dark Mode](images/toggle.png)

This screen shows the light mode when you slide the toggle switch.

## Features

- Upload files to Azure Blob Storage.
- Save and retrieve file metadata.
- Delete files directly from the table.
- Light/Dark mode toggle.

## Prerequisites

- Node.js
- Azure account with an Azure Storage Account and container
- Azure Storage Account credentials

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/yourusername/filevault.git
cd filevault
```

## Project Structure

```
filevault/
├── src/
│   ├── azure-sa/
│   │   ├── public/
│   │   │   ├── app.js
│   │   │   ├── index.html
│   │   │   └── styles.css
│   │   ├── uploads/
│   │   ├── filesData.json
│   │   ├── .env.example
│   │   ├── index.js
│   │   ├── package.json
│   │   └── package-lock.json
├── images/
│   ├── filevault.png
│   ├── upload-file-to-azure-storage-account.png
│   ├── file-appears-in-azure-sa.png
│   ├── delete-file.png
│   ├── file-removed-from-azure-sa.png
|   ├── toggle.png
├── .gitignore
└── README.md
```

## Setup on Azure Storage Accounts

### Configuration

Navigate to the `src/azure-sa` directory and create a `.env` file based on the `.env.example`:

```
AZURE_STORAGE_ACCOUNT_NAME=your-storage-account-name
AZURE_STORAGE_ACCOUNT_KEY=your-storage-account-key
AZURE_CONTAINER_NAME=your-container-name
PORT=3000
```

### Install Dependencies

```
cd src/azure-sa
npm install express multer dotenv @azure/storage-blob
```

## Running and Accessing the Application

```
node index.js
```

Open your browser and navigate to `http://localhost:3000`.

## Technologies Used

- Node.js
- Azure Storage Accounts
- HTML, CSS, JavaScript

## To-Do

- [ ] **Use a Database for Persistent Data**: Replace the `filesData.json` with a database (e.g., MongoDB, PostgreSQL) to store file metadata persistently.

- [ ] **User Authentication**: Implement user authentication to manage user-specific files securely.

- [ ] **File Search and Filtering**: Add functionality to search and filter files in the table.

- [ ] **Drag and Drop Upload**: Enhance the upload feature with drag and drop functionality.

