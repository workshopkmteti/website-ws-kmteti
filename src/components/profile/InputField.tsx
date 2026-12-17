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
        <div className="space-y-2">
            <label htmlFor={inputId} className="block text-sm font-medium text-white">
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
                    className="w-full rounded-lg border border-[#5E3C87] bg-[#4A3566]/70 px-4 py-2 text-sm text-white outline-none transition focus:border-[#A855F7] read-only:cursor-not-allowed read-only:opacity-70"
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