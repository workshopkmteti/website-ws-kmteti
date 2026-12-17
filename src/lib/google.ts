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
      "Konfigurasi Google belum lengkap. Isi GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, dan GOOGLE_REFRESH_TOKEN, atau GOOGLE_SERVICE_ACCOUNT_EMAIL dan GOOGLE_PRIVATE_KEY.",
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
    supportsAllDrives: true,
  });

  const fileId = response.data.id;
  if (!fileId) throw new Error("Google Drive tidak mengembalikan ID materi.");
  await drive.permissions.create({
    fileId,
    requestBody: { type: "anyone", role: "reader", allowFileDiscovery: false },
    supportsAllDrives: true,
  });

  return {
    fileId,
    webViewLink: response.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`,
  };
}

const DRIVE_ROOT_FOLDER = "root";
const FOLDER_MIME_TYPE = "application/vnd.google-apps.folder";
const SPREADSHEET_MIME_TYPE = "application/vnd.google-apps.spreadsheet";

function driveQueryValue(value: string): string {
  return `'${value.replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`;
}

async function ensureBackupFile(
  drive: drive_v3.Drive,
  parentId: string,
  file: drive_v3.Schema$File & { name: string },
  identity?: string,
  loadMedia?: () => Promise<{ mimeType: string; buffer: Buffer }>,
): Promise<string> {
  const backupKey = identity && createHash("sha256").update(identity).digest("hex");
  const selector = backupKey
    ? `appProperties has { key='backupKey' and value='${backupKey}' }`
    : `mimeType = '${FOLDER_MIME_TYPE}' and name = ${driveQueryValue(file.name)}`;
  let pageToken: string | undefined;
  do {
    const { data } = await drive.files.list({
      q: `trashed = false and ${driveQueryValue(parentId)} in parents and ${selector}`,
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
    requestBody: { ...file, parents: [parentId], appProperties: backupKey ? { backupKey } : undefined },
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
  const root = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || DRIVE_ROOT_FOLDER;
  const spreadsheetId = await ensureBackupFile(drive, root, {
    name: params.title,
    mimeType: SPREADSHEET_MIME_TYPE,
  }, `spreadsheet:${params.backupId}`);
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
  date: string;
  programs: { programLabel: string; fileIds: string[]; proofs: Record<Bucket, string[]> }[];
  loadProof: (bucket: Bucket, path: string) => Promise<{ mimeType: string; buffer: Buffer }>;
}): Promise<{ movedCount: number; uploadedCount: number }> {
  const drive = google.drive({ version: "v3", auth: getGoogleAuth() });
  const ensureFolder = (parent: string, name: string) =>
    ensureBackupFile(drive, parent, { name, mimeType: FOLDER_MIME_TYPE });

  const root = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID || DRIVE_ROOT_FOLDER;
  const backups = await ensureFolder(root, "Backups");
  let movedCount = 0;
  let uploadedCount = 0;
  for (const { programLabel, fileIds, proofs } of params.programs) {
    const programFolder = await ensureFolder(backups, programLabel);
    const dateFolder = await ensureFolder(programFolder, params.date);
    const materialFileIds = new Set(fileIds);
    for (const fileId of materialFileIds) {
      const { data } = await drive.files.get({ fileId, fields: "parents", supportsAllDrives: true });
      if (data.parents?.includes(dateFolder)) continue;
      await drive.files.update({
        fileId,
        addParents: dateFolder,
        removeParents: data.parents?.join(",") || undefined,
        supportsAllDrives: true,
        fields: "id",
      });
    }
    movedCount += materialFileIds.size;

    if (!Object.values<string[]>(proofs).some((paths) => paths.length > 0)) continue;
    const proofFolder = await ensureFolder(dateFolder, "Bukti");
    for (const bucket in proofs) {
      for (const path of proofs[bucket]) {
        const description = `${bucket}/${path}`;
        await ensureBackupFile(drive, proofFolder, {
          name: path.slice(path.lastIndexOf("/") + 1),
          description,
        }, `proof:${description}`, () => params.loadProof(bucket, path));
        uploadedCount++;
      }
    }
  }
  return { movedCount, uploadedCount };
}
