
export default function AnalyticsCard({

    title,

    value,

    icon: Icon,

    color = "bg-red-50 text-red-600",

    description

}) {

    return (

        <div className="rounded-2xl border
                        border-slate-200 bg-white
                        p-5 shadow-sm transition
                        hover:shadow-md">

            <div className="flex items-start
                            justify-between gap-4">

                <div className="min-w-0">

                    <p className="text-sm
                                  font-medium
                                  text-slate-500">

                        {title}

                    </p>

                    <h2 className="mt-3 break-words
                                   text-2xl font-bold
                                   text-slate-900">

                        {value ?? "—"}

                    </h2>

                </div>

                <div className={`shrink-0 rounded-xl
                                 p-3 ${color}`}>

                    <Icon size={24} />

                </div>

            </div>

            {description && (

                <p className="mt-3 text-xs
                              text-slate-500">

                    {description}

                </p>

            )}

        </div>

    );

}
