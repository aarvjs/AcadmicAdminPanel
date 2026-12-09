import Image from "next/image";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md mb-6 text-center">
        <div className="w-44 h-28 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto shadow-xs overflow-hidden p-2">
          <Image
            src="/images/ipst-logo.jpg"
            alt="IPS(T) Academy Logo"
            width={165}
            height={100}
            className="object-contain w-full h-full"
            priority
          />
        </div>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">
          IPS(T) Academy Rewards
        </h1>
        <p className="text-xs text-slate-500">Administration Portal</p>
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">{children}</div>
    </div>
  );
}
