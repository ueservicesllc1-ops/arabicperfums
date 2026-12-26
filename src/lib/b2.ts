import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export function isB2Configured(): boolean {
  return Boolean(
    process.env.B2_BUCKET_NAME &&
      process.env.B2_ENDPOINT &&
      process.env.B2_KEY_ID &&
      process.env.B2_APPLICATION_KEY &&
      !process.env.B2_KEY_ID.includes("reemplaza")
  );
}

export function getB2BucketName(): string {
  return process.env.B2_BUCKET_NAME || "arabicperfums";
}

export function getB2Client(): S3Client {
  if (!isB2Configured()) {
    throw new Error("Backblaze B2 no está configurado en las variables de entorno.");
  }

  return new S3Client({
    endpoint: process.env.B2_ENDPOINT!,
    region: process.env.B2_REGION || "us-east-005",
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.B2_KEY_ID!,
      secretAccessKey: process.env.B2_APPLICATION_KEY!,
    },
  });
}

export async function uploadMediaToB2(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}) {
  const client = getB2Client();
  const bucket = getB2BucketName();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );

  return {
    key: params.key,
    bucket,
    proxyUrl: `/api/media/${params.key}`,
  };
}

export async function getObjectFromB2(key: string, range?: string | null) {
  const client = getB2Client();
  const bucket = getB2BucketName();

  return client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      Range: range || undefined,
    })
  );
}

export async function headObjectFromB2(key: string) {
  const client = getB2Client();
  const bucket = getB2BucketName();

  return client.send(
    new HeadObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export async function listMediaFromB2(prefix?: string) {
  const client = getB2Client();
  const bucket = getB2BucketName();

  const res = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix || undefined,
      MaxKeys: 100,
    })
  );

  return (res.Contents || []).map((item) => ({
    key: item.Key || "",
    size: item.Size || 0,
    lastModified: item.LastModified?.toISOString() || null,
    proxyUrl: `/api/media/${item.Key}`,
  }));
}

export async function deleteMediaFromB2(key: string) {
  const client = getB2Client();
  const bucket = getB2BucketName();

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}
