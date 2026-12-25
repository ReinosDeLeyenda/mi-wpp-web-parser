window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13878", {
  opcode: "OP_13878",
  guessedName: "CMSG_STAND_STATE_CHANGE",
  parse(bytes) {
    if (bytes.length < 2) return null;
    const { readU16 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_STAND_STATE_CHANGE [13878 / 0x3636] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["State / Flags", `0x${readU16(bytes, 0).toString(16).toUpperCase()}`]]
    };
  }
});