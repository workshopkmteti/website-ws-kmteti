export const PERSONAL_FIELDS = [
  {
    id: "fullName",
    label: "Nama Lengkap",
    type: "text",
    key: "fullName",
  },
  {
    id: "email",
    label: "Alamat Email",
    type: "email",
    key: "email",
  },
  {
    id: "phone",
    label: "Nomor Telepon",
    type: "tel",
    key: "phone",
  },
] as const;

export const ACADEMIC_FIELDS = [
  {
    id: "university",
    label: "Asal Universitas",
    type: "text",
    key: "university",
  },
  {
    id: "major",
    label: "Jurusan",
    type: "text",
    key: "major",
  },
  {
    id: "nim",
    label: "NIM",
    type: "text",
    key: "nim",
  },
  {
    id: "batch",
    label: "Angkatan",
    type: "text",
    key: "batch",
  },
] as const;