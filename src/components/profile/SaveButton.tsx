import { lmsButton } from "../lmsStyles";

interface SaveButtonProps {
    onClick?: () => void;
}

export default function SaveButton({
    onClick,
}: SaveButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`${lmsButton} min-h-11 w-full max-w-68 rounded-xl border-[#46558f]/40 text-lg font-bold @md:min-h-13 @md:text-[1.65rem]`}
        >
            SAVE
        </button>
    );
}
