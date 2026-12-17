"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  createTeamAction,
  joinTeamAction,
  leaveTeamAction,
  updateTeamDetailsAction,
} from "@/actions/team-match";
import {
  MAX_TEAM_MEMBERS,
  formatTeamName,
  normalizeTeamCode,
} from "../logic";
import { type AvailableTeam, type PageMode, type Team } from "../types";
import CreateJoinView from "./CreateJoinView";
import AvailabilityModal from "./AvailabilityModal";
import YourTeamView from "./YourTeamView";
import ConfirmationModal from "./ConfirmationModal";
import Toast from "./Toast";

type TeamMatchContainerProps = {
  initialTeams: AvailableTeam[];
  initialCurrentTeam: Team | null;
};

type PendingAction = {
  type: "create" | "join" | "leave" | "disband";
  payload: string;
};

export default function TeamMatchContainer({
  initialTeams,
  initialCurrentTeam,
}: TeamMatchContainerProps) {
  const [mode, setMode] = useState<PageMode>(
    initialCurrentTeam ? "your_team" : "create_join",
  );
  const [teams, setTeams] = useState<AvailableTeam[]>(initialTeams);
  const [currentTeam, setCurrentTeam] = useState<Team | null>(initialCurrentTeam);
  const [showAvailability, setShowAvailability] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const findTeamByCode = (code: string) =>
    teams.find((team) => team.code.toUpperCase() === code.toUpperCase());

  const handleCreateTeam = (name: string) => {
    setCreateError(null);
    setJoinError(null);

    const normalizedNewName = formatTeamName(name);
    const nameExists = teams.some(
      (team) => team.name.toUpperCase() === normalizedNewName,
    );

    if (nameExists) {
      setCreateError("A team with this name already exists.");
      return;
    }

    setPendingAction({ type: "create", payload: name });
  };

  const executeCreateTeam = async (name: string) => {
    setIsSubmitting(true);
    const result = await createTeamAction(name);
    setIsSubmitting(false);
    setPendingAction(null);

    if (!result.ok || !result.data) {
      setCreateError(result.error ?? "Failed to create team.");
      return;
    }

    const createdTeam = result.data;
    setTeams((prev) => [
      ...prev.filter((team) => team.code !== createdTeam.code),
      {
        id: createdTeam.id,
        name: createdTeam.name,
        code: createdTeam.code,
        membersCount: 1,
        maxMembers: MAX_TEAM_MEMBERS,
      },
    ]);
    setCurrentTeam(createdTeam);
    setMode("your_team");
    setToast({
      message: `Team "${createdTeam.name}" created successfully!`,
      type: "success",
    });
  };

  const handleJoinTeam = (code: string) => {
    setCreateError(null);
    setJoinError(null);

    const uppercaseCode = normalizeTeamCode(code);
    const targetTeam = findTeamByCode(uppercaseCode);

    if (!targetTeam) {
      setJoinError("Team code not found.");
      return;
    }

    if (targetTeam.membersCount >= targetTeam.maxMembers) {
      setJoinError("This team is already full.");
      return;
    }

    setPendingAction({ type: "join", payload: uppercaseCode });
  };

  const executeJoinTeam = async (code: string) => {
    setIsSubmitting(true);
    const result = await joinTeamAction(code);
    setIsSubmitting(false);
    setPendingAction(null);

    if (!result.ok || !result.data) {
      setJoinError(result.error ?? "Failed to join team.");
      return;
    }

    const joinedTeam = result.data;
    const nextCount = Math.min(MAX_TEAM_MEMBERS, 1 + joinedTeam.members.length);
    setTeams((prev) =>
      prev.map((team) =>
        team.code === joinedTeam.code ? { ...team, membersCount: nextCount } : team,
      ),
    );
    setCurrentTeam(joinedTeam);
    setMode("your_team");
    setToast({
      message: `Successfully joined team "${joinedTeam.name}"!`,
      type: "success",
    });
  };

  const handleSelectTeam = (code: string) => {
    const uppercaseCode = normalizeTeamCode(code);
    const targetTeam = findTeamByCode(uppercaseCode);

    if (targetTeam) {
      if (targetTeam.membersCount >= targetTeam.maxMembers) {
        return;
      }

      setPendingAction({ type: "join", payload: targetTeam.code });
    }
    setShowAvailability(false);
  };

  const handleCheckAvailability = () => {
    setCreateError(null);
    setJoinError(null);
    setShowAvailability(true);
  };

  const handleLeaveOrDisband = () => {
    if (!currentTeam) return;

    setPendingAction({
      type: currentTeam.isLeader ? "disband" : "leave",
      payload: currentTeam.code,
    });
  };

  const executeLeaveOrDisband = async () => {
    setIsSubmitting(true);
    const result = await leaveTeamAction();
    setIsSubmitting(false);
    setPendingAction(null);

    if (!result.ok || !result.data) {
      setToast({
        message: result.error ?? "Failed to leave team.",
        type: "error",
      });
      return;
    }

    const { action, teamCode } = result.data;
    if (action === "disbanded") {
      setTeams((prev) => prev.filter((team) => team.code !== teamCode));
      setToast({
        message: "Team disbanded successfully.",
        type: "success",
      });
    } else {
      setTeams((prev) =>
        prev.map((team) =>
          team.code === teamCode
            ? { ...team, membersCount: Math.max(1, team.membersCount - 1) }
            : team,
        ),
      );
      setToast({
        message: "Left team successfully.",
        type: "success",
      });
    }

    setMode("create_join");
    setCurrentTeam(null);
  };

  const handleSubmitWork = async (updatedTeam: Team) => {
    setIsSubmitting(true);
    const result = await updateTeamDetailsAction(
      updatedTeam.id,
      updatedTeam.leader,
      updatedTeam.members,
    );
    setIsSubmitting(false);

    if (!result.ok) {
      setToast({
        message: result.error ?? "Failed to save team details.",
        type: "error",
      });
      return;
    }

    setMode("create_join");
    setCurrentTeam(null);
    setToast({
      message: "Work submitted successfully!",
      type: "success",
    });
  };

  const pendingTeamName =
    pendingAction && pendingAction.type !== "create"
      ? (findTeamByCode(pendingAction.payload)?.name ?? currentTeam?.name ?? "")
      : "";

  return (
    <div className="relative flex flex-col items-center pb-12">
      <div className="relative z-10 flex w-full flex-1 flex-col items-center justify-center pt-4">
        <AnimatePresence mode="wait">
          {mode === "create_join" ? (
            <motion.div
              key="create_join"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              className="w-full flex justify-center"
            >
              <CreateJoinView
                onCreateTeam={handleCreateTeam}
                onJoinTeam={handleJoinTeam}
                onCheckAvailability={handleCheckAvailability}
                createError={createError}
                joinError={joinError}
              />
            </motion.div>
          ) : (
            currentTeam && (
              <motion.div
                key="your_team"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                className="w-full flex justify-center"
              >
                <YourTeamView
                  key={currentTeam.code}
                  team={currentTeam}
                  onSubmit={handleSubmitWork}
                  onLeaveOrDisband={handleLeaveOrDisband}
                />
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>

      {/* Availability Modal */}
      <AnimatePresence>
        {showAvailability && (
          <AvailabilityModal
            teams={teams}
            onClose={() => setShowAvailability(false)}
            onSelectTeam={handleSelectTeam}
          />
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {pendingAction && (
          <ConfirmationModal
            title={
              pendingAction.type === "create"
                ? "Create Team"
                : pendingAction.type === "join"
                  ? "Join Team"
                  : pendingAction.type === "disband"
                    ? "Disband Team"
                    : "Leave Team"
            }
            message={
              pendingAction.type === "create"
                ? `Are you sure you want to create the team "${formatTeamName(pendingAction.payload)}"?`
                : pendingAction.type === "join"
                  ? `Are you sure you want to join the team "${pendingTeamName}" (Code: ${pendingAction.payload.toUpperCase()})?`
                  : pendingAction.type === "disband"
                    ? `Are you sure you want to disband the team "${pendingTeamName}"? This action cannot be undone.`
                    : `Are you sure you want to leave the team "${pendingTeamName}"?`
            }
            isPending={isSubmitting}
            onConfirm={() => {
              if (pendingAction.type === "create") {
                void executeCreateTeam(pendingAction.payload);
              } else if (pendingAction.type === "join") {
                void executeJoinTeam(pendingAction.payload);
              } else {
                void executeLeaveOrDisband();
              }
            }}
            onCancel={() => setPendingAction(null)}
          />
        )}
      </AnimatePresence>

      {/* Toast Alert */}
      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
