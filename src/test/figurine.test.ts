import { describe, expect, it } from "vitest";
import { figurine } from "@/lib/figurine";

describe("figurine", () => {
  it("draws knights, bishops, rooks, queens and kings as figurines", () => {
    expect(figurine("Nf3")).toBe("♞f3");
    expect(figurine("Bxh7+")).toBe("♝xh7+");
    expect(figurine("Rxd4")).toBe("♜xd4");
    expect(figurine("Qd8+")).toBe("♛d8+");
    expect(figurine("Kxh2")).toBe("♚xh2");
    expect(figurine("Nbd2")).toBe("♞bd2");
  });

  it("leaves pawn moves and castling as written", () => {
    expect(figurine("e4")).toBe("e4");
    expect(figurine("dxe5")).toBe("dxe5");
    expect(figurine("O-O")).toBe("O-O");
    expect(figurine("O-O-O")).toBe("O-O-O");
  });
});
