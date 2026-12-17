import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import RegisterForm from "@/components/RegisterForm";

const pushMock = vi.fn();
let currentSearchParams = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(currentSearchParams),
}));

const SAMPLE_COURSES = [
  "Bootcamp - Artificial Intelligence",
  "Bootcamp - Data Science",
  "Pelatihan Genap - STM32",
  "Pelatihan Genap - Web Development II",
  "Pelatihan Ganjil - UI/UX Design",
  "TETI Programming Week - CTF",
];

describe("RegisterForm Component", () => {
  beforeEach(() => {
    pushMock.mockReset();
    currentSearchParams = "";
  });

  it("reads query parameter q as the initial search value and filters courses", () => {
    currentSearchParams = "q=STM32";
    render(<RegisterForm initialCourses={SAMPLE_COURSES} />);

    const searchInput = screen.getByRole("searchbox", { name: /Cari program/i });
    expect(searchInput).toHaveValue("STM32");
    expect(screen.getByText("Pelatihan Genap - STM32")).toBeInTheDocument();
    expect(screen.queryByText("Bootcamp - Artificial Intelligence")).not.toBeInTheDocument();
  });

  it("renders the registration form correctly", () => {
    render(<RegisterForm initialCourses={SAMPLE_COURSES} />);

    expect(screen.getByText("CHOOSE THE COURSE/COMPETITION")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /SUBMIT/i })).toBeInTheDocument();
  });

  it("shows an empty state instead of static courses when no open programs are provided", () => {
    render(<RegisterForm initialCourses={[]} />);

    expect(screen.getByText(/Belum ada program yang dibuka/i)).toBeInTheDocument();
    expect(screen.queryByText("Pelatihan Genap - STM32")).not.toBeInTheDocument();
    expect(screen.queryByText("TETI Programming Week - CTF")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /SUBMIT/i })).toBeDisabled();
  });

  it("announces an empty search result without moving focus from the search field", () => {
    const { rerender } = render(
      <RegisterForm initialCourses={["Pelatihan Genap - STM32"]} initialQuery="STM" />,
    );
    const search = screen.getByRole("searchbox", { name: /Cari program/i });
    search.focus();
    fireEvent.change(search, { target: { value: "Tidak ada" } });
    rerender(<RegisterForm initialCourses={["Pelatihan Genap - STM32"]} initialQuery="STM" />);

    expect(screen.getByRole("status")).toHaveTextContent("Program tidak ditemukan.");
    expect(search).toHaveFocus();
  });

  it("filters courses when searching and navigates to /payment with selected courses", () => {
    render(<RegisterForm initialCourses={SAMPLE_COURSES} />);

    fireEvent.click(screen.getByRole("button", { name: /Search/i }));
    const searchInput = screen.getByRole("searchbox", { name: /Cari program/i });
    fireEvent.change(searchInput, { target: { value: "STM32" } });

    expect(screen.getByText("Pelatihan Genap - STM32")).toBeInTheDocument();
    expect(screen.queryByText("Bootcamp - Artificial Intelligence")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Pelatihan Genap - STM32"));
    fireEvent.click(screen.getByRole("button", { name: /SUBMIT/i }));

    expect(pushMock).toHaveBeenCalledWith(
      "/course/payment?courses=Pelatihan%20Genap%20-%20STM32",
    );
  });

  it("filters by category and sorts courses", () => {
    render(<RegisterForm initialCourses={SAMPLE_COURSES} />);

    fireEvent.click(screen.getByRole("button", { name: /Filter/i }));
    expect(screen.getByRole("button", { name: /Filter: Bootcamp/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Sort By/i }));
    expect(screen.getByRole("button", { name: /Sort By: Z-A/i })).toBeInTheDocument();
  });

  it("marks selected course row with aria-pressed and supports pagination", () => {
    render(<RegisterForm initialCourses={SAMPLE_COURSES} />);

    const firstRow = screen.getByRole("button", { name: /Bootcamp - Artificial Intelligence/i });
    expect(firstRow).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(firstRow);
    expect(firstRow).toHaveAttribute("aria-pressed", "true");

    const nextPageBtn = screen.getByRole("button", { name: /^NEXT$/i });
    fireEvent.click(nextPageBtn);
    expect(screen.getByText("TETI Programming Week - CTF")).toBeInTheDocument();
  });
});
