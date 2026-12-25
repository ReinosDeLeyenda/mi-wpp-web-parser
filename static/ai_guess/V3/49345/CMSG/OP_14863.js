window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14863", {
  opcode: "OP_14863",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const { readU32, readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g || g.offset + 24 > bytes.length) return null;
    const splineId = readU32(bytes, bytes.length - 4);
    return {
      title: "CMSG_MOVE_SPLINE_DONE [14863 / 0x3A0F] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID (128-bit)", g.formatted],
        ["Position (X, Y, Z)", `${readF32(bytes, g.offset + 12).toFixed(3)}, ${readF32(bytes, g.offset + 16).toFixed(3)}, ${readF32(bytes, g.offset + 20).toFixed(3)}`],
        ["Spline ID", `${splineId}`]
      ]
    };
  }
});