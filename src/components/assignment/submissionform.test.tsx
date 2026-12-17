import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { submitAssignmentAction } from "@/actions/assignments";
import AssignmentSubmissionForm from "./submissionform";

vi.mock("@/actions/assignments", () => ({ submitAssignmentAction: vi.fn() }));

const savedUrl = "https://drive.google.com/open?id=project";
const replacementUrl = "https://github.com/workshop/project";

beforeEach(() => vi.resetAllMocks());

describe("AssignmentSubmissionForm", () => {
  it("lets participants edit the saved link and displays the result", async () => {
    vi.mocked(submitAssignmentAction).mockResolvedValue({ ok: true });
    render(<AssignmentSubmissionForm assignmentId="assignment-1" availability="open" submissionUrl={savedUrl} />);

    const linkInput = screen.getByRole("textbox", { name: "Assignment link" });
    expect(linkInput).toHaveValue(savedUrl);
    fireEvent.change(linkInput, { target: { value: replacementUrl } });
    fireEvent.click(screen.getByRole("button", { name: "Submit Your Work" }));

    await waitFor(() => expect(submitAssignmentAction).toHaveBeenCalledWith("assignment-1", replacementUrl));
    expect(await screen.findByRole("status")).toHaveTextContent("Assignment link saved.");
  });

  it("keeps the typed link when the action rejects it", async () => {
    vi.mocked(submitAssignmentAction).mockResolvedValue({ ok: false, error: "Pengumpulan belum dibuka." });
    render(<AssignmentSubmissionForm assignmentId="assignment-1" availability="open" submissionUrl={null} />);

    const linkInput = screen.getByRole("textbox", { name: "Assignment link" });
    fireEvent.change(linkInput, { target: { value: replacementUrl } });
    fireEvent.click(screen.getByRole("button", { name: "Submit Your Work" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Pengumpulan belum dibuka.");
    expect(linkInput).toHaveValue(replacementUrl);
  });

  it("shows the saved link after the deadline and removes submission controls", () => {
    render(<AssignmentSubmissionForm assignmentId="assignment-1" availability="closed" submissionUrl={savedUrl} />);

    expect(screen.getByRole("link", { name: "View submitted work" })).toHaveAttribute("href", savedUrl);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit Your Work" })).not.toBeInTheDocument();
  });
});
