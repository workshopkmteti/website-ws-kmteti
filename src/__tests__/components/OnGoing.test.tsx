import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import OnGoing from "@/components/OnGoing";
import type { PublicProgram } from "@/features/programs/public";

const OPEN_PROGRAM: PublicProgram = {
  id: "prog-1",
  slug: "image-processing",
  tag: "Pelatihan Genap",
  title: "IMAGE PROCESSING",
  label: "Pelatihan Genap - IMAGE PROCESSING",
  description: "Pelatihan pengolahan citra digital menggunakan OpenCV dan Python.",
  schedule: "6 Sesi (Setiap Hari Sabtu, 09:00 - 12:00 WIB)",
  prerequisites: "Dasar Pemrograman Python",
  isOpen: true,
};

const CLOSED_PROGRAM: PublicProgram = {
  id: "prog-2",
  slug: "matlab",
  tag: "Pelatihan Genap",
  title: "MatLab",
  label: "Pelatihan Genap - MatLab",
  description: "",
  schedule: "",
  prerequisites: "",
  isOpen: false,
};

describe("OnGoing Component", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("renders empty state when no programs exist", () => {
    render(<OnGoing programs={[]} />);

    expect(screen.getByRole("heading", { name: /ON GOING/i })).toBeInTheDocument();
    expect(screen.getByText(/Belum ada program pelatihan/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /selengkapnya/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/IMAGE PROCESSING/i)).not.toBeInTheDocument();
  });

  it("opens the detail modal with description, schedule, prerequisites, open status, and Daftar link to /course/register", () => {
    render(<OnGoing programs={[OPEN_PROGRAM]} />);

    const button = screen.getByRole("button", { name: /selengkapnya/i });
    fireEvent.click(button);

    expect(screen.getByRole("heading", { name: /IMAGE PROCESSING/i, level: 3 })).toBeInTheDocument();
    expect(
      screen.getByText(/Pelatihan pengolahan citra digital menggunakan OpenCV dan Python\./i),
    ).toBeInTheDocument();
    expect(screen.getByText(/6 Sesi \(Setiap Hari Sabtu, 09:00 - 12:00 WIB\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Dasar Pemrograman Python/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Pendaftaran Dibuka/i).length).toBeGreaterThan(0);

    const registerLink = screen.getByRole("link", { name: /^Daftar$/i });
    expect(registerLink).toHaveAttribute("href", "/course/register");
    expect(screen.queryByText(/\+62 812-3456-7890/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /tutup/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows closed status, disabled button, and clean fallbacks for a closed program with empty optional fields", () => {
    render(<OnGoing programs={[CLOSED_PROGRAM]} />);

    fireEvent.click(screen.getByRole("button", { name: /selengkapnya/i }));

    expect(screen.getByRole("heading", { name: /MatLab/i, level: 3 })).toBeInTheDocument();
    expect(screen.getByText(/Deskripsi program belum tersedia/i)).toBeInTheDocument();
    expect(screen.getByText(/Jadwal belum ditentukan/i)).toBeInTheDocument();
    expect(screen.getByText(/Tidak ada prasyarat khusus/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Pendaftaran Ditutup/i).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /^Daftar$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pendaftaran Ditutup/i })).toBeDisabled();
  });

  it("closes the modal when pressing the Escape key", () => {
    render(<OnGoing programs={[OPEN_PROGRAM]} />);

    fireEvent.click(screen.getByRole("button", { name: /selengkapnya/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape", code: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders marquee track when three or more programs are provided and closes on backdrop click", () => {
    const thirdProgram: PublicProgram = {
      id: "prog-3",
      slug: "proteus-2",
      tag: "Pelatihan Genap",
      title: "Proteus #2",
      label: "Pelatihan Genap - Proteus #2",
      description: "Simulasi sirkuit elektronik dan desain PCB.",
      schedule: "Minggu, 09:00 - 12:00 WIB",
      prerequisites: "Dasar Rangkaian Listrik",
      isOpen: true,
    };

    render(<OnGoing programs={[OPEN_PROGRAM, CLOSED_PROGRAM, thirdProgram]} />);

    const buttons = screen.getAllByRole("button", { name: /selengkapnya/i });
    expect(buttons).toHaveLength(12);

    fireEvent.click(buttons[2]);
    const dialog = screen.getByRole("dialog");
    expect(screen.getByRole("heading", { name: /Proteus #2/i, level: 3 })).toBeInTheDocument();

    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
