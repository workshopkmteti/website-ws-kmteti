import Link from "next/link";
import Image from "next/image";
import { lmsButton } from "./lmsStyles";
const imgMascot = "/MascotKecil.svg";
const imgLogoWorkshop = "/logo_putih.svg";

type HeroBannerProps = {
  userName: string;
  greeting: string;
  tagline: string;
  eventTitle: string;
  eventDesc: string;
  eventHref: string;
};

export default function HeroBanner({
  userName,
  greeting,
  tagline,
  eventTitle,
  eventDesc,
  eventHref,
}: HeroBannerProps) {
  return (
    <section className="grid items-center gap-4 @3xl:mb-6 @3xl:grid-cols-[.82fr_1fr] @3xl:gap-7" aria-label="Selamat datang">
      <div className="min-w-0">
        <h1 className="wrap-break-word text-[clamp(1.55rem,3vw,2.5rem)] leading-tight font-extrabold text-[#ebe6f0]">
          {greeting}, {userName}!
        </h1>
        <p className="text-[clamp(1rem,1.8vw,1.55rem)] leading-snug text-[#ebe6f0]">{tagline}</p>
      </div>

      <div className="relative isolate flex min-h-34 items-center overflow-hidden rounded-2xl bg-radial-[ellipse_at_9%_0%] from-[#3626a7] via-[#360568] to-[#1e0339] px-3 py-4 @md:px-4">
        <div className="pointer-events-none absolute top-[45%] -right-14 -z-10 size-56 rounded-full bg-[#17022c] shadow-[inset_0_10px_22px_#5e3786,0_0_70px_#78589a]" aria-hidden="true" />
        <div className="relative min-w-0 max-w-[61%]">
          <p className="wrap-break-word text-lg leading-tight font-bold text-[#c1b2d0] @md:text-2xl">{eventTitle}</p>
          <p className="text-xs leading-snug font-medium text-[#c1b2d0] @md:text-base">{eventDesc}</p>
          <Link href={eventHref} className={`${lmsButton} mt-2 px-4 text-xs @md:px-6 @md:text-base`}>
            Register Now
          </Link>
        </div>

        <Image src={imgMascot} alt="" className="pointer-events-none absolute right-[17%] -z-10 h-auto w-1/4 max-w-39 object-contain @3xl:right-[27%]" width={265} height={184} />
        <Image src={imgLogoWorkshop} alt="" className="pointer-events-none absolute right-3 bottom-2 h-auto w-12 @md:w-18" width={97} height={32} />
      </div>
    </section>
  );
}
