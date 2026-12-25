window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11760", {
  opcode: "OP_11760",
  guessedName: "SMSG_SPLINE_MOVE_SET_RUN_SPEED",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readGuid128, readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const unit = readGuid128(bytes, 0);
    const ack = unit && unit.offset + 4 <= bytes.length ? readU32(bytes, unit.offset) : 0;
    const speed = unit && unit.offset + 8 <= bytes.length ? readF32(bytes, unit.offset + 4).toFixed(4) : "0";
    return {
      title: "SMSG_SPLINE_MOVE_SET_RUN_SPEED [11760 / 0x2DF0] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Unit GUID", unit ? unit.formatted : "Unknown"],
        ["Movement Counter", `${ack}`],
        ["Run Speed", `${speed}`]
      ]
    };
  }
});