window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11751", {
  opcode: "OP_11751",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readPackedGuid128(bytes, 0); if (!mover) return null;
    const speed = readF32(bytes, bytes.length - 4).toFixed(4);
    return {
      title: "SMSG_MOVE_SET_RUN_SPEED [11751 / 0x2DE7] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID (128-bit)", mover.formatted],
        ["Speed (Float32)", `${speed} yds/s`]
      ]
    };
  }
});