import Image from "next/image";
import type { AttendanceStatus } from "@/types/attendance";

type AttendanceDotProps = {
  status: AttendanceStatus;
};

export default function AttendanceDot({
  status,
}: AttendanceDotProps) {
  const img =
    status === "present"
      ? "/Type-Checked.svg"
      : status === "absent"
      ? "/Type-Crossed.svg"
      : "/Type-Unchecked.svg";

  const label =
    status === "present" ? "Hadir" : status === "absent" ? "Tidak hadir" : "Belum dicatat";

  return <Image src={img} alt={label} width={74} height={74} className="-m-1.5 size-12 object-contain @xl:-m-2 @xl:size-14" />;
}
