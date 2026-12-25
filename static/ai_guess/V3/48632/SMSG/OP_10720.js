window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10720", {
  opcode: "OP_10720",
  guessedName: "SMSG_TIME_SYNC_RESPONSE",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_TIME_SYNC_RESPONSE [10720 / 0x29E0] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Param 1 (Uint32)", `${readU32(bytes, 0)}`],
        ["Param 2 (Uint32)", `${readU32(bytes, 4)}`]
      ]
    };
  }
});