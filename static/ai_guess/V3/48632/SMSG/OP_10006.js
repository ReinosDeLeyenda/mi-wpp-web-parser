window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10006", {
  opcode: "OP_10006",
  guessedName: "SMSG_LOGIN_VERIFY_WORLD",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_LOGIN_VERIFY_WORLD [10006 / 0x2716] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Server Timestamp", `${readU32(bytes, 0)}`], ["Flags", `${readU32(bytes, 4)}`]]
    };
  }
});