window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2497", {
  opcode: "OP_2497",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  const fl = g && g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Flags", `0x${fl.toString(16).toUpperCase()}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_CAN_FLY [2497 / 0x09C1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});