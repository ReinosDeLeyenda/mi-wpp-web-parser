window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14140", {
  opcode: "OP_14140",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const v0 = bytes.length >= 4 ? readU32(bytes, 0) : (bytes.length > 0 ? bytes[0] : 0);
    return {
      title: "CMSG_REQUEST_RATED_BG_INFO [14140] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Payload Size", `${bytes.length} bytes`],
        ["Value / ID", `${v0} (0x${v0.toString(16).toUpperCase()})`]
      ]
    };
  }
});