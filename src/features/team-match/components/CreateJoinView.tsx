import { useState } from "react";
import { validateTeamCode, validateTeamName } from "../logic";

type CreateJoinViewProps = {
  onCreateTeam: (name: string) => void;
  onJoinTeam: (code: string) => void;
  onCheckAvailability: () => void;
  createError?: string | null;
  joinError?: string | null;
};

const headingClass = "text-center text-2xl leading-tight font-bold text-white sm:text-4xl lg:text-5xl";
const formClass = "flex w-full flex-col items-start gap-4 rounded-[15px] border-[3px] border-white px-4 py-5 sm:px-8 lg:min-h-[280px] lg:gap-6 lg:border-4 lg:py-7";
const fieldClass = "min-h-12 w-full rounded-[15px] border-[3px] bg-transparent px-3 text-base text-white transition-colors placeholder:text-white/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-[66px] lg:border-4 lg:px-4";
const buttonClass = "inline-flex min-h-11 w-full max-w-[214px] items-center justify-center rounded-[18px] bg-linear-to-b from-[#33488d] to-[#1c0f3e] px-5 py-2 font-mono text-lg font-medium tracking-[0.02em] text-[#e6edf4] shadow-[0_0_16px_4px_#011d3e5c,inset_2px_4px_4px_#0004] transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-[62px] lg:text-[29px]";

export default function CreateJoinView({
  onCreateTeam,
  onJoinTeam,
  onCheckAvailability,
  createError,
  joinError,
}: CreateJoinViewProps) {
  const [teamName, setTeamName] = useState("");
  const [teamCode, setTeamCode] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateTeamName(teamName);
    if (error) {
      setNameError(error);
      return;
    }
    setNameError(null);
    onCreateTeam(teamName.trim());
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateTeamCode(teamCode);
    if (error) {
      setCodeError(error);
      return;
    }
    setCodeError(null);
    onJoinTeam(teamCode.trim());
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTeamName(e.target.value);
    if (nameError) setNameError(null);
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTeamCode(e.target.value);
    if (codeError) setCodeError(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1018px] flex-col items-center py-5 font-sans sm:py-10 lg:pt-[138px]">
      <h1 className={`${headingClass} mb-8 lg:mb-[88px]`}>CREATE / JOIN TEAM</h1>

      <div className="flex w-full flex-col gap-6 lg:gap-12">
        <form onSubmit={handleCreateSubmit} className={formClass}>
          <h2 className="text-xl font-normal text-white lg:mb-2 lg:text-[29px]">Create Team</h2>
          <input
            type="text"
            value={teamName}
            onChange={handleNameChange}
            placeholder="Enter your team name"
            aria-label="Team name"
            aria-invalid={!!(nameError || createError)}
            className={`${fieldClass} ${nameError || createError ? "border-red-300" : "border-white"}`}
          />
          <button type="submit" className={buttonClass}>Create</button>
          {(nameError || createError) && (
            <p className="text-sm font-semibold text-red-300" role="alert">
              {nameError || createError}
            </p>
          )}
        </form>

        <form onSubmit={handleJoinSubmit} className={formClass}>
          <h2 className="text-xl font-normal text-white lg:mb-2 lg:text-[29px]">Join Team</h2>
          <input
            type="text"
            value={teamCode}
            onChange={handleCodeChange}
            placeholder="Enter your team code"
            aria-label="Team code"
            aria-invalid={!!(codeError || joinError)}
            className={`${fieldClass} ${codeError || joinError ? "border-red-300" : "border-white"}`}
          />
          <button type="submit" className={buttonClass}>Join</button>
          {(codeError || joinError) && (
            <p className="text-sm font-semibold text-red-300" role="alert">
              {codeError || joinError}
            </p>
          )}
        </form>
      </div>

      <section className="mt-12 flex w-full flex-col items-center gap-6 lg:mt-[88px] lg:gap-12">
        <h2 className={headingClass}>TEAM AVAILABILITY</h2>
        <button type="button" onClick={onCheckAvailability} className={buttonClass}>CHECK</button>
      </section>
    </div>
  );
}
