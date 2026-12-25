window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_9955", {
  opcode: "OP_9955",
  parse(bytes) {
    if (bytes.length < 25) return null;
    const { readU32, readSmartGuid } = window.WPP_AI_GUESS.helpers;
    const target = readSmartGuid(bytes, 12);
    return {
      title: "SMSG_POWER_UPDATE [9955 / 0x26E3] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Spell / Power ID", `${readU32(bytes, 4)}`],
        ["TargetGUID", target ? target.formatted : "Unknown"]
      ]
    };
  }
});