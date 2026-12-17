export const DELETE_TARGET_LABELS = {
  attendance_records: "Data Absensi",
  final_projects: "Final Project",
  materials: "Materi",
  payment_proofs: "Bukti Pembayaran",
  registrations: "Data Pendaftaran",
} as const;

export type BackupDeleteTarget = keyof typeof DELETE_TARGET_LABELS;
export type BackupOperationStatus = "legacy" | "running" | "succeeded" | "failed";

export type AdminBackupLog = {
  id: string;
  action: "backup" | "delete";
  target: string;
  status: BackupOperationStatus;
  createdAt: string;
  spreadsheetUrl: string | null;
};

export function isBackupDeleteTarget(value: unknown): value is BackupDeleteTarget {
  return typeof value === "string" && Object.hasOwn(DELETE_TARGET_LABELS, value);
}
