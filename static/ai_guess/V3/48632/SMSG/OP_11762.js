window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11762", {
  opcode: "OP_11762", guessedName: "SMSG_MOVE_SET_RUN_SPEED",
  parse(bytes) {
    const { readPackedGuid128, readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const g = readPackedGuid128(bytes, 0);
    if (!g || g.offset + 8 > bytes.length) return null;
    const seq = readU32(bytes, g.offset);
    const speed = readF32(bytes, g.offset + 4).toFixed(4);
    return {
      title: "SMSG_MOVE_SET_RUN_SPEED [11762] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID (128-bit)", g.formatted], ["Sequence Index", `${seq}`], ["Speed", `${speed} yd/s`]]
    };
  }
});