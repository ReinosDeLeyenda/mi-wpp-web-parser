window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11751", {
  opcode: "OP_11751",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readF32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_MOVE_SET_SWIM_SPEED [11751 / 0x2DE7] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["UnitGUID", unit ? unit.formatted : "Unknown"],
        ["Speed", `${readF32(bytes, bytes.length - 4).toFixed(2)}`]
      ]
    };
  }
});