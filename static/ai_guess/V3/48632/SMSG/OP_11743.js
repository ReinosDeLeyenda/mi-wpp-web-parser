window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11743", {
  opcode: "OP_11743",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const { readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const mover = readPackedGuid128(bytes, 0); if (!mover) return null;
    const speed = readF32(bytes, bytes.length - 4).toFixed(4);
    return {
      title: "SMSG_MOVE_UPDATE_RUN_SPEED [11743] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID (128-bit)", mover.formatted],
        ["New Speed (Float32)", `${speed} yds/s`]
      ]
    };
  }
});