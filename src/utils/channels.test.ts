import { describe, expect, it } from "vitest";
import { findNextEmptyChannelIndex, getChannelEnterAction } from "./channels";

describe("findNextEmptyChannelIndex", () => {
  it("returns the immediately following input when it is empty", () => {
    expect(findNextEmptyChannelIndex(["first", ""], 0)).toBe(1);
  });

  it("skips populated inputs and finds the next empty slot", () => {
    expect(findNextEmptyChannelIndex(["first", "second", "", ""], 0)).toBe(2);
    expect(findNextEmptyChannelIndex(["a", "", "b", "", "c"], 0)).toBe(1);
  });

  it("treats whitespace-only inputs as empty", () => {
    expect(findNextEmptyChannelIndex(["a", "   "], 0)).toBe(1);
  });

  it("never returns the current input", () => {
    expect(findNextEmptyChannelIndex(["", ""], 0)).toBe(1);
  });

  it("does not wrap to empty slots before the current input", () => {
    expect(findNextEmptyChannelIndex(["", "a", "b"], 1)).toBeNull();
  });

  it("returns null for the last slot and when every later slot is filled", () => {
    expect(findNextEmptyChannelIndex(["a"], 0)).toBeNull();
    expect(findNextEmptyChannelIndex(["a", "b", "c"], 0)).toBeNull();
  });

  it("supports all nine channel slots", () => {
    const channels = ["a", "b", "c", "d", "e", "f", "g", "h", ""];

    expect(findNextEmptyChannelIndex(channels, 0)).toBe(8);
    expect(findNextEmptyChannelIndex(channels, 8)).toBeNull();
  });

  it("ignores out-of-range indices", () => {
    expect(findNextEmptyChannelIndex(["a", ""], -1)).toBeNull();
    expect(findNextEmptyChannelIndex(["a", ""], 5)).toBeNull();
  });

  it("does not mutate the channel list", () => {
    const channels = ["a", "", "b"];

    findNextEmptyChannelIndex(channels, 0);

    expect(channels).toEqual(["a", "", "b"]);
  });
});

describe("getChannelEnterAction", () => {
  it("focuses an existing empty slot before adding a new one", () => {
    expect(getChannelEnterAction(["first", "", ""], 0, true)).toEqual({
      type: "focus",
      index: 1,
    });
  });

  it("skips populated slots", () => {
    expect(getChannelEnterAction(["a", "b", "", "c"], 0, true)).toEqual({
      type: "focus",
      index: 2,
    });
  });

  it("adds a slot when every later slot is filled and the entry has text", () => {
    expect(getChannelEnterAction(["a", "b", "c"], 0, true)).toEqual({
      type: "add",
    });
  });

  it("adds a slot from the last filled input", () => {
    expect(getChannelEnterAction(["a"], 0, true)).toEqual({ type: "add" });
  });

  it("does not add a slot when the channel limit is reached", () => {
    expect(getChannelEnterAction(["a", "b", "c"], 0, false)).toEqual({
      type: "none",
    });
  });

  it("does not add a slot from an empty input", () => {
    expect(getChannelEnterAction([""], 0, true)).toEqual({ type: "none" });
    expect(getChannelEnterAction(["a", "   "], 1, true)).toEqual({
      type: "none",
    });
  });

  it("does not add a slot for an out-of-range input", () => {
    expect(getChannelEnterAction(["a"], 3, true)).toEqual({ type: "none" });
  });

  it("does not mutate the channel list", () => {
    const channels = ["a", "b"];

    getChannelEnterAction(channels, 0, true);

    expect(channels).toEqual(["a", "b"]);
  });
});
