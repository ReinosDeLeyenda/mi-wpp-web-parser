window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11297", {
  opcode: "OP_11297",
  guessedName: "SMSG_STAND_STATE_UPDATE",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    const state = unit && unit.offset < bytes.length ? bytes[unit.offset] : 0;
    return {
      title: "SMSG_STAND_STATE_UPDATE [11297 / 0x2C21] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", unit ? unit.formatted : "Unknown"], ["Stand State", `${state}`]]
    };
  }
});