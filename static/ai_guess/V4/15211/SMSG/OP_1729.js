window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1729", {
  opcode: "OP_1729",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 1);
  return [["Unit GUID", g ? g.formatted : "Unknown"], ["Counter", g && g.offset + 4 <= bytes.length ? `${readU32(bytes, g.offset)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_SET_CAN_FLY [1729 / 0x06C1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});