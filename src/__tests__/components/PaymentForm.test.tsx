import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PaymentForm from "@/components/PaymentForm";

const pushMock = vi.fn();
const submitRegistrationMock = vi.fn();
let currentSearchParams = "courses=Pelatihan%20Genap%20-%20STM32";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(currentSearchParams),
}));

vi.mock("@/actions/registration", () => ({
  submitRegistrationAction: (...args: unknown[]) => submitRegistrationMock(...args),
}));

describe("PaymentForm Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentSearchParams = "courses=Pelatihan%20Genap%20-%20STM32";
    globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-preview");
    submitRegistrationMock.mockResolvedValue({ ok: true });
  });

  it("renders selected courses and rejects submit without proof image", () => {
    render(<PaymentForm />);

    expect(screen.getByText("PAYMENT")).toBeInTheDocument();
    expect(screen.getByText("UPLOAD THE PROOFING PAYMENT")).toBeInTheDocument();
    expect(screen.getByText(/Upload or drag the proof here/i)).toBeInTheDocument();
    expect(screen.getByText("Pelatihan Genap - STM32")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /SUBMIT/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/upload bukti pembayaran/i);
    expect(submitRegistrationMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("uses a native button to open the payment proof picker", () => {
    render(<PaymentForm />);

    const fileInput = screen.getByLabelText(/Upload bukti pembayaran/i);
    const openPicker = vi.spyOn(fileInput, "click");
    const uploadButton = screen.getByRole("button", { name: /Upload or drag the proof here/i });

    expect(uploadButton.tagName).toBe("BUTTON");
    fireEvent.click(uploadButton);
    expect(openPicker).toHaveBeenCalledOnce();
  });

  it("shows an empty state and blocks submit without falling back to Workshop KMTETI when no courses are selected", () => {
    currentSearchParams = "";
    render(<PaymentForm />);

    expect(screen.getByText(/Belum ada program yang dipilih/i)).toBeInTheDocument();

    const fileInput = screen.getByLabelText(/Upload bukti pembayaran/i);
    const validFile = new File(["img"], "proof.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    fireEvent.click(screen.getByRole("button", { name: /SUBMIT/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/minimal satu program/i);
    expect(submitRegistrationMock).not.toHaveBeenCalled();
  });

  it("submits via submitRegistrationAction and navigates to /dashboard on success", async () => {
    render(<PaymentForm />);

    const fileInput = screen.getByLabelText(/Upload bukti pembayaran/i);
    const validFile = new File(["img"], "proof.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    fireEvent.click(screen.getByRole("button", { name: /SUBMIT/i }));

    await waitFor(() => {
      expect(submitRegistrationMock).toHaveBeenCalledTimes(1);
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });
  });
});
