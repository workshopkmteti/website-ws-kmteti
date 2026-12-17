import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import type { PublicProgram } from "@/features/programs/public";

const mockGetPublicPrograms = vi.fn<() => Promise<PublicProgram[]>>();

vi.mock("@/lib/queries/programs", () => ({
  getPublicPrograms: () => mockGetPublicPrograms(),
}));

describe("Home landing page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it("loads and displays programs from getPublicPrograms", async () => {
    mockGetPublicPrograms.mockResolvedValueOnce([
      {
        id: "p-db-1",
        slug: "embedded-rust",
        tag: "Pelatihan Ganjil",
        title: "Embedded Rust",
        label: "Pelatihan Ganjil - Embedded Rust",
        description: "Pemrograman mikrokontroler dengan Rust.",
        schedule: "Sabtu, 09:00 - 12:00 WIB",
        prerequisites: "Dasar C atau Rust",
        isOpen: true,
      },
    ]);

    render(await Home());

    expect(mockGetPublicPrograms).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Embedded Rust")).toBeInTheDocument();
    expect(screen.queryByText("IMAGE PROCESSING")).not.toBeInTheDocument();
  });

  it("displays empty state when database has no programs", async () => {
    mockGetPublicPrograms.mockResolvedValueOnce([]);

    render(await Home());

    expect(mockGetPublicPrograms).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Belum ada program pelatihan/i)).toBeInTheDocument();
  });
});
