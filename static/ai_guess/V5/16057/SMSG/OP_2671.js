window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2671", {
  opcode: "OP_2671",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32, readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
    const guid = readPackedGuid(bytes, 0);
    if (!guid) return null;
    const off = guid.offset;
    const fields = [["Unit GUID", guid.formatted]];
    if (off + 16 <= bytes.length) {
      const flags = readU32(bytes, off);
      const x = readF32(bytes, off + 4).toFixed(3);
      const y = readF32(bytes, off + 8).toFixed(3);
      const z = readF32(bytes, off + 12).toFixed(3);
      fields.push(["Movement / Spline Flags", `0x${flags.toString(16).toUpperCase()} (${flags})`]);
      fields.push(["Position (X, Y, Z)", `${x}, ${y}, ${z}`]);
    }
    return {
      title: "SMSG_SPLINE_MOVE_UPDATE [2671 / 0x0A6F] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields
    };
  }
});