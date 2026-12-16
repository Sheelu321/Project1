const { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const config = require('./config');

// No access keys here: on EC2 the SDK reads credentials from the instance's IAM role.
const s3 = new S3Client({ region: config.s3.region });
const Bucket = config.s3.bucket;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function isConfigured() {
  return Boolean(Bucket);
}

/**
 * Presigned GET URL the browser uses to SHOW an image (valid 1 hour).
 * Local development without S3_BUCKET: images are served from the repo's sample-images/ folder.
 */
async function imageUrl(key) {
  if (!key) return null;
  if (!isConfigured()) return `/api/local-images/${key.replace(/^products\//, '')}`;
  return getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: key }), { expiresIn: 3600 });
}

/** Presigned PUT URL the admin panel uses to UPLOAD an image (valid 5 minutes). */
async function uploadUrl(key, contentType) {
  return getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: key, ContentType: contentType }), {
    expiresIn: 300,
  });
}

async function deleteObject(key) {
  if (!isConfigured()) return;
  await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
}

module.exports = { imageUrl, uploadUrl, deleteObject, isConfigured, ALLOWED_TYPES };
