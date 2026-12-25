window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_17843", {
  opcode: "OP_17843",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_SETUP_CURRENCY [17843 / 0x45B3] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});