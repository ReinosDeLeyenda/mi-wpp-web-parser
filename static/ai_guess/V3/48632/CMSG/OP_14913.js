window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14913", {
  opcode: "OP_14913",
  guessedName: "CMSG_PING",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_PING / REQUEST [14913 / 0x3A41] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Sequence / Mask", `${readU32(bytes, 0)}`]]
    };
  }
});