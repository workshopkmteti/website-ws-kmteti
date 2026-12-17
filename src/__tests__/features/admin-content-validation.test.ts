import { describe, expect, it } from "vitest";
import {
  parseAnnouncement,
  parseProgram,
  parseSessionSchedule,
} from "@/features/admin-content/validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

const program = {
  tag: " Pelatihan Genap ",
  title: " Proteus #2 ",
  description: " Rangkaian listrik ",
  schedule: " Sabtu ",
  prerequisites: " Dasar elektronika ",
  whatsapp_group_url: " https://chat.whatsapp.com/grup123 ",
  is_open: "on",
};

const session = {
  program_title: "Pelatihan Genap - Proteus #2",
  session_number: "6",
  title: "Praktik",
  session_date: "2026-12-19",
  start_time: "09:00",
  end_time: "12:00",
  mode: "Online",
  meet_url: "https://meet.google.com/abc-defg-hij",
};

describe("parseProgram", () => {
  it("trims text and derives the slug from the title", () => {
    expect(parseProgram(form(program))).toEqual({
      data: {
        tag: "Pelatihan Genap",
        title: "Proteus #2",
        slug: "proteus-2",
        description: "Rangkaian listrik",
        schedule: "Sabtu",
        prerequisites: "Dasar elektronika",
        whatsapp_group_url: "https://chat.whatsapp.com/grup123",
        is_open: true,
      },
    });
  });

  it("allows a missing group link and a closed program", () => {
    expect(parseProgram(form({ tag: "Pelatihan", title: "Café Linux" }))).toMatchObject({
      data: { slug: "cafe-linux", whatsapp_group_url: "", is_open: false },
    });
  });

  it.each([
    "http://chat.whatsapp.com/grup123",
    "https://chat.whatsapp.com/",
    "https://chat.whatsapp.com.example.com/grup123",
    "https://chat.whatsapp.com@evil.test/grup123",
  ])("rejects a non-invite URL %s", (whatsapp_group_url) => {
    expect(parseProgram(form({ ...program, whatsapp_group_url }))).toHaveProperty("error");
  });

  it("rejects a title that cannot form a slug", () => {
    expect(parseProgram(form({ ...program, title: "###" }))).toHaveProperty("error");
  });
});

describe("parseSessionSchedule", () => {
  it("returns the participant dashboard's schedule fields", () => {
    expect(parseSessionSchedule(form(session))).toEqual({
      data: { ...session, session_number: 6 },
    });
  });

  it.each(["0", "7", "1.5", "1e0"])("rejects session number %s", (session_number) => {
    expect(parseSessionSchedule(form({ ...session, session_number }))).toHaveProperty("error");
  });

  it.each(["08:59", "09:00", "25:00"])("rejects end time %s", (end_time) => {
    expect(parseSessionSchedule(form({ ...session, end_time }))).toHaveProperty("error");
  });

  it("rejects an invalid calendar date", () => {
    expect(parseSessionSchedule(form({ ...session, session_date: "2026-02-30" }))).toHaveProperty("error");
  });

  it("rejects an unsupported mode", () => {
    expect(parseSessionSchedule(form({ ...session, mode: "Hybrid" }))).toHaveProperty("error");
  });

  it("rejects a link outside Google Meet", () => {
    expect(parseSessionSchedule(form({ ...session, meet_url: "javascript:alert(1)" }))).toHaveProperty("error");
  });
});

describe("parseAnnouncement", () => {
  it("trims the title and body", () => {
    expect(parseAnnouncement(form({ title: " Info ", body: " Jadwal berubah. " }))).toEqual({
      data: { title: "Info", body: "Jadwal berubah." },
    });
  });

  it("rejects an announcement without a title", () => {
    expect(parseAnnouncement(form({ title: " ", body: "Jadwal berubah." }))).toHaveProperty("error");
  });
});
