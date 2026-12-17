import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { google, type drive_v3, type sheets_v4 } from "googleapis";

function getGoogleAuth() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (clientId && clientSecret && refreshToken) {
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    return oauth2Client;
  }

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!email || !privateKey) {
    throw new Error(
      "Missing Google credentials (GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN or Service Account)",
    );
  }

  return new google.auth.JWT({
    email,
    key: privateKey,
    scopes: [
      "https://www.googleapis.com/auth/drive",
      "https://www.googleapis.com/auth/spreadsheets",
    ],
  });
}

export async function uploadMaterialToDrive(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  folderId?: string;
}): Promise<{ fileId: string; webViewLink: string }> {
  const auth = getGoogleAuth();
  const drive = google.drive({ version: "v3", auth });
  const parentId = params.folderId ?? process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;

  const response = await drive.files.create({
    requestBody: {
      name: params.filename,
      parents: parentId ? [parentId] : undefined,
    },
    media: {
      mimeType: params.mimeType,
      body: Readable.from(params.buffer),
    },
    fields: "id, webViewLink",
  });

  return {
    fileId: response.data.id ?? "",
    webViewLink: response.data.webViewLink ?? "",
  };
}

const DRIVE_ROOT_FOLDER = "root";
const FOLDER_MIME_TYPE = "application/vnd.google-apps.folder";
const SPREADSHEET_MIME_TYPE = "application/vnd.google-apps.spreadsheet";

async function ensureBackupFile(
  drive: drive_v3.Drive,
  parentId: string,
  identity: string,
  file: drive_v3.Schema$File,
  loadMedia?: () => Promise<{ mimeType: string; buffer: Buffer }>,
): Promise<string> {
  const backupKey = createHash("sha256").update(identity).digest("hex");
  let pageToken: string | undefined;
  do {
    const { data } = await drive.files.list({
      q: `trashed = false and '${parentId}' in parents and appProperties has { key='backupKey' and value='${backupKey}' }`,
      fields: "nextPageToken, files(id)",
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
      pageToken,
    });
    const fileId = data.files?.[0]?.id;
    if (fileId) return fileId;
    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken);

  const media = await loadMedia?.();
  const { data } = await drive.files.create({
    fields: "id",
    requestBody: { ...file, parents: [parentId], appProperties: { backupKey } },
    media: media && { mimeType: media.mimeType, body: Readable.from(media.buffer) },
    supportsAllDrives: true,
  });
  if (!data.id) throw new Error("Google Drive tidak mengembalikan ID file backup.");
  return data.id;
}

export async function exportBackupToSheets(params: {
  title: string;
  backupId: string;
  tabs: Record<string, string[][]>;
}): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const auth = getGoogleAuth();
  const drive = google.drive({ version: "v3", auth });
  const sheets = google.sheets({ version: "v4", auth });
  const root = process.env.GOOGLE_BACKUP_ROOT_FOLDER_ID || DRIVE_ROOT_FOLDER;
  const spreadsheetId = await ensureBackupFile(drive, root, `spreadsheet:${params.backupId}`, {
    name: params.title,
    mimeType: SPREADSHEET_MIME_TYPE,
  });
  const { data } = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties(sheetId,title)",
  });
  const existingTabs = new Map(data.sheets?.flatMap(({ properties }) =>
    properties?.title && properties.sheetId != null ? [[properties.title, properties.sheetId]] : [],
  ));
  let nextSheetId = Math.max(0, ...existingTabs.values()) + 1;
  const requests: sheets_v4.Schema$Request[] = [];
  for (const [title, values] of Object.entries(params.tabs)) {
    const existingId = existingTabs.get(title);
    const sheetId = existingId ?? nextSheetId++;
    const gridProperties = { rowCount: values.length, columnCount: values[0].length };
    if (existingId === undefined) {
      requests.push({ addSheet: { properties: { sheetId, title, gridProperties } } });
    } else {
      requests.push({ updateSheetProperties: { properties: { sheetId, gridProperties }, fields: "gridProperties(rowCount,columnCount)" } });
    }
    requests.push({
      updateCells: {
        range: { sheetId },
        fields: "userEnteredValue",
        rows: values.map((row) => ({ values: row.map((stringValue) => ({ userEnteredValue: { stringValue } })) })),
      },
    });
  }
  for (const [title, sheetId] of existingTabs) {
    if (!(title in params.tabs)) requests.push({ deleteSheet: { sheetId } });
  }
  await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests } });

  return { spreadsheetId, spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}` };
}

export async function archiveBinaryFilesInDrive<Bucket extends string>(params: {
  backupId: string;
  date: string;
  fileIds: string[];
  proofs: Record<Bucket, string[]>;
  loadProof: (bucket: Bucket, path: string) => Promise<{ mimeType: string; buffer: Buffer }>;
}): Promise<{ movedCount: number; uploadedCount: number }> {
  const drive = google.drive({ version: "v3", auth: getGoogleAuth() });
  const ensureFolder = (parent: string, name: string) =>
    ensureBackupFile(drive, parent, `folder:${name}`, { name, mimeType: FOLDER_MIME_TYPE });

  const root = process.env.GOOGLE_BACKUP_ROOT_FOLDER_ID || DRIVE_ROOT_FOLDER;
  const backups = await ensureFolder(root, "Backups");
  const dateFolder = await ensureFolder(backups, params.date);
  const backupFolder = await ensureFolder(dateFolder, params.backupId);
  const materialFolder = await ensureFolder(backupFolder, "materials");
  const materialFileIds = new Set(params.fileIds);
  for (const fileId of materialFileIds) {
    const { data } = await drive.files.get({ fileId, fields: "parents", supportsAllDrives: true });
    if (data.parents?.includes(materialFolder)) continue;
    await drive.files.update({
      fileId,
      addParents: materialFolder,
      removeParents: data.parents?.join(",") || undefined,
      supportsAllDrives: true,
      fields: "id",
    });
  }

  let uploadedCount = 0;
  for (const bucket in params.proofs) {
    const folder = await ensureFolder(backupFolder, bucket);
    for (const path of params.proofs[bucket]) {
      await ensureBackupFile(drive, folder, `proof:${path}`, {
        name: path.split("/").at(-1),
        description: path,
      }, () => params.loadProof(bucket, path));
      uploadedCount++;
    }
  }
  return { movedCount: materialFileIds.size, uploadedCount };
}
