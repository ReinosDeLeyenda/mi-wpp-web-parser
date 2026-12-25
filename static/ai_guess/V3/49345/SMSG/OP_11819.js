window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11819", {
  opcode: "OP_11819",
  parse(bytes) {
    if (bytes.length < 18) return null;
    const { readF32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_MOVE_SET_FACING [11819 / 0x2E2B] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["UnitGUID", unit ? unit.formatted : "Unknown"],
        ["Facing", `${readF32(bytes, bytes.length - 4).toFixed(4)}`]
      ]
    };
  }
});