import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  isCertificateEligible,
  isValidFinalProjectUrl,
  isValidMaterialFileSize,
} from "@/features/lms/eligibility";
import MaterialsView from "@/features/lms/MaterialsView";
import CertificateView from "@/features/lms/CertificateView";

const submitFinalProjectMock = vi.fn();

vi.mock("@/actions/lms", () => ({
  submitFinalProjectAction: (...args: unknown[]) => submitFinalProjectMock(...args),
}));

describe("LMS Eligibility & Validation", () => {
  it("enforces final project submission and max 2 absences out of 6", () => {
    expect(isCertificateEligible(true, 0)).toBe(true);
    expect(isCertificateEligible(true, 2)).toBe(true);
    expect(isCertificateEligible(true, 3)).toBe(false);
    expect(isCertificateEligible(false, 1)).toBe(false);
  });

  it("allows only Google Drive, YouTube, or GitHub URLs for final project", () => {
    expect(isValidFinalProjectUrl("https://github.com/kmteti/project")).toBe(true);
    expect(isValidFinalProjectUrl("https://drive.google.com/file/d/123")).toBe(true);
    expect(isValidFinalProjectUrl("https://youtu.be/abc123")).toBe(true);
    expect(isValidFinalProjectUrl("https://example.com/random")).toBe(false);
    expect(isValidFinalProjectUrl("not-a-url")).toBe(false);
  });

  it("enforces 20 MB max size for training materials", () => {
    expect(isValidMaterialFileSize(1024)).toBe(true);
    expect(isValidMaterialFileSize(20 * 1024 * 1024)).toBe(true);
    expect(isValidMaterialFileSize(20 * 1024 * 1024 + 1)).toBe(false);
    expect(isValidMaterialFileSize(0)).toBe(false);
  });
});

describe("MaterialsView", () => {
  const materials = [
    {
      id: "m1",
      program: "Pelatihan Genap - MatLab",
      session: 1,
      title: "Sesi 1: Introduction to Matlab",
      date: "Sesi 1",
      meetUrl: "https://meet.google.com/klm-nopq-rst",
      driveUrl: "https://drive.google.com/file/d/matlab-1",
      fileSizeLabel: "3.5 MB",
    },
    {
      id: "m2",
      program: "Pelatihan Genap - Proteus #2",
      session: 1,
      title: "Sesi 1: Skematik Rangkaian",
      date: "Sesi 1",
      meetUrl: null,
      driveUrl: null,
      fileSizeLabel: "0.0 MB",
    },
  ];

  it("renders materials and filters by program", async () => {
    render(<MaterialsView initialMaterials={materials} />);

    expect(screen.getByText("Materi & Google Meet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Gabung Google Meet/i })).toHaveAttribute(
      "href",
      "https://meet.google.com/klm-nopq-rst",
    );

    fireEvent.change(screen.getByLabelText(/Filter program/i), {
      target: { value: "Pelatihan Genap - MatLab" },
    });
    await waitFor(() => expect(screen.queryByText(/Skematik Rangkaian/i)).not.toBeInTheDocument());
  });

  it("does not invent links for sessions without a Meet or Drive URL", () => {
    render(<MaterialsView initialMaterials={[materials[1]]} />);

    expect(screen.queryByRole("link", { name: /Gabung Google Meet/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Buka Materi/i })).not.toBeInTheDocument();
  });

  it("explains when no material is available yet", () => {
    render(<MaterialsView initialMaterials={[]} />);

    expect(screen.getByText(/Belum ada materi/i)).toBeInTheDocument();
  });
});

describe("CertificateView", () => {
  beforeEach(() => {
    submitFinalProjectMock.mockReset();
    submitFinalProjectMock.mockResolvedValue({ ok: true });
  });

  const trainings = [
    { registrationId: "reg-1", programTitle: "Pelatihan Genap - MatLab", submittedUrl: null, absences: 2 },
    {
      registrationId: "reg-2",
      programTitle: "Pelatihan Genap - Proteus",
      submittedUrl: "https://github.com/kmteti/proteus",
      absences: 3,
    },
  ];

  it("shows an empty state when no approved training exists", () => {
    render(<CertificateView registrations={[]} />);

    expect(screen.getByText(/Belum ada pelatihan yang disetujui/i)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("unlocks only the eligible training after a successful submission", async () => {
    render(<CertificateView registrations={trainings} />);

    const eligibleTraining = within(screen.getByRole("group", { name: trainings[0].programTitle }));
    const otherTraining = within(screen.getByRole("group", { name: trainings[1].programTitle }));
    expect(eligibleTraining.queryByRole("link", { name: /Unduh Sertifikat/i })).not.toBeInTheDocument();
    expect(otherTraining.getByText("3/6 (maks 2)")).toBeInTheDocument();

    const urlInput = eligibleTraining.getByLabelText(/Link Final Project/i);
    fireEvent.change(urlInput, { target: { value: "https://invalid-site.com/file" } });
    fireEvent.click(eligibleTraining.getByRole("button", { name: /Kumpulkan Final Project/i }));
    expect(eligibleTraining.getByRole("alert")).toHaveTextContent(/Google Drive, YouTube, atau GitHub/i);
    expect(submitFinalProjectMock).not.toHaveBeenCalled();

    fireEvent.change(urlInput, { target: { value: "https://github.com/kmteti/final-project" } });
    fireEvent.click(eligibleTraining.getByRole("button", { name: /Kumpulkan Final Project/i }));

    expect(await eligibleTraining.findByRole("link", { name: /Unduh Sertifikat/i })).toHaveAttribute(
      "href",
      "/api/certificate?registrationId=reg-1",
    );
    expect(submitFinalProjectMock).toHaveBeenCalledWith("reg-1", "https://github.com/kmteti/final-project");
    expect(otherTraining.queryByRole("link", { name: /Unduh Sertifikat/i })).not.toBeInTheDocument();
    expect(otherTraining.getByLabelText(/Link Final Project/i)).toHaveValue(trainings[1].submittedUrl);
  });

  it("edits the saved link for the selected training", async () => {
    render(<CertificateView registrations={trainings} />);

    const training = within(screen.getByRole("group", { name: trainings[1].programTitle }));
    const projectUrl = "https://youtu.be/new-link";
    fireEvent.change(training.getByLabelText(/Link Final Project/i), { target: { value: projectUrl } });
    fireEvent.click(training.getByRole("button", { name: /Simpan Perubahan/i }));

    await waitFor(() => expect(training.getByText(`✓ ${projectUrl}`)).toBeInTheDocument());
    expect(submitFinalProjectMock).toHaveBeenCalledWith("reg-2", projectUrl);
  });
});
