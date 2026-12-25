window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19939", {
  opcode: "OP_19939",
  parse(bytes) {
    if (bytes.length < 31) return null;
    const { readU32, readF32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const mover = readFullGuid(bytes, 0);
    const moveFlags = readU32(bytes, 8);
    const time = readU32(bytes, 15);
    const x = readF32(bytes, 19).toFixed(3);
    const y = readF32(bytes, 23).toFixed(3);
    const z = readF32(bytes, 27).toFixed(3);
    return {
      title: "CMSG_MOVE_* [19939 / 0x4DE3] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Mover GUID", mover.formatted],
        ["Movement Flags", `0x${moveFlags.toString(16).toUpperCase()} (${moveFlags})`],
        ["Timestamp", `${time}`],
        ["Position (X, Y, Z)", `${x}, ${y}, ${z}`]
      ]
    };
  }
});