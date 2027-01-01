window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_24830", {
  opcode: "OP_24830",
  guessedName: "SMSG_MOVE_KNOCK_BACK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Movement Counter", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["X direction", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Y direction", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Horizontal Speed", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Vertical Speed", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_MOVE_KNOCK_BACK [24830 / 0x60FE] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
