window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11752", {
  opcode: "OP_11752",
  parse(bytes) {
    if (bytes.length < 13) return null;
    const { readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readPackedGuid128(bytes, 0); if (!mover) return null;
    const speed = readF32(bytes, bytes.length - 4).toFixed(4);
    return {
      title: "SMSG_MOVE_SET_WALK_SPEED [11752] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID (128-bit)", mover.formatted],
        ["Speed / Rate (Float32)", `${speed}`]
      ]
    };
  }
});