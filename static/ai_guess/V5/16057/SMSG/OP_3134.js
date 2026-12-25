window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3134", {
  opcode: "OP_3134",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const powerType = readU32(bytes, 0);
    const powerVal = readU32(bytes, 4);
    const unit = readPackedGuid(bytes, 8);
    if (!unit) return null;
    return {
      title: "SMSG_POWER_UPDATE [3134 / 0x0C3E] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit.formatted],
        ["Power Type", `${powerType}`],
        ["Power Value", `${powerVal}`]
      ]
    };
  }
});