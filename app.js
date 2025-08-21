const express = require('express');
const helmet = require('helmet');
const { KMSClient, SignCommand, GetPublicKeyCommand } = require('@aws-sdk/client-kms');
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { Pool } = require('pg');
const Web3 = require('web3');

const app = express();
app.use(helmet());
app.use(express.json());

// AWS clients
const kmsClient = new KMSClient({ region: process.env.AWS_REGION });
const s3Client = new S3Client({ region: process.env.AWS_REGION });

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST,
  port: 5432,
  database: 'blockchain_data',
  user: 'dbadmin',
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000
});

// Web3 connection
const web3 = new Web3(process.env.GETH_RPC_URL);

// Enhanced health check
app.get('/health', async (req, res) => {
  const health = { status: 'healthy', timestamp: new Date().toISOString(), services: {} };
  
  try {
    // Check database
    const dbResult = await pool.query('SELECT NOW()');
    health.services.database = { status: 'connected', timestamp: dbResult.rows[0].now };
    
    // Check blockchain
    const blockNumber = await web3.eth.getBlockNumber();
    health.services.blockchain = { status: 'connected', latest_block: blockNumber };
    
    // Check KMS
    await kmsClient.send(new GetPublicKeyCommand({ KeyId: process.env.KMS_KEY_ID }));
    health.services.kms = { status: 'connected' };
    
    res.json(health);
  } catch (error) {
    health.status = 'degraded';
    health.error = error.message;
    res.status(500).json(health);
  }
});

// Store transaction in database
app.post('/transaction', async (req, res) => {
  const { txHash, blockNumber, from, to, value } = req.body;
  try {
    await pool.query(
      'INSERT INTO transactions (tx_hash, block_number, from_address, to_address, value, created_at) VALUES ($1, $2, $3, $4, $5, NOW())',
      [txHash, blockNumber, from, to, value]
    );
    res.json({ success: true, message: 'Transaction stored' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload file to S3
app.post('/upload', async (req, res) => {
  const { filename, content } = req.body;
  try {
    await s3Client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: filename,
      Body: Buffer.from(content, 'base64'),
      ServerSideEncryption: 'aws:kms',
      SSEKMSKeyId: process.env.KMS_KEY_ID
    }));
    res.json({ success: true, message: 'File uploaded' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Blockchain API running on port ${port}`);
});
