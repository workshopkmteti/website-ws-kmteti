import type { AdminBackupLog, BackupOperationStatus } from "@/features/admin/backup";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

const BACKUP_TABLES = ["registrations", "attendance_records", "final_projects", "materials", "email_logs"] as const;
const PROOF_BUCKETS = ["commitment_proofs", "refund_proofs"] as const;
const PAGE_SIZE = 500;

type ProofBucket = (typeof PROOF_BUCKETS)[number];
export type ProofPaths = Record<ProofBucket, string[]>;

export function spreadsheetLink(metadata: { spreadsheetUrl?: unknown } | null): string | null {
  const url = metadata?.spreadsheetUrl;
  return typeof url === "string" && /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+(?:\/edit)?$/.test(url) ? url : null;
}

export async function getAdminBackupLogs(): Promise<AdminBackupLog[] | null> {
  const gate = await requireAdmin();
  if ("error" in gate) return null;

  const { data, error } = await createSupabaseAdminClient()
    .from("admin_logs")
    .select("id, action_type, target, status, created_at, metadata")
    .order("created_at", { ascending: false })
    .limit(50)
    .overrideTypes<Array<{
      id: string;
      action_type: AdminBackupLog["action"];
      target: string;
      status: BackupOperationStatus;
      created_at: string;
      metadata: { spreadsheetUrl?: unknown } | null;
    }>, { merge: false }>();

  if (error) return null;
  return data.map((entry) => ({
    id: entry.id,
    action: entry.action_type,
    target: entry.target,
    status: entry.status,
    createdAt: entry.created_at,
    spreadsheetUrl: spreadsheetLink(entry.metadata),
  }));
}

async function readBackupTable(admin: AdminClient, table: (typeof BACKUP_TABLES)[number]) {
  const rows: Record<string, unknown>[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await admin
      .from(table)
      .select(table === "registrations" ? "*, profiles(*)" : "*")
      .order("id")
      .range(offset, offset + PAGE_SIZE - 1)
      .overrideTypes<Record<string, unknown>[], { merge: false }>();
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
}

export async function readBackupData(admin: AdminClient) {
  const tables = await Promise.all(BACKUP_TABLES.map(async (table) => {
    const records = await readBackupTable(admin, table);
    const headers = Object.keys(records[0] ?? { id: null });
    const rows = records.map((record) => headers.map((header) => {
      const value = record[header];
      if (value == null) return "";
      return typeof value === "object" ? JSON.stringify(value) : String(value);
    }));
    return { table, records, values: [headers, ...rows] };
  }));
  const fileIds = tables.find(({ table }) => table === "materials")?.records
    .flatMap(({ drive_file_id }) => typeof drive_file_id === "string" && drive_file_id ? [drive_file_id] : []) ?? [];

  return { tabs: Object.fromEntries(tables.map(({ table, values }) => [table, values])), fileIds };
}

async function listProofObjects(admin: AdminClient, bucket: ProofBucket): Promise<string[]> {
  const storage = admin.storage.from(bucket);
  const paths: string[] = [];
  const folders = [""];
  for (const folder of folders) {
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await storage.list(folder, {
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (error) throw new Error(error.message);
      for (const entry of data) {
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        (entry.id ? paths : folders).push(path);
      }
      if (data.length < PAGE_SIZE) break;
    }
  }
  return paths;
}

export async function readProofPaths(admin: AdminClient): Promise<ProofPaths> {
  const [commitment_proofs, refund_proofs] = await Promise.all(
    PROOF_BUCKETS.map((bucket) => listProofObjects(admin, bucket)),
  );
  return { commitment_proofs, refund_proofs };
}

export async function downloadBackupProof(admin: AdminClient, bucket: ProofBucket, path: string) {
  const { data, error } = await admin.storage.from(bucket).download(path);
  if (error) throw new Error(error.message);
  return { mimeType: data.type || "application/octet-stream", buffer: Buffer.from(await data.arrayBuffer()) };
}
