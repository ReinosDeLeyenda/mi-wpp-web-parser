window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_484", {
  opcode: "OP_484",
  parse(bytes) {
    if (bytes.length < 28) return null;
    const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
    const moveFlags = readU32(bytes, 0);
    const time = readU32(bytes, 8);
    const x = readF32(bytes, 12).toFixed(3);
    const y = readF32(bytes, 16).toFixed(3);
    const z = readF32(bytes, 20).toFixed(3);
    return {
      title: "CMSG_MOVE_* [484 / 0x01E4] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Movement Flags", `0x${moveFlags.toString(16).toUpperCase()} (${moveFlags})`],
        ["Timestamp", `${time}`],
        ["Position (X, Y, Z)", `${x}, ${y}, ${z}`]
      ]
    };
  }
});