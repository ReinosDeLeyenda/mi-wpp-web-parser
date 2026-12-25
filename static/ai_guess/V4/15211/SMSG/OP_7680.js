window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_7680", {
  opcode: "OP_7680",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_SERVER_TIME_INFO [7680 / 0x1E00] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Server Timestamp", `${readU32(bytes, 0)}`],
        ["Trailing Flags", `${readU32(bytes, 4)}`]
      ]
    };
  }
});