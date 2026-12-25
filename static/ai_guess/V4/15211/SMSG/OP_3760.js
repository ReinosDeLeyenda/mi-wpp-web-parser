window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3760", {
  opcode: "OP_3760",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_FEATURE_SYSTEM_STATUS [3760 / 0x0EB0] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags 1 (Uint32)", `${readU32(bytes, 0)}`],
        ["Flags 2 (Uint32)", `${readU32(bytes, 4)}`]
      ]
    };
  }
});