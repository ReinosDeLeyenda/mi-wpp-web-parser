window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10039", {
  opcode: "OP_10039",
  guessedName: "SMSG_FEATURE_SYSTEM_STATUS",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_FEATURE_SYSTEM_STATUS [10039 / 0x2737] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Feature Mask (Uint32)", `${readU32(bytes, 0)}`],
        ["Status Flag (Byte)", `${bytes[4]}`]
      ]
    };
  }
});