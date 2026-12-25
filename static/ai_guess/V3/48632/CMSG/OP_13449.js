window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13449", {
  opcode: "OP_13449",
  guessedName: "CMSG_SET_SELECTION",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_SET_SELECTION [13449 / 0x3489] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Selection Value / Flag", `${readU32(bytes, 0)}`]]
    };
  }
});