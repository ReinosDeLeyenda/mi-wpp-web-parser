window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_44730", {
  opcode: "OP_44730",
  guessedName: "SMSG_TITLE_EARNED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Title Id", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Earned?", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_TITLE_EARNED [44730 / 0xAEBA] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
