window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13805", {
  opcode: "OP_13805",
  guessedName: "CMSG_SAVE_CUF_PROFILES",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_SAVE_CUF_PROFILES [13805 / 0x35ED] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Profile Count", `${readU32(bytes, 0)}`],
        ["Compressed Size", `${readU32(bytes, 4)} bytes`]
      ]
    };
  }
});