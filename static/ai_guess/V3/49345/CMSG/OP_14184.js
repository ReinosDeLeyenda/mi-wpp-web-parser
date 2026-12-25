window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14184", {
  opcode: "OP_14184",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_PING / SYNC [14184 / 0x3768] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sequence / Value", `${readU32(bytes, 0)}`]]
    };
  }
});