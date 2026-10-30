import Link from "next/link";
import Image from "next/image";
import carImg from '@/public/driveeasy-car.svg';
import lockImg from '@/public/driveeasy-lock.svg';

export default function Home() {
  return (
    <div className="bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900 min-h-screen w-full flex flex-col items-center justify-center relative">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center gap-4 px-16">

        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <h1 className="absolute top-0 left-0 p-8 sm:p-12 w-full flex justify-between text-5xl font-bold leading-10 tracking-tight text-black dark:text-zinc-50 bg-white/10 backdrop-blur-md border-b border-white/20 rounded-xl shadow-xl">
            DRIVEASY
          </h1>

          <div className="absolute top-24 left-0 p-8 sm:p-12">
            <p className="text-2xl leading-8 font-semibold text-black dark:text-zinc-50">
              Welcome! <br />
              Please select your portal:
            </p>
          </div>
        </div>

        <div className="w-full max-w-xs sm:max-w-sm flex flex-col gap-4 mt-48 sm:mt-0">
          <Link href="/customer/login" className="flex items-center gap-2 px-8 py-5 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl shadow-xl">
            <Image 
            src={carImg}
            alt="driveeasy-car"
            width={32}
            height={32}
            />
            <h2 className="max-w-md text-2xl font-bold leading-10 tracking-tight text-slate-950 drop-shadow-[0_1.5px_1.5px_rgba(255,255,255,0.4)]">
              [ CUSTOMER PORTAL ]
            </h2>
          </Link>

          <Link href="/staff/login" className="flex items-center gap-2 px-8 py-5 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl shadow-xl">
            <Image 
            src={lockImg}
            alt="driveeasy-lock"
            width={32}
            height={32}
            />
            <h2 className="max-w-md text-2xl font-bold leading-10 tracking-tight text-slate-950 drop-shadow-[0_1.5px_1.5px_rgba(255,255,255,0.4)]">
              [ STAFF PORTAL ]
            </h2>
          </Link>
        </div>

      </main>
    </div>
  );
}
