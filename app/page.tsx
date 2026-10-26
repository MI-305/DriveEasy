export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <h1 className="absolute top-0 left-0 w-full flex-justify-between text-3xl font-bold leading-10 tracking-tight text-black dark:text-zinc-50 bg-white/10 backdrop-blur-md border-b border-white/20 roundex-xl shadow-xl">
            DRIVEASY
          </h1>
          <p className="absolute top-15 left-10 max-w-md text-xl leading-8 font-semibold text-black dark:text-zinc-50">
            Welcome! <br />
            Please select your portal:
          </p>
        </div>
        <div className="flex flex-col items-center gap-4 text-base font-medium">
          <h2 className="max-w-md text-2xl font-bold leading-10 tracking-tight text-black dark:text-zinc-50 bg-white/10 backdrop-blur-md border border-white/20 roundex-xl shadow-xl">
            [ CUSTOMER PORTAL ]
          </h2>
          <h3 className="max-w-md text-2xl font-bold leading-10 tracking-tight text-black dark:text-zinc-50 bg-white/10 backdrop-blur-md border border-white/20 roundex-xl shadow-xl">
            [ STAFF PORTAL ]
          </h3>
        </div>
      </main>
    </div>
  );
}
