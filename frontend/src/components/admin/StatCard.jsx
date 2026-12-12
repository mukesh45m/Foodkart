const colorStyles = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
    cyan: "bg-cyan-50 text-cyan-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600"
};

export default function StatCard({
    title,
    value,
    icon: Icon,
    color = "red",
    description
}) {

    const iconStyle =
        colorStyles[color] || colorStyles.red;

    return (

        <article className="group rounded-2xl
                            border border-slate-200
                            bg-white p-5 shadow-sm
                            transition-all duration-300
                            hover:-translate-y-1
                            hover:shadow-lg">

            {/* Card Icon */}

            <div className="mb-5 flex items-center
                            justify-between">

                <div className={`
                    flex h-12 w-12 items-center
                    justify-center rounded-xl
                    ${iconStyle}
                `}>

                    {Icon && (
                        <Icon className="h-6 w-6" />
                    )}

                </div>

                <span className="rounded-full
                                 bg-slate-50 px-3 py-1
                                 text-xs text-slate-500">

                    Overview

                </span>

            </div>

            {/* Card Title */}

            <p className="text-sm font-medium
                          text-slate-500">

                {title}

            </p>

            {/* Card Value */}

            <h3 className="mt-2 break-words
                           text-3xl font-bold
                           tracking-tight text-slate-900">

                {value ?? 0}

            </h3>

            {/* Card Description */}

            {description && (

                <p className="mt-3 text-xs
                              leading-relaxed
                              text-slate-400">

                    {description}

                </p>

            )}

        </article>
    );
}