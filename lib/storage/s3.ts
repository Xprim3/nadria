import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const CACHE_CONTROL = "public, max-age=31536000, immutable";

function requireStorageEnv() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  const region = process.env.AWS_REGION?.trim() ?? "us-east-1";
  const bucket = process.env.NEON_STORAGE_BUCKET?.trim() ?? "adria-images";

  if (!accessKeyId || !secretAccessKey || !endpoint) {
    throw new Error("Object storage is not configured.");
  }

  return { accessKeyId, secretAccessKey, endpoint, region, bucket };
}

let client: S3Client | null = null;

function getS3Client() {
  if (client) return client;
  const { accessKeyId, secretAccessKey, endpoint, region } = requireStorageEnv();
  client = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
  return client;
}

export function getStorageBucket() {
  return process.env.NEON_STORAGE_BUCKET?.trim() ?? "adria-images";
}

export async function uploadObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
) {
  const { bucket } = requireStorageEnv();
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: CACHE_CONTROL,
    }),
  );
  return key;
}

export async function uploadFile(key: string, file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = file.type || "application/octet-stream";
  return uploadObject(key, bytes, contentType);
}

export async function deleteObject(key: string) {
  if (!key) return;
  try {
    const { bucket } = requireStorageEnv();
    await getS3Client().send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  } catch {
    // Best-effort cleanup; do not block primary operations.
  }
}

export async function deleteObjects(keys: string[]) {
  await Promise.all(keys.filter(Boolean).map((key) => deleteObject(key)));
}

export function storageConfigured() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_ENDPOINT_URL_S3,
  );
}