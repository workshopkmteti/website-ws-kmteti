import { ChangeEvent, ReactNode, useId } from "react";

interface InputFieldProps {
    label: string;
    type?: string;
    value: string;
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
    rightSlot?: ReactNode;
    readOnly?: boolean;
}

export default function InputField({
    label,
    type = "text",
    value,
    onChange,
    rightSlot,
    readOnly = false,
}: InputFieldProps) {
    const inputId = useId();

    return (
        <div className="max-w-lg space-y-1.5">
            <label htmlFor={inputId} className="block text-sm text-[#ebe6f0] @md:text-xl @3xl:text-2xl">
                {label}
            </label>

            <div
                className={`flex ${rightSlot ? "flex-col gap-3 md:flex-row md:items-center" : ""
                    }`}
            >
                <input
                    id={inputId}
                    type={type}
                    value={value}
                    onChange={onChange}
                    readOnly={readOnly}
                    className="min-w-0 w-full rounded-lg border border-[#5e3786] bg-linear-to-r from-[#5e3786]/50 to-[#333333]/50 px-3 py-2 text-base text-[#ebe6f0] shadow-[0_3px_8px_#5e378666] transition focus-visible:border-[#c1b2d0] focus-visible:outline-[#c1b2d0] read-only:cursor-not-allowed @md:px-5 @md:text-xl @3xl:px-7 @3xl:text-2xl"
                />
                {rightSlot && (
                    <div className="flex flex-wrap gap-2">
                        {rightSlot}
                    </div>
                )}
            </div>
        </div>
    );
}
