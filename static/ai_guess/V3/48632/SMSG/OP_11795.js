window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11795", {
  opcode: "OP_11795",
  guessedName: "SMSG_SPLINE_MOVE_SET_RUN_BACK_SPEED",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    return {
      title: "SMSG_SPLINE_MOVE_SET_RUN_BACK_SPEED [11795 / 0x2E13] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", g ? g.formatted : "Unknown"],
        ["Speed", `${readF32(bytes, 16).toFixed(4)}`]
      ]
    };
  }
});