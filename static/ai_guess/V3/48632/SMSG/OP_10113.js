window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10113", {
  opcode: "OP_10113",
  guessedName: "SMSG_ACCOUNT_DATA_TIMES",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const serverTime = readU32(bytes, 0);
    const mask = readU32(bytes, 4);
    const times = new Array();
    for (let i = 8; i + 4 <= bytes.length; i += 4) times.push(readU32(bytes, i));
    return {
      title: "SMSG_ACCOUNT_DATA_TIMES [10113 / 0x2781] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Server Time", `${serverTime}`],
        ["Cache Mask", `0x${mask.toString(16).toUpperCase()}`],
        ["Timestamps", times.join(", ")]
      ]
    };
  }
});