window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10113", {
  opcode: "OP_10113",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_ACCOUNT_DATA_TIMES [10113 / 0x2781] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Server Time", `${readU32(bytes, 0)}`],
        ["Cache Mask", `0x${readU32(bytes, 4).toString(16).toUpperCase()}`]
      ]
    };
  }
});