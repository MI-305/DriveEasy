import Image from "next/image";
import carImg from '@/public/driveeasy-car.svg';
import lockImg from '@/public/driveeasy-lock.svg';

export default function Home() {
  return (
    <div className="bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900 min-h-screen flex flex-col flex-1 items-center justify-center">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 sm:items-start">

        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <h1 className="absolute top-0 left-0 w-full flex-justify-between text-3xl font-bold leading-10 tracking-tight text-black dark:text-zinc-50 bg-white/10 backdrop-blur-md border-b border-white/20 roundex-xl shadow-xl">
            DRIVEASY
          </h1>
          <p className="absolute top-15 left-10 max-w-md text-xl leading-8 font-semibold text-black dark:text-zinc-50">
            Welcome! <br />
            Please select your portal:
          </p>
        </div>

        <div className="flex flex-col gap-3 w-fit mt-4">
          <div className="flex items-center gap-2 px-2 py-1 bg-white/10 backdrop-blur-md border border-white/20 roundex-xl shadow-xl">
            <Image 
            src={carImg}
            alt="driveeasy-car"
            width={32}
            height={32}
            />
            <h2 className="max-w-md text-2xl font-bold leading-10 tracking-tight text-slate-950 drop-shadow-[0_1.5px_1.5px_rgba(255,255,255,0.4)]">
              [ CUSTOMER PORTAL ]
            </h2>
          </div>

          <div className="flex items-center gap-2 px-2 py-1 bg-white/10 backdrop-blur-md border border-white/20 roundex-xl shadow-xl">
            <Image 
            src={lockImg}
            alt="driveeasy-lock"
            width={32}
            height={32}
            />
            <h3 className="max-w-md text-2xl font-bold leading-10 tracking-tight text-slate-950 drop-shadow-[0_1.5px_1.5px_rgba(255,255,255,0.4)]">
              [ STAFF PORTAL ]
            </h3>
          </div>
        </div>

      </main>
    </div>
  );
}
