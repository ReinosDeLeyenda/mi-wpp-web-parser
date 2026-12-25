window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2328", {
  opcode: "OP_2328",
  guessedName: "SMSG_THREAT_CLEAR",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const unit = readPackedGuid(bytes, 5);
    return {
      title: "SMSG_THREAT_CLEAR [2328 / 0x0918] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", unit ? unit.formatted : "Unknown"]]
    };
  }
});