window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_14860", {
  opcode: "OP_14860",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readU32, readF32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const g = readGuid128(bytes, 0);
    if (!g) return null;
    const fields = [["Mover GUID (128-bit)", g.formatted]];
    if (g.offset + 24 <= bytes.length) {
      fields.push(["Move Time / Tick", `${readU32(bytes, g.offset)}`]);
      fields.push(["Position (X, Y, Z)", `${readF32(bytes, g.offset + 12).toFixed(3)}, ${readF32(bytes, g.offset + 16).toFixed(3)}, ${readF32(bytes, g.offset + 20).toFixed(3)}`]);
    }
    return {
      title: "CMSG_MOVE_SET_RUN_SPEED_ACK [14860] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});