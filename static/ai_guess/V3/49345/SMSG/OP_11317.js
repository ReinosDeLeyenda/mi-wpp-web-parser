window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11317", {
  opcode: "OP_11317",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readSmartGuid(bytes, 0);
    return {
      title: "SMSG_AI_REACTION [11317 / 0x2C35] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["UnitGUID", unit ? unit.formatted : "Unknown"],
        ["Reaction", `${unit && unit.offset + 4 <= bytes.length ? readU32(bytes, unit.offset) : 0}`]
      ]
    };
  }
});