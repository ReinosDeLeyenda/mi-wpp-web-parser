window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11804", {
  opcode: "OP_11804",
  guessedName: "SMSG_SPLINE_MOVE_SET_WALK_SPEED",
  parse(bytes) {
    if (bytes.length < 15) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    return {
      title: "SMSG_SPLINE_MOVE_SET_WALK_SPEED [11804 / 0x2E1C] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", g ? g.formatted : "Unknown"]]
    };
  }
});