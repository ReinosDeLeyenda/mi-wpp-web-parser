window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_25901", {
  opcode: "OP_25901",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_REALM_SPLIT_STATE [25901 / 0x652D] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["State (Uint32)", `${readU32(bytes, 0)}`]
      ]
    };
  }
});