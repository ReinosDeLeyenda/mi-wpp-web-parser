window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2642", {
  opcode: "OP_2642",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const points = readU32(bytes, 0);
    const unit = readPackedGuid(bytes, 4);
    return {
      title: "SMSG_AURA_POINTS_DEPLETED [2642 / 0x0A52] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit ? unit.formatted : "Unknown"],
        ["Points / Value", `${points}`]
      ]
    };
  }
});