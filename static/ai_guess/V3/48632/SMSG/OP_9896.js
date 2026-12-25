window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9896", {
  opcode: "OP_9896",
  guessedName: "SMSG_QUERY_TIME_RESPONSE",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_QUERY_TIME_RESPONSE [9896 / 0x26A8] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Current Time / Sequence", `${readU32(bytes, 0)}`],
        ["Daily Reset Offset", `${readU32(bytes, 4)}`],
        ["Flags", `0x${bytes[8].toString(16).toUpperCase()}`]
      ]
    };
  }
});