/**
 * Practice-group join pages for the December retreats (src/pages/PracticeJoinTelAviv.tsx).
 * What must hold: the Ein Gedi page says Ein Gedi and tags its rows "egn-retreat",
 * and the Tel Aviv page is unchanged.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PracticeJoinTelAviv from "@/pages/PracticeJoinTelAviv";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: () => ({ insert: async () => ({ error: null }) }),
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

const send = async (lang: "he" | "en", retreat?: "tlv" | "egn") => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
  render(
    <MemoryRouter>
      <PracticeJoinTelAviv lang={lang} retreat={retreat} />
    </MemoryRouter>,
  );
  const formText = document.body.textContent ?? "";
  const by = (n: string) => document.querySelector(`[name="${n}"]`) as HTMLInputElement;
  fireEvent.change(by("full_name"), { target: { value: "Test Person" } });
  fireEvent.change(by("email"), { target: { value: "t@example.com" } });
  fireEvent.change(by("phone"), { target: { value: "0501234567" } });
  fireEvent.click(document.querySelector('input[name="mode"][value="hall"]') as HTMLInputElement);
  fireEvent.click(document.querySelector('input[type="checkbox"]') as HTMLInputElement);
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  return { body: JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body)), formText };
};

afterEach(() => vi.restoreAllMocks());

describe("practice join pages", () => {
  it("Ein Gedi, Hebrew: says Ein Gedi and sends egn-retreat", async () => {
    const { body, formText } = await send("he", "egn");
    expect(formText).toContain("הייתי במקום, בעין גדי");
    expect(formText).not.toContain("הייתי במקום, בתל אביב");
    expect(body.source).toBe("egn-retreat-2026-12|hall|he");
  });
  it("Ein Gedi, English", async () => {
    const { body, formText } = await send("en", "egn");
    expect(formText).toContain("In person, in Ein Gedi");
    expect(body.source).toBe("egn-retreat-2026-12|hall|en");
  });
  it("Tel Aviv unchanged", async () => {
    const { body, formText } = await send("he");
    expect(formText).toContain("הייתי במקום, בתל אביב");
    expect(body.source).toBe("tlv-retreat-2026-12|hall|he");
  });
});
