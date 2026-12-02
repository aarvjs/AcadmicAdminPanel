import { GraduationCap } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md mb-6 text-center">
        <div className="w-11 h-11 rounded-xl bg-violet-600 text-white flex items-center justify-center mx-auto shadow-xs">
          <GraduationCap className="w-6 h-6" />
        </div>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">
          IPST Academy Rewards
        </h1>
        <p className="text-xs text-slate-500">Administration Portal</p>
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">{children}</div>
    </div>
  );
}
