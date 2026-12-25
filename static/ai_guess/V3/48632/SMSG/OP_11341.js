window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11341", {
  opcode: "OP_11341",
  guessedName: "SMSG_UPDATE_ACCOUNT_DATA",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_UPDATE_ACCOUNT_DATA [11341 / 0x2C4D] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Block Count", `${readU32(bytes, 0)}`],
        ["Value / Timestamp", `${readU32(bytes, 8)}`]
      ]
    };
  }
});