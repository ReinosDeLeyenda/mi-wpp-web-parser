window.WPP_AI_GUESS.register("V5", "17359", "SMSG", "OP_2198", {
  opcode: "OP_2198",
  guessedName: "SMSG_LOGIN_VERIFY_WORLD",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["MapId", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["PositionX", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["PositionY", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["PositionZ", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Orientation", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_LOGIN_VERIFY_WORLD [2198 / 0x0896] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
