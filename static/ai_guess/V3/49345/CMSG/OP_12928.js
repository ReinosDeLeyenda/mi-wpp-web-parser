window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12928", {
  opcode: "OP_12928",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_SET_SHEATHED [12928 / 0x3280] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Param 1 (Uint32)", `${readU32(bytes, 0)}`],
        ["Param 2 (Uint32)", `${readU32(bytes, 4)}`]
      ]
    };
  }
});