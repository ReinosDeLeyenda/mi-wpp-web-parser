window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3850", {
  opcode: "OP_3850",
  guessedName: "SMSG_SPLINE_MOVE_SET_RUN_SPEED",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const speed = readF32(bytes, 0).toFixed(4);
    const guid = readPackedGuid(bytes, 4);
    return {
      title: "SMSG_SPLINE_MOVE_SET_RUN_SPEED [3850 / 0x0F0A] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Run Speed", `${speed}`],
        ["Unit GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});