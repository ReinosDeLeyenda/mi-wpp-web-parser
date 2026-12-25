window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5685", {
  opcode: "OP_5685",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const id = readU32(bytes, 0);
    const x = readF32(bytes, 6).toFixed(3);
    const y = readF32(bytes, 10).toFixed(3);
    const z = readF32(bytes, 20).toFixed(3);
    return {
      title: "SMSG_FLIGHT_SPLINE_SYNC [5685 / 0x1635] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Spline / Entry ID", `${id}`],
        ["Coords (X, Y, Z)", `${x}, ${y}, ${z}`]
      ]
    };
  }
});