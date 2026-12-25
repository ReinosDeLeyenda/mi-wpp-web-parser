window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14909", {
  opcode: "OP_14909",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "CMSG_TIME_SYNC_RESPONSE [14909 / 0x3A3D] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["SyncIndex", `${readU32(bytes, 0)}`],
        ["ClientTime", `${readU32(bytes, 4)}`]
      ]
    };
  }
});