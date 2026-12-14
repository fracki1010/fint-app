import { describe, it, expect } from "vitest";
import { sellersAtPlace } from "./useSaleSeller";
import type { TeamMember } from "@shared/types";

const member = (id: string, location: string | null, isActive = true) =>
  ({ _id: id, fullName: id, isActive, location }) as TeamMember;

describe("sellersAtPlace", () => {
  const members = [
    member("ana", "aveiro"),
    member("bruno", "centro"),
    member("carla", null),
    member("dani", "aveiro", false),
  ];

  it("keeps only the active members of the chosen place", () => {
    expect(sellersAtPlace(members, "aveiro").map((m) => m._id)).toEqual([
      "ana",
    ]);
  });

  it("lists the members with no place for the central deposit", () => {
    expect(sellersAtPlace(members, "").map((m) => m._id)).toEqual(["carla"]);
  });
});
