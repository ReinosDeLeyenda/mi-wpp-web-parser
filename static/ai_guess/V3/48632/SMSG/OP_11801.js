window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11801", {
  opcode: "OP_11801",
  guessedName: "SMSG_CLEAR_TARGET",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    return {
      title: "SMSG_CLEAR_TARGET [11801 / 0x2E19] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", unit ? unit.formatted : "Unknown"]]
    };
  }
});