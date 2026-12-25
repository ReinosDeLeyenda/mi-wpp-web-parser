window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1248", {
  opcode: "OP_1248",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_UPDATE_OBJECT [1248 / 0x04E0] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header / Block Hint", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});