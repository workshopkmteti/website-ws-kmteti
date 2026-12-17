import { render, screen, fireEvent, waitFor } from "@testing-library/react";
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

  it("validates final project URL, calls submitFinalProjectAction, and unlocks certificate download when eligible", async () => {
    render(<CertificateView />);

    const downloadBtn = screen.getByRole("button", { name: /Unduh Sertifikat/i });
    expect(downloadBtn).toBeDisabled();

    const urlInput = screen.getByLabelText(/Link Final Project/i);
    fireEvent.change(urlInput, { target: { value: "https://invalid-site.com/file" } });
    fireEvent.click(screen.getByRole("button", { name: /Kumpulkan Final Project/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Google Drive, YouTube, atau GitHub/i);
    expect(submitFinalProjectMock).not.toHaveBeenCalled();

    fireEvent.change(urlInput, { target: { value: "https://github.com/kmteti/final-project" } });
    fireEvent.click(screen.getByRole("button", { name: /Kumpulkan Final Project/i }));

    await waitFor(() => {
      expect(submitFinalProjectMock).toHaveBeenCalledWith(
        "reg-default",
        "https://github.com/kmteti/final-project",
      );
      expect(screen.getByRole("button", { name: /Unduh Sertifikat/i })).toBeEnabled();
    });
  });
});
