window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11730", {
  opcode: "OP_11730",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    return {
      title: "SMSG_TIME_SYNC_REQ [11730 / 0x2DD2] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["SyncIndex", `${readU32(bytes, 0)}`]]
    };
  }
});