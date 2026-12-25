window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_14909", {
  opcode: "OP_14909",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_MOVE_TIME_SKIPPED [14909 / 0x3A3D] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags", `${readU32(bytes, 0)}`],
        ["Client Timestamp", `${readU32(bytes, 4)}`]
      ]
    };
  }
});