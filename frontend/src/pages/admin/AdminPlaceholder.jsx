import { Construction } from "lucide-react";

export default function AdminPlaceholder({
    title
}) {

    return (

        <div className="flex min-h-[60vh]
                        items-center justify-center">

            <div className="w-full max-w-lg
                            rounded-3xl border
                            border-slate-200 bg-white
                            p-10 text-center shadow-sm">

                <div className="mx-auto mb-5 flex
                                h-20 w-20 items-center
                                justify-center rounded-2xl
                                bg-red-50 text-red-600">

                    <Construction className="h-10 w-10" />

                </div>

                <h2 className="text-2xl font-bold
                               text-slate-900">

                    {title}

                </h2>

                <p className="mt-3 text-sm
                              leading-relaxed
                              text-slate-500">

                    This module is currently under
                    development and will be available
                    in an upcoming update.

                </p>

                <span className="mt-6 inline-flex
                                 rounded-full bg-amber-50
                                 px-4 py-2 text-xs
                                 font-medium text-amber-700">

                    Coming Soon

                </span>

            </div>

        </div>
    );
}