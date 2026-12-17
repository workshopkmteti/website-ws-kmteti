import { lmsButton } from "../lmsStyles";

interface PasswordButtonProps {
    children: React.ReactNode;
    onClick?: () => void;
}

export default function PasswordButton({
    children,
    onClick,
}: PasswordButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`${lmsButton} min-h-10 rounded-[10px] border-[#46558f]/40 text-sm font-bold @md:px-4 @md:text-lg @3xl:text-xl`}
        >
            {children}
        </button>
    );
}
