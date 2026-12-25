window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9670", {
  opcode: "OP_9670",
  guessedName: "SMSG_SPLINE_MOVE_SET_FLIGHT_SPEED",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    return {
      title: "SMSG_SPLINE_MOVE_SET_FLIGHT_SPEED [9670 / 0x25C6] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Unit GUID", unit ? unit.formatted : "Unknown"]]
    };
  }
});