window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17901", {
  opcode: "OP_17901",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_TIME_SYNC_REQ [17901 / 0x45ED] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Counter (Uint32)", `${readU32(bytes, 0)}`]
      ]
    };
  }
});