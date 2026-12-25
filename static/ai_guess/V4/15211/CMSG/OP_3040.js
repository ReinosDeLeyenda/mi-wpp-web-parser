window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_3040", {
  opcode: "OP_3040",
  parse(bytes) {
    if (bytes.length < 30) return null;
    const { readU32, readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const x = readF32(bytes, 0).toFixed(3);
    const y = readF32(bytes, 4).toFixed(3);
    const z = readF32(bytes, 8).toFixed(3);
    const time = readU32(bytes, 12);
    const guid = readPackedGuid(bytes, 24);
    return {
      title: "CMSG_MOVE_* [3040 / 0x0BE0] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Position (X, Y, Z)", `${x}, ${y}, ${z}`],
        ["Timestamp / Seq", `${time}`],
        ["Mover GUID", guid ? guid.formatted : "Unknown"]
      ]
    };
  }
});