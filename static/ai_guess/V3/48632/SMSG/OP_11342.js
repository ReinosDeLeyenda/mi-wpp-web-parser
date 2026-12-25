window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11342", {
  opcode: "OP_11342",
  guessedName: "SMSG_ACCOUNT_DATA_TIMES",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_ACCOUNT_DATA_TIMES [11342 / 0x2C4E] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Type", `${readU32(bytes, 0)}`],
        ["Value", `${readU32(bytes, 4)}`]
      ]
    };
  }
});