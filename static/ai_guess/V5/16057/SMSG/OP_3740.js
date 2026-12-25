window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3740", {
  opcode: "OP_3740",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU16, readU32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const flags = readU16(bytes, 0);
    const unit = readPackedGuid(bytes, 2);
    const ctrlVal = unit && unit.offset + 4 <= bytes.length ? readU32(bytes, unit.offset) : 0;
    return {
      title: "SMSG_CLIENT_CONTROL_UPDATE [3740 / 0x0E9C] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Control Flags", `0x${flags.toString(16).toUpperCase()} (${flags})`],
        ["Unit GUID", unit ? unit.formatted : "Unknown"],
        ["Control State", `${ctrlVal}`]
      ]
    };
  }
});